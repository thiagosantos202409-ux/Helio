import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sun,
  Globe,
  Compass,
  Clock,
  MapPin,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  BookOpen,
  Sliders,
  Send,
  Layers,
  CheckCircle2,
  AlertCircle,
  Calendar,
  History,
  Zap,
  Eye,
  Camera,
  Compass as OrbitIcon,
  Orbit,
  ExternalLink,
  Search,
  Building2,
  Lightbulb,
  Trees,
  Footprints,
  Car,
  Users,
  Tractor,
  Plane,
  Navigation,
  ArrowUp,
  ArrowDown,
  Loader2,
  Copy,
  Check,
  FileText,
  Volume2,
  VolumeX,
  Video,
  Wind,
  Settings,
  X,
  Mountain,
  Image as ImageIcon,
  DoorOpen,
  LogOut,
  Upload,
} from 'lucide-react';
import {
  SolarCalculationResult,
  SolarInputParameters,
  NOAALocation,
  LandscapeSceneType,
  SolarClockVersion,
  DigitalSolarMeridianMode,
  EquatorialMeridianMode,
  WorldVisualStyle,
  GTA_VICE_CITY_PROMPT,
  RealCityData,
  RealCityVehicleMode,
  RealCityTelemetry,
  RealCitySearchResult,
  RealCityTrafficOverride,
  RealCityTrafficScheduleProfile,
  DroneCameraTelemetry,
  PLANE_MIN_CEILING_M,
  PLANE_MAX_CEILING_M,
  PLANE_DEFAULT_CEILING_M,
  PLANE_MIN_FLIGHT_DURATION_SEC,
  PLANE_MAX_FLIGHT_DURATION_SEC,
  PLANE_DEFAULT_FLIGHT_DURATION_SEC,
  PlaneFlightTimeUnit,
  PlaneTravelSpeedMode,
  PlaneFlightPlan,
  SolarUpdateOptions,
  CameraQualityEra,
  SavedPhoto,
  WeatherConditionId,
  LiveWeatherTelemetry,
  MoonStateTelemetry,
  AstronomicalEventCategory,
  GeoFeatureCategory,
  GeoFeatureMode,
  ResolvedGeoLocationInfo,
  WorldExtremeZoneCategory,
  CustomTerrainAssetManifest,
  TerrainAssetLoadState,
  BigBenInteriorView,
  BigBenInteractionMode,
  BigBenNewYearConfigMode,
  BigBenInteriorTelemetry,
  BigBenBellTimbre,
  VideoRecordingConfig,
  VideoComparisonSlotConfig,
  CustomCameraPose,
  PhotoSequenceConfig,
  CustomOwnTimezoneProfile,
  StonehengeTerrainConfig,
  StonehengeSimulationReport,
  StonehengeEventType,
  StonehengeAlignmentTarget,
  EnterableBuildingTarget,
  ActiveBuildingInteriorTelemetry,
  NearbyEnterablePrompt,
  RealCityBuildingClickAction,
  RealCityTvContentMode,
  RealCityTvCameraPreset,
  CustomTvReportData,
} from '../types/solar';
import { CameraPreset, PersonMoveInput } from './SolarWorld3D';
import { PhotoSchedulerModal, PhotoGalleryModal } from './PhotoSchedulerModal';
import { PHOTO_CITY_PRESETS } from '../services/photoCaptureService';
import { TrafficSignalState, SignalColor } from './CitySceneBuilder';
import {
  getFormulaStepBreakdown,
  getHistoricalTimezoneOffset,
  findNextDstTransition,
  findNextDstTransitionByDirection,
  evaluateCivilClockTransitionProtocol,
  calculateSolarPosition,
} from '../engine/solarEngine';
import { calculateSolarDayPhenomena, calculateChosenDayPhaseReport, buildAstronomicalCalendar, calculateRealtimeUvTelemetry, calculateExtremeSolarEvents, calculateWorldExtremeEventsReport, calculateAnnualPhenomenaExtremes } from '../engine/astronomyEngine';
import { ALL_WEATHER_OPTIONS, getWeatherMeta, computeEffectiveWeatherPhysics } from '../services/weatherService';
import { ALL_GEO_FEATURES, GEO_FEATURE_CATEGORIES, getGeoFeatureMeta } from '../services/geoLocationService';
import { NOAA_LOCATIONS } from '../data/noaaLocations';
import {
  ALL_TIMEZONE_SYSTEMS,
  TIMEZONE_SYSTEM_CATEGORIES,
  TimezoneSystemCategory,
} from '../data/timezoneSystems';
import { COMPUTER_TZ_STATS } from '../data/ianaComputerTimezones';
import { searchWorldCities, WORLD_CITY_PRESETS, haversineDistanceKm } from '../services/realCityService';
import { askGeminiSolarAdvisor } from '../engine/geminiAdvisor';
import { GoogleMapsSolarView } from './GoogleMapsSolarView';
import { TimezoneChangeModal } from './TimezoneChangeModal';
import { CustomTimezoneModal } from './CustomTimezoneModal';
import { QuickHolidayTimezoneModal } from './QuickHolidayTimezoneModal';
import {
  formatCoverageSummary,
  formatSecondsShortUtc,
  formatSecondsToUtcHms,
  loadSavedCustomProfilesList,
  loadStoredCustomTimezoneProfile,
  resolveCustomOwnTimezoneOffset,
  saveCustomTimezoneProfile,
} from '../services/customTimezoneService';
import { APP_MASTER_PROMPT } from '../data/appMasterPrompt';
import { evaluateBigBenRenovationState, getLeapSecondPauseState, BigBenBellId } from '../services/bigBenChimeService';
import {
  AlternativeLeapCalendarConfig,
  DEFAULT_ALTERNATIVE_LEAP_CALENDAR_CONFIG,
  parseDDMMYYYYToUtcLeapMs,
  parseDDMMYYYYToUtcLeapHourMs,
  LeapSecondDirection,
  LeapHourDirection,
} from '../services/leapSecondService';
import { LeapSecondDelayVerifier } from './LeapSecondDelayVerifier';
import { ReformaSlider } from './ReformaSlider';
import { getTimezonePronunciation, speakTimezonePronunciation } from '../data/timezonePronunciations';
import {
  resolveLocalCityVisualProfile,
  buildLocalExactAtmosphericSimulation,
} from '../services/localCityVisualService';
import { resolveRealCityGeographyProfile } from '../services/realCityGeographyService';
import { RealCityGlobalMap } from './RealCityGlobalMap';
import { classifyNoaaTimezone } from '../services/timezoneService';
import {
  FIREWORK_CATALOG,
  FIREWORKS_FREQUENCY_META,
  FireworkCaliber,
  FireworkCategory,
  FireworkTypeId,
  FireworksCountdownStatus,
  FireworksCountdownTargetMode,
  FireworksFrequencyPreset,
  evaluateSeasonalLightingAndFireworks,
  CustomSeasonalCalendarConfig,
  loadCustomSeasonalCalendarConfig,
} from '../services/seasonalFestivalsService';
import {
  BUILTIN_TERRAIN_MANIFESTS,
  SAMPLE_CUSTOM_TERRAIN_MANIFEST,
  parseCustomTerrainManifestJson,
} from '../services/customTerrainAssetLoader';
import {
  evaluateRealCityTraffic,
  SCHEDULE_PROFILE_META,
  TRAFFIC_LEVEL_META,
  getShiftedScheduleWindows,
} from '../services/realCityTrafficService';
import {
  MALE_WARDROBE_CATALOG,
  FEMALE_WARDROBE_CATALOG,
} from '../services/realCityPopulationService';

type TopBarItemKey =
  | 'coords'
  | 'twilight'
  | 'altitude'
  | 'zenith'
  | 'azimuth'
  | 'tilt'
  | 'declination'
  | 'eot'
  | 'horizon'
  | 'venusBelt'
  | 'stars'
  | 'season'
  | 'nextTransition'
  | 'weather'
  | 'uvIndex'
  | 'lstSolar'
  | 'civilTime'
  | 'timezoneBadge';

interface TopBarConfig {
  showBar: boolean;
  items: Record<TopBarItemKey, boolean>;
}

const DEFAULT_TOP_BAR_ITEMS: Record<TopBarItemKey, boolean> = {
  coords: true,
  twilight: true,
  altitude: true,
  zenith: true,
  azimuth: true,
  tilt: true,
  declination: true,
  eot: true,
  horizon: true,
  venusBelt: true,
  stars: true,
  season: true,
  nextTransition: true,
  weather: true,
  uvIndex: true,
  lstSolar: true,
  civilTime: true,
  timezoneBadge: true,
};

const TOP_BAR_ITEM_DEFINITIONS: Array<{
  key: TopBarItemKey;
  label: string;
  desc: string;
  group: 'solar' | 'weather_env' | 'clocks';
}> = [
  { key: 'coords', label: '📍 Coordenadas (Lat / Lon)', desc: 'Latitude e Longitude clicáveis', group: 'solar' },
  { key: 'twilight', label: '🌅 Fase Solar / Crepúsculo', desc: 'Daytime, Golden Hour, Twilight, Night', group: 'solar' },
  { key: 'altitude', label: '📐 Altitude Solar (°)', desc: 'Altura atual do Sol acima do horizonte', group: 'solar' },
  { key: 'zenith', label: '🧭 Zênite Solar (°)', desc: 'Ângulo zenital (90° − Altitude)', group: 'solar' },
  { key: 'azimuth', label: '🎯 Azimute Solar (°)', desc: 'Direção horizontal do Sol em graus', group: 'solar' },
  { key: 'tilt', label: '🌐 Inclinação Axial (°)', desc: 'Inclinação planetária configurada (ex: 23.44°)', group: 'solar' },
  { key: 'declination', label: '↕️ Declinação Solar (°)', desc: 'Declinação da Terra (+Norte / -Sul / 00,00°)', group: 'solar' },
  { key: 'eot', label: '⏱️ Equação do Tempo (EoT)', desc: 'Diferença em minutos entre Sol verdadeiro e médio', group: 'solar' },
  { key: 'horizon', label: '🌇 Brilho do Horizonte (%)', desc: 'Intensidade luminosa no horizonte', group: 'solar' },
  { key: 'venusBelt', label: '🌸 Cinturão de Vênus (%)', desc: 'Faixa anti-solar rosada no crepúsculo', group: 'solar' },
  { key: 'stars', label: '✨ Visibilidade de Estrelas (%)', desc: 'Intensidade do céu noturno estrelado', group: 'solar' },
  { key: 'season', label: '🌸 Estação do Ano', desc: 'Estação local atual (Verão, Inverno, etc.)', group: 'weather_env' },
  { key: 'nextTransition', label: '⏳ Próxima Transição Sazonal', desc: 'Data e hora exata do próximo solstício/equinócio', group: 'weather_env' },
  { key: 'weather', label: '🌦️ Clima (Temp / Nuvens / Vento)', desc: 'Resumo meteorológico em tempo real', group: 'weather_env' },
  { key: 'uvIndex', label: '☀️ Índice UV Dinâmico', desc: 'Radiação ultravioleta calculada em tempo real', group: 'weather_env' },
  { key: 'lstSolar', label: '☀️ LST Solar (Hora Solar Local)', desc: 'Hora solar verdadeira (12:00:00 no Meio-Dia Solar)', group: 'clocks' },
  { key: 'civilTime', label: '🕒 Hora Civil Local', desc: 'Relógio oficial local ou horário de voo UTC+0', group: 'clocks' },
  { key: 'timezoneBadge', label: '🌍 Sistema de Fuso Horário NOAA', desc: 'Botão de troca de fuso e indicador DST', group: 'clocks' },
];

const TOP_BAR_STORAGE_KEY = 'solar_top_bar_config_v1';

interface SolarDashboardProps {
  solarParams: SolarInputParameters;
  solarResults: SolarCalculationResult;
  onUpdateParams: (newParams: Partial<SolarInputParameters>, options?: SolarUpdateOptions) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  viewMode: 'landscape' | 'globe';
  onChangeViewMode: (mode: 'landscape' | 'globe') => void;
  sceneTheme: LandscapeSceneType;
  onChangeSceneTheme: (theme: LandscapeSceneType) => void;
  solarClockVersion?: SolarClockVersion;
  onChangeSolarClockVersion?: (version: SolarClockVersion) => void;
  equatorialMeridianMode?: EquatorialMeridianMode;
  onChangeEquatorialMeridianMode?: (mode: EquatorialMeridianMode) => void;
  digitalSolarMeridianMode?: DigitalSolarMeridianMode;
  onChangeDigitalSolarMeridianMode?: (mode: DigitalSolarMeridianMode) => void;
  digitalSolarTargetMeridianDeg?: number;
  onChangeDigitalSolarTargetMeridianDeg?: (meridianDeg: number) => void;
  digitalSolarSizeMeters?: number;
  onChangeDigitalSolarSizeMeters?: (sizeMeters: number) => void;
  solarWallAzimuthDeg?: number | null;
  onChangeSolarWallAzimuthDeg?: (azDeg: number | null) => void;
  solarFloorAzimuthDeg?: number;
  onChangeSolarFloorAzimuthDeg?: (azDeg: number) => void;
  visualStyle?: WorldVisualStyle;
  onChangeVisualStyle?: (style: WorldVisualStyle) => void;
  cameraPreset: CameraPreset;
  onChangeCameraPreset: (preset: CameraPreset) => void;
  showVectors: boolean;
  onToggleVectors: () => void;
  onResetTime: () => void;
  onGoLiveNow?: () => void;
  onJumpToEvent: (eventType: 'sunrise' | 'noon' | 'sunset' | 'now') => void;
  personMoveRef?: React.MutableRefObject<PersonMoveInput>;
  trafficSignal?: TrafficSignalState;
  mapsApiKey?: string;
  realCityData?: RealCityData | null;
  realCityLoading?: boolean;
  realCityVehicleMode?: RealCityVehicleMode;
  onChangeRealCityVehicleMode?: (mode: RealCityVehicleMode) => void;
  planeMaxAltitudeM?: number;
  onChangePlaneMaxAltitudeM?: (altM: number) => void;
  planeTravelSpeedMode?: PlaneTravelSpeedMode;
  onChangePlaneTravelSpeedMode?: (mode: PlaneTravelSpeedMode) => void;
  planeFlightDurationSec?: number;
  onChangePlaneFlightDurationSec?: (sec: number) => void;
  planeFlightPlan?: PlaneFlightPlan | null;
  onStartGlobalPlaneFlight?: (lat: number, lng: number, cityName?: string, country?: string) => void;
  onCancelGlobalPlaneFlight?: () => void;
  realCityTelemetry?: RealCityTelemetry;
  droneTelemetry?: DroneCameraTelemetry;
  onLoadRealCity?: (lat: number, lng: number, cityName?: string, country?: string, syncCoordinates?: boolean) => void;
  realCityActionRef?: React.MutableRefObject<{ action: 'climb_nearest' | 'descend' | null }>;
  cameraQualityEra: CameraQualityEra;
  onChangeCameraQualityEra: (era: CameraQualityEra) => void;
  onTogglePhotoMode: () => void;
  photosGallery: SavedPhoto[];
  isGalleryOpen: boolean;
  onOpenGallery: () => void;
  onCloseGallery: () => void;
  onCapturePhoto: () => void;
  onDeletePhoto: (id: string) => void;
  onClearGallery?: () => void;
  isPhotoModalOpen?: boolean;
  onOpenPhotoModal?: () => void;
  onClosePhotoModal?: () => void;
  onStartPhotoSequence?: (config: PhotoSequenceConfig) => void;
  onGetCurrentCameraPose?: () => CustomCameraPose | null;
  weatherMode?: WeatherConditionId;
  onChangeWeatherMode?: (mode: WeatherConditionId) => void;
  climateTrendOffsetC?: number;
  onChangeClimateTrendOffsetC?: (offsetC: number) => void;
  liveWeather?: LiveWeatherTelemetry;
  activeWeatherCondition?: Exclude<WeatherConditionId, 'real'>;
  moonState?: MoonStateTelemetry;
  geoFeatureMode?: GeoFeatureMode;
  resolvedGeoInfo?: ResolvedGeoLocationInfo;
  onChangeGeoFeatureMode?: (mode: GeoFeatureMode) => void;
  fireworksAudioEnabled?: boolean;
  onToggleFireworksAudio?: () => void;
  fireworksVolume?: number;
  onChangeFireworksVolume?: (vol: number) => void;
  ambientAudioEnabled?: boolean;
  onToggleAmbientAudio?: () => void;
  ambientVolume?: number;
  onChangeAmbientVolume?: (vol: number) => void;
  fireworksFrequency?: FireworksFrequencyPreset;
  onChangeFireworksFrequency?: (freq: FireworksFrequencyPreset) => void;
  autoNewYearShowEnabled?: boolean;
  onToggleAutoNewYearShow?: () => void;
  onLaunchManualFirework?: (typeId: FireworkTypeId, caliber: FireworkCaliber) => void;
  fireworksCountdownDurationSec?: number;
  onChangeFireworksCountdownDurationSec?: (sec: number) => void;
  fireworksCountdownTargetMode?: FireworksCountdownTargetMode;
  onChangeFireworksCountdownTargetMode?: (mode: FireworksCountdownTargetMode) => void;
  fireworksCountdownStatus?: FireworksCountdownStatus;
  fireworksCountdownRemainingMs?: number;
  onStartFireworksCountdown?: (overrideSec?: number) => void;
  onPauseFireworksCountdown?: () => void;
  onResetFireworksCountdown?: (newDurationSec?: number) => void;
  eqCrowdEnabled?: boolean;
  onToggleEqCrowdEnabled?: () => void;
  customTerrainManifest?: CustomTerrainAssetManifest | null;
  onApplyCustomTerrainManifest?: (manifest: CustomTerrainAssetManifest | null) => void;
  terrainLoadState?: TerrainAssetLoadState;
  realCityTrafficProfile?: RealCityTrafficScheduleProfile;
  onChangeRealCityTrafficProfile?: (profile: RealCityTrafficScheduleProfile) => void;
  realCityTrafficOverride?: RealCityTrafficOverride;
  onChangeRealCityTrafficOverride?: (override: RealCityTrafficOverride) => void;
  multipleGestationBoost?: number;
  onChangeMultipleGestationBoost?: (val: number) => void;
  coastalCrowdWear?: 'auto' | 'on' | 'off';
  onChangeCoastalCrowdWear?: (mode: 'auto' | 'on' | 'off') => void;
  bigBenInteriorView?: BigBenInteriorView;
  onChangeBigBenInteriorView?: (view: BigBenInteriorView) => void;
  bigBenWalkMode?: boolean;
  onChangeBigBenWalkMode?: (walk: boolean) => void;
  bigBenInteractionMode?: BigBenInteractionMode;
  onChangeBigBenInteractionMode?: (mode: BigBenInteractionMode) => void;
  bigBenNewYearConfigMode?: BigBenNewYearConfigMode;
  onChangeBigBenNewYearConfigMode?: (mode: BigBenNewYearConfigMode) => void;
  bigBenTouchFeedback?: string | null;
  onResetBigBenInteriorCamera?: () => void;
  bigBenTelemetry?: BigBenInteriorTelemetry | null;
  bigBenDioramaMode?: boolean;
  onChangeBigBenDioramaMode?: (mode: boolean) => void;
  bigBenDioramaFactor?: number;
  onChangeBigBenDioramaFactor?: (factor: number) => void;
  onCorrectBigBenError?: () => void;
  onJumpLondonEyeNewYear?: () => void;
  onFocusBigBenTv?: () => void;
  onFocusBigBenQuadTv?: () => void;
  bigBenBellTimbre?: BigBenBellTimbre;
  bigBenBellVolume?: number;
  onChangeBigBenBellVolume?: (vol: number) => void;
  bigBenQuarterIntensity?: number;
  onChangeBigBenQuarterIntensity?: (val: number) => void;
  bigBenGreatBellIntensity?: number;
  onChangeBigBenGreatBellIntensity?: (val: number) => void;
  bigBenQuarterPropagationDistance?: number;
  onChangeBigBenQuarterPropagationDistance?: (meters: number) => void;
  bigBenGreatBellPropagationDistance?: number;
  onChangeBigBenGreatBellPropagationDistance?: (meters: number) => void;
  bigBenAudioPanelOpen?: boolean;
  onToggleBigBenAudioPanel?: (open: boolean) => void;
  bigBenCameraDistanceMeters?: number;
  onPreviewBigBenBell?: (bellId?: BigBenBellId) => void;
  bigBenReverbAmount?: number;
  onChangeBigBenReverbAmount?: (val: number) => void;
  bigBenReverbDecaySec?: number;
  onChangeBigBenReverbDecaySec?: (sec: number) => void;
  bigBenEchoAmount?: number;
  onChangeBigBenEchoAmount?: (val: number) => void;
  bigBenEchoDelayMs?: number;
  onChangeBigBenEchoDelayMs?: (ms: number) => void;
  bigBenEchoFeedback?: number;
  onChangeBigBenEchoFeedback?: (val: number) => void;
  bigBenGreatBellReverbBoost?: number;
  onChangeBigBenGreatBellReverbBoost?: (val: number) => void;
  alternativeLeapCalendar?: AlternativeLeapCalendarConfig;
  onChangeAlternativeLeapCalendar?: React.Dispatch<React.SetStateAction<AlternativeLeapCalendarConfig>>;
  onEnsurePlaying?: () => void;
  onChangeBigBenBellTimbre?: (timbre: BigBenBellTimbre) => void;
  onPreviewBigBenTimbre?: () => void;
  forceMaxBells?: boolean;
  onChangeForceMaxBells?: (force: boolean) => void;
  onOpenVideoModal?: () => void;
  isVideoModalOpen?: boolean;
  onCloseVideoModal?: () => void;
  onStartVideoRecording?: (config: VideoRecordConfigPayload) => void;
  stonehengeConfig?: StonehengeTerrainConfig;
  onChangeStonehengeConfig?: (next: Partial<StonehengeTerrainConfig>) => void;
  stonehengeReport?: StonehengeSimulationReport | null;
  enteredBuildingTarget?: EnterableBuildingTarget | null;
  onChangeEnteredBuilding?: (target: EnterableBuildingTarget | null) => void;
  buildingInteriorTelemetry?: ActiveBuildingInteriorTelemetry | null;
  nearbyEnterable?: NearbyEnterablePrompt | null;
  buildingActionRef?: React.MutableRefObject<{
    action: 'enter_nearest' | 'exit' | 'jump_floor' | 'emergency_stairs' | null;
    floorIndex?: number;
    target?: EnterableBuildingTarget | null;
  }>;
  realCityBuildingClickAction?: RealCityBuildingClickAction;
  onChangeRealCityBuildingClickAction?: (action: RealCityBuildingClickAction) => void;
  realCityTvViewSeq?: number;
  onFocusRealCityTv?: () => void;
  realCityTvContentMode?: RealCityTvContentMode;
  onChangeRealCityTvContentMode?: (mode: RealCityTvContentMode) => void;
  realCityTvCameraIndex?: number;
  realCityTvCameras?: RealCityTvCameraPreset[];
  onSelectRealCityTvCamera?: (camIndex: number) => void;
  realCityTvCameraSurround?: boolean;
  onToggleRealCityTvCameraSurround?: () => void;
  realCityTvCustomReport?: CustomTvReportData;
  onChangeRealCityTvCustomReport?: (next: Partial<CustomTvReportData>) => void;
  onCaptureTvReportPhoto?: () => string | null;
}

export type VideoRecordConfigPayload = VideoRecordingConfig;

export const SolarDashboard: React.FC<SolarDashboardProps> = ({
  solarParams,
  solarResults,
  onUpdateParams,
  isPlaying,
  onTogglePlay,
  viewMode,
  onChangeViewMode,
  sceneTheme,
  onChangeSceneTheme,
  solarClockVersion = 'floor_horizontal',
  onChangeSolarClockVersion,
  equatorialMeridianMode = 'local_solar',
  onChangeEquatorialMeridianMode,
  digitalSolarMeridianMode = 'local_solar',
  onChangeDigitalSolarMeridianMode,
  digitalSolarTargetMeridianDeg = -45,
  onChangeDigitalSolarTargetMeridianDeg,
  digitalSolarSizeMeters = 10.0,
  onChangeDigitalSolarSizeMeters,
  solarWallAzimuthDeg = null,
  onChangeSolarWallAzimuthDeg,
  solarFloorAzimuthDeg = 0,
  onChangeSolarFloorAzimuthDeg,
  visualStyle = 'real_life',
  onChangeVisualStyle,
  cameraPreset,
  onChangeCameraPreset,
  showVectors,
  onToggleVectors,
  onResetTime,
  onGoLiveNow,
  onJumpToEvent,
  personMoveRef,
  trafficSignal = { ew: 'green', ns: 'red' },
  mapsApiKey,
  realCityData,
  realCityLoading = false,
  realCityVehicleMode = 'walk',
  onChangeRealCityVehicleMode,
  planeMaxAltitudeM = PLANE_DEFAULT_CEILING_M,
  onChangePlaneMaxAltitudeM,
  planeTravelSpeedMode = 'city',
  onChangePlaneTravelSpeedMode,
  planeFlightDurationSec = PLANE_DEFAULT_FLIGHT_DURATION_SEC,
  onChangePlaneFlightDurationSec,
  planeFlightPlan = null,
  onStartGlobalPlaneFlight,
  onCancelGlobalPlaneFlight,
  realCityTelemetry,
  droneTelemetry,
  onLoadRealCity,
  realCityActionRef,
  cameraQualityEra = 'standard',
  onChangeCameraQualityEra,
  onTogglePhotoMode,
  photosGallery = [],
  isGalleryOpen = false,
  onOpenGallery,
  onCloseGallery,
  onCapturePhoto,
  onDeletePhoto,
  weatherMode = 'real',
  onChangeWeatherMode,
  climateTrendOffsetC = 0,
  onChangeClimateTrendOffsetC,
  liveWeather,
  activeWeatherCondition = 'clear',
  moonState,
  geoFeatureMode = 'auto',
  resolvedGeoInfo,
  onChangeGeoFeatureMode,
  fireworksAudioEnabled = true,
  onToggleFireworksAudio,
  fireworksVolume = 0.85,
  onChangeFireworksVolume,
  ambientAudioEnabled = true,
  onToggleAmbientAudio,
  ambientVolume = 0.7,
  onChangeAmbientVolume,
  fireworksFrequency = 'media',
  onChangeFireworksFrequency,
  autoNewYearShowEnabled = true,
  onToggleAutoNewYearShow,
  onLaunchManualFirework,
  fireworksCountdownDurationSec = 10,
  onChangeFireworksCountdownDurationSec,
  fireworksCountdownTargetMode = 'festival',
  onChangeFireworksCountdownTargetMode,
  fireworksCountdownStatus = 'idle',
  fireworksCountdownRemainingMs = 10000,
  onStartFireworksCountdown,
  onPauseFireworksCountdown,
  onResetFireworksCountdown,
  eqCrowdEnabled = true,
  onToggleEqCrowdEnabled,
  customTerrainManifest = null,
  onApplyCustomTerrainManifest,
  terrainLoadState,
  realCityTrafficProfile = 'padrao',
  onChangeRealCityTrafficProfile,
  realCityTrafficOverride = 'auto',
  onChangeRealCityTrafficOverride,
  multipleGestationBoost = 0,
  onChangeMultipleGestationBoost,
  coastalCrowdWear = 'auto',
  onChangeCoastalCrowdWear,
  bigBenInteriorView = 'none',
  onChangeBigBenInteriorView,
  bigBenWalkMode = true,
  onChangeBigBenWalkMode,
  bigBenInteractionMode = 'intocavel',
  onChangeBigBenInteractionMode,
  bigBenNewYearConfigMode = 'auto',
  onChangeBigBenNewYearConfigMode,
  bigBenTouchFeedback = null,
  onResetBigBenInteriorCamera,
  bigBenTelemetry = null,
  bigBenDioramaMode = false,
  onChangeBigBenDioramaMode,
  bigBenDioramaFactor = 1.0,
  onChangeBigBenDioramaFactor,
  onCorrectBigBenError,
  onJumpLondonEyeNewYear,
  onFocusBigBenTv,
  onFocusBigBenQuadTv,
  bigBenBellTimbre = 'classico_1859',
  bigBenBellVolume = 0.85,
  onChangeBigBenBellVolume,
  bigBenQuarterIntensity = 1.0,
  onChangeBigBenQuarterIntensity,
  bigBenGreatBellIntensity = 1.25,
  onChangeBigBenGreatBellIntensity,
  bigBenQuarterPropagationDistance = 3000,
  onChangeBigBenQuarterPropagationDistance,
  bigBenGreatBellPropagationDistance = 10000,
  onChangeBigBenGreatBellPropagationDistance,
  bigBenAudioPanelOpen = true,
  onToggleBigBenAudioPanel,
  bigBenCameraDistanceMeters = 0,
  onPreviewBigBenBell,
  bigBenReverbAmount = 0.42,
  onChangeBigBenReverbAmount,
  bigBenReverbDecaySec = 3.4,
  onChangeBigBenReverbDecaySec,
  bigBenEchoAmount = 0.28,
  onChangeBigBenEchoAmount,
  bigBenEchoDelayMs = 320,
  onChangeBigBenEchoDelayMs,
  bigBenEchoFeedback = 0.34,
  onChangeBigBenEchoFeedback,
  bigBenGreatBellReverbBoost = 1.45,
  onChangeBigBenGreatBellReverbBoost,
  alternativeLeapCalendar = DEFAULT_ALTERNATIVE_LEAP_CALENDAR_CONFIG,
  onChangeAlternativeLeapCalendar,
  onEnsurePlaying,
  onChangeBigBenBellTimbre,
  onPreviewBigBenTimbre,
  forceMaxBells = true,
  onChangeForceMaxBells,
  onOpenVideoModal,
  isVideoModalOpen = false,
  onCloseVideoModal,
  onStartVideoRecording,
  onClearGallery,
  isPhotoModalOpen = false,
  onOpenPhotoModal,
  onClosePhotoModal,
  onStartPhotoSequence,
  onGetCurrentCameraPose,
  stonehengeConfig = {
    eventType: 'summer_solstice',
    targetAlignment: 'sunrise',
    tiltDeg: 0,
    yawDeg: 0,
    rollDeg: 0,
  },
  onChangeStonehengeConfig,
  stonehengeReport = null,
  enteredBuildingTarget = null,
  onChangeEnteredBuilding,
  buildingInteriorTelemetry = null,
  nearbyEnterable = null,
  buildingActionRef,
  realCityBuildingClickAction = 'enter',
  onChangeRealCityBuildingClickAction,
  realCityTvViewSeq = 0,
  onFocusRealCityTv,
  realCityTvContentMode = 'weather',
  onChangeRealCityTvContentMode,
  realCityTvCameraIndex = -1,
  realCityTvCameras = [],
  onSelectRealCityTvCamera,
  realCityTvCameraSurround = true,
  onToggleRealCityTvCameraSurround,
  realCityTvCustomReport,
  onChangeRealCityTvCustomReport,
  onCaptureTvReportPhoto,
}) => {
  const [stonehengeJsonCopied, setStonehengeJsonCopied] = useState(false);
  const [bigBenAdvancedAudioOpen, setBigBenAdvancedAudioOpen] = useState(true);
  const [leapHourDateInput, setLeapHourDateInput] = useState('31/12/2099');
  const [leapHourDirectionInput, setLeapHourDirectionInput] = useState<LeapHourDirection>('positive_1h');
  const [leapRuleFeedback, setLeapRuleFeedback] = useState<string | null>(null);
  const [customLeapDateAddInput, setCustomLeapDateAddInput] = useState('');
  const [customLeapDirInput, setCustomLeapDirInput] = useState<LeapSecondDirection>('positive_60');
  const [utcTestFeedback, setUtcTestFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'sim' | 'maps' | 'formulas' | 'noaa' | 'ai'>('sim');
  const [vidStartDate, setVidStartDate] = useState('01/01/2027');
  const [vidStartTime, setVidStartTime] = useState('06:00:00');
  const [vidEndDate, setVidEndDate] = useState('01/01/2027');
  const [vidEndTime, setVidEndTime] = useState('18:00:00');

  const [vid2StartDate, setVid2StartDate] = useState('20/03/2027');
  const [vid2StartTime, setVid2StartTime] = useState('06:00:00');
  const [vid2EndDate, setVid2EndDate] = useState('20/03/2027');
  const [vid2EndTime, setVid2EndTime] = useState('18:00:00');

  const [vid3StartDate, setVid3StartDate] = useState('21/06/2027');
  const [vid3StartTime, setVid3StartTime] = useState('06:00:00');
  const [vid3EndDate, setVid3EndDate] = useState('21/06/2027');
  const [vid3EndTime, setVid3EndTime] = useState('18:00:00');

  const [vid4StartDate, setVid4StartDate] = useState('22/09/2027');
  const [vid4StartTime, setVid4StartTime] = useState('06:00:00');
  const [vid4EndDate, setVid4EndDate] = useState('22/09/2027');
  const [vid4EndTime, setVid4EndTime] = useState('18:00:00');

  const [vidSpeed, setVidSpeed] = useState(300);
  const [vidCamera, setVidCamera] = useState<CameraPreset>('free360');
  const [vidLayoutMode, setVidLayoutMode] = useState<'single' | 'comparison4'>('comparison4');
  const [vidLocationId, setVidLocationId] = useState<string>('current');
  const [vidError, setVidError] = useState<string | null>(null);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [isBigBenPanelCollapsed, setIsBigBenPanelCollapsed] = useState(false);
  const [isTimezoneModalOpen, setIsTimezoneModalOpen] = useState(false);
  const [isQuickHolidayModalOpen, setIsQuickHolidayModalOpen] = useState(false);
  const [seasonalCalendarConfig, setSeasonalCalendarConfig] = useState<CustomSeasonalCalendarConfig>(() => loadCustomSeasonalCalendarConfig());
  const [quickHolidayInitialTab, setQuickHolidayInitialTab] = useState<'holidays' | 'timezone'>('holidays');
  const [timezoneModalTab, setTimezoneModalTab] = useState<'systems' | 'same_utc' | 'all_zones' | 'manual' | 'custom_own'>('systems');
  const [isCustomTimezoneModalOpen, setIsCustomTimezoneModalOpen] = useState(false);
  const [pendingTerritoryDraw, setPendingTerritoryDraw] = useState(false);
  const handleOpenMapToDrawTerritory = (profile: CustomOwnTimezoneProfile) => {
    saveCustomTimezoneProfile(profile);
    onUpdateParams({
      timezoneSystemMode: 'custom_own',
      customOwnTimezone: profile,
    });
    setIsCustomTimezoneModalOpen(false);
    setIsTimezoneModalOpen(false);
    setPendingTerritoryDraw(true);
    setActiveTab('maps');
  };
  const [isBarConfigModalOpen, setIsBarConfigModalOpen] = useState(false);
  const [geoSearchQuery, setGeoSearchQuery] = useState('');
  const [geoCategoryTab, setGeoCategoryTab] = useState<GeoFeatureCategory | 'all'>('all');
  const [selectedFireworkType, setSelectedFireworkType] = useState<FireworkTypeId>('peonia');
  const [selectedFireworkCaliber, setSelectedFireworkCaliber] = useState<FireworkCaliber>('super_hiper_mega');
  const [fireworkCategoryFilter, setFireworkCategoryFilter] = useState<FireworkCategory | 'all'>('all');
  const [fireworkSearchQuery, setFireworkSearchQuery] = useState<string>('');
  const [terrainJsonError, setTerrainJsonError] = useState<string | null>(null);
  const [topBarConfig, setTopBarConfig] = useState<TopBarConfig>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(TOP_BAR_STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TopBarConfig>;
        return {
          showBar: parsed.showBar !== false,
          items: { ...DEFAULT_TOP_BAR_ITEMS, ...(parsed.items || {}) },
        };
      }
    } catch {
      // Fallback to default
    }
    return { showBar: true, items: { ...DEFAULT_TOP_BAR_ITEMS } };
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(TOP_BAR_STORAGE_KEY, JSON.stringify(topBarConfig));
    } catch {
      // Ignore storage quota issues
    }
  }, [topBarConfig]);

  // Text inputs state for Date DD/MM/YYYY, Time HH:MM:SS and UTC Offset +/-
  const [dateTextInput, setDateTextInput] = useState('01/01/2027');
  const [timeTextInput, setTimeTextInput] = useState('12:00:00');
  const [utcOffsetTextInput, setUtcOffsetTextInput] = useState('-3.0');
  const [dateTimeInputMode, setDateTimeInputMode] = useState<'civil_local' | 'utc'>('civil_local');

  // Gemini AI Chat state
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [aiSources, setAiSources] = useState<Array<{ title: string; url: string }>>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // Selected location preset & timezone category filter
  const [selectedLocationId, setSelectedLocationId] = useState<string>(() => {
    const tzMatch = NOAA_LOCATIONS.find((l) => l.timeZoneId === solarParams.timeZoneId);
    return tzMatch?.id || 'greenwich';
  });
  const [dockTzCategory, setDockTzCategory] = useState<'all' | TimezoneSystemCategory>('all');

  // Astronomical Events Calendar & Weather Control Panel state (Fórmulas Solares)
  const [calendarCategoryFilter, setCalendarCategoryFilter] = useState<'all' | AstronomicalEventCategory>('all');
  const [calendarWindowDays, setCalendarWindowDays] = useState<90 | 365 | 730>(365);
  const [onlyLocallyVisibleEvents, setOnlyLocallyVisibleEvents] = useState<boolean>(false);
  const [weatherCatFilter, setWeatherCatFilter] = useState<'all' | 'auto' | 'sol' | 'nuvem_neblina' | 'chuva_tempestade' | 'frio_neve' | 'vento_extremo'>('all');
  const [worldExtremeFilter, setWorldExtremeFilter] = useState<'all' | 'active_now' | WorldExtremeZoneCategory>('all');
  const [annualExtremesFilter, setAnnualExtremesFilter] = useState<'all' | 'core' | 'twilight_rising' | 'twilight_setting'>('all');
  const [eqCalibMsg, setEqCalibMsg] = useState<string | null>(null);

  // Cidade Real world search & global map state
  const [realCityQuery, setRealCityQuery] = useState('');
  const [realCitySearching, setRealCitySearching] = useState(false);
  const [realCityResults, setRealCityResults] = useState<RealCitySearchResult[]>([]);
  const [isRealCityGlobalMapOpen, setIsRealCityGlobalMapOpen] = useState(false);
  const [realCityRegionFilter, setRealCityRegionFilter] = useState<
    'Todos' | 'Brasil' | 'Américas' | 'Europa' | 'África & Oriente' | 'Ásia' | 'Oceania'
  >('Todos');
  const [planeDurationUnit, setPlaneDurationUnit] = useState<PlaneFlightTimeUnit>('seconds');

  const isFormulasTabActive = activeTab === 'formulas';
  const civilDayKey = solarResults.localCivilTimeFormatted.slice(0, 10);
  const civilYearKey = solarResults.localCivilTimeDate.getUTCFullYear();
  const activeCivilOffsetForMemo =
    solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;

  const dayPhenomenaReport = React.useMemo(
    () => (isFormulasTabActive ? calculateSolarDayPhenomena(solarParams, solarResults) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      isFormulasTabActive,
      civilDayKey,
      solarParams.latitude,
      solarParams.longitude,
      solarParams.axialTilt,
      solarParams.timezoneSystemMode,
      solarParams.timeZoneId,
      activeCivilOffsetForMemo,
    ]
  );

  // "Horário de Cada Fase Escolhido" state & calculation
  const currentCivilDateDDMMYYYY = `${String(solarResults.localCivilTimeDate.getUTCDate()).padStart(2, '0')}/${String(solarResults.localCivilTimeDate.getUTCMonth() + 1).padStart(2, '0')}/${solarResults.localCivilTimeDate.getUTCFullYear()}`;
  const [chosenPhaseDateInput, setChosenPhaseDateInput] = useState<string>(currentCivilDateDDMMYYYY);
  const [isChosenPhaseFullscreen, setIsChosenPhaseFullscreen] = useState<boolean>(false);

  const parsedChosenPhaseDate = React.useMemo(() => {
    const m = chosenPhaseDateInput.trim().match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{1,4})$/);
    if (!m) return null;
    const d = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const y = parseInt(m[3], 10);
    if (d < 1 || d > 31 || mo < 1 || mo > 12 || y < 1 || y > 9999) return null;
    const check = new Date(Date.UTC(y, mo - 1, d));
    check.setUTCFullYear(y);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
      return null;
    }
    return { day: d, month: mo, year: y };
  }, [chosenPhaseDateInput]);

  const parsedChosenDateKey = parsedChosenPhaseDate
    ? `${parsedChosenPhaseDate.day}/${parsedChosenPhaseDate.month}/${parsedChosenPhaseDate.year}`
    : '';
  const shouldComputeChosenDay =
    (isFormulasTabActive || isChosenPhaseFullscreen) && parsedChosenPhaseDate !== null;

  const chosenDayPhaseReport = React.useMemo(
    () =>
      shouldComputeChosenDay && parsedChosenPhaseDate
        ? calculateChosenDayPhaseReport(
            solarParams,
            solarResults,
            parsedChosenPhaseDate.day,
            parsedChosenPhaseDate.month,
            parsedChosenPhaseDate.year
          )
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      shouldComputeChosenDay,
      parsedChosenDateKey,
      solarParams.latitude,
      solarParams.longitude,
      solarParams.axialTilt,
      solarParams.timezoneSystemMode,
      solarParams.timeZoneId,
      solarParams.autoHistoricalTimezone,
      solarParams.civilTimezoneOffset,
      solarParams.customOwnTimezone,
    ]
  );

  const chosenMomentLive = React.useMemo(() => {
    if (!chosenDayPhaseReport || !parsedChosenPhaseDate) return null;
    const h = solarResults.localCivilTimeDate.getUTCHours();
    const m = solarResults.localCivilTimeDate.getUTCMinutes();
    const s = solarResults.localCivilTimeDate.getUTCSeconds();
    const wallMs = Date.UTC(
      parsedChosenPhaseDate.year,
      parsedChosenPhaseDate.month - 1,
      parsedChosenPhaseDate.day,
      h,
      m,
      s,
      0
    );
    const utcMs = wallMs - chosenDayPhaseReport.activeOffsetHours * 3600000;
    const res = calculateSolarPosition({
      ...solarParams,
      referenceDate: new Date(utcMs),
    });
    return {
      declinationDeg: res.declinationDeg,
      timeFormatted: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
    };
  }, [chosenDayPhaseReport, parsedChosenPhaseDate, solarParams, solarResults.localCivilTimeDate]);

  const shiftChosenPhaseDateDays = (deltaDays: number) => {
    const base = parsedChosenPhaseDate || {
      day: solarResults.localCivilTimeDate.getUTCDate(),
      month: solarResults.localCivilTimeDate.getUTCMonth() + 1,
      year: solarResults.localCivilTimeDate.getUTCFullYear(),
    };
    const dt = new Date(Date.UTC(base.year, base.month - 1, base.day + deltaDays));
    setChosenPhaseDateInput(
      `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}/${dt.getUTCFullYear()}`
    );
  };

  const formatSignedDegXX_XXX = (val: number): string => {
    const sign = val >= 0 ? '+' : '-';
    const [intPart, decPart] = Math.abs(val).toFixed(3).split('.');
    return `${sign}${intPart.padStart(2, '0')},${decPart}°`;
  };

  const formatSignedCoordXX_XXX = (
    val: number,
    posLabel: 'Norte' | 'Leste',
    negLabel: 'Sul' | 'Oeste'
  ): string => {
    const sign = val >= 0 ? '+' : '-';
    const [intPart, decPart] = Math.abs(val).toFixed(3).split('.');
    return `${sign}${intPart.padStart(2, '0')},${decPart}° (${val >= 0 ? posLabel : negLabel})`;
  };

  const extremeSolarEventsReport = React.useMemo(
    () => (isFormulasTabActive ? calculateExtremeSolarEvents(solarParams, solarResults) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      isFormulasTabActive,
      civilDayKey,
      solarParams.latitude,
      solarParams.longitude,
      solarParams.axialTilt,
      solarParams.timezoneSystemMode,
      solarParams.timeZoneId,
      activeCivilOffsetForMemo,
    ]
  );

  const worldExtremeEventsReport = React.useMemo(
    () => (isFormulasTabActive ? calculateWorldExtremeEventsReport(solarParams.referenceDate, solarParams.axialTilt) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isFormulasTabActive, civilDayKey, solarParams.axialTilt]
  );

  const annualPhenomenaExtremesReport = React.useMemo(
    () => (isFormulasTabActive ? calculateAnnualPhenomenaExtremes(solarParams, solarResults) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      isFormulasTabActive,
      civilYearKey,
      solarParams.latitude,
      solarParams.longitude,
      solarParams.axialTilt,
      solarParams.timezoneSystemMode,
      solarParams.timeZoneId,
      activeCivilOffsetForMemo,
    ]
  );

  const astronomicalCalendar = React.useMemo(
    () => (isFormulasTabActive ? buildAstronomicalCalendar(solarParams.referenceDate, solarParams, calendarWindowDays) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      isFormulasTabActive,
      civilDayKey,
      solarParams.latitude,
      solarParams.longitude,
      solarParams.timezoneSystemMode,
      solarParams.timeZoneId,
      activeCivilOffsetForMemo,
      calendarWindowDays,
    ]
  );

  const weatherPhysics = React.useMemo(
    () => computeEffectiveWeatherPhysics(weatherMode, liveWeather),
    [weatherMode, liveWeather]
  );

  const realtimeUv = React.useMemo(
    () =>
      calculateRealtimeUvTelemetry({
        solarAltitudeDeg: solarResults.solarAltitudeDeg,
        latitude: solarParams.latitude,
        longitude: solarParams.longitude,
        declinationDeg: solarResults.declinationDeg,
        referenceDate: solarParams.referenceDate,
        cloudCover: weatherPhysics.cloudCover,
        precipKind: weatherPhysics.precipKind,
        hasFrost: weatherPhysics.hasFrost,
        solarEclipseObscuration: moonState?.solarEclipseObscuration ?? 0,
      }),
    [
      solarResults.solarAltitudeDeg,
      solarParams.latitude,
      solarParams.longitude,
      solarResults.declinationDeg,
      solarParams.referenceDate,
      weatherPhysics.cloudCover,
      weatherPhysics.precipKind,
      weatherPhysics.hasFrost,
      moonState?.solarEclipseObscuration,
    ]
  );

  const formatFlightDuration = (totalSeconds: number): string => {
    const s = Math.max(
      PLANE_MIN_FLIGHT_DURATION_SEC,
      Math.min(PLANE_MAX_FLIGHT_DURATION_SEC, Math.round(totalSeconds))
    );
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      if (mins === 0 && secs === 0) return `${hrs}h`;
      if (secs === 0) return `${hrs}h ${mins}m`;
      return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
    }
    if (mins > 0) {
      if (secs === 0) return `${mins} min`;
      return `${mins}m ${String(secs).padStart(2, '0')}s`;
    }
    return `${s}s`;
  };

  const formatFlightCountdown = (remSec: number): string => {
    if (remSec <= 0) return '0s';
    if (remSec < 10) return `${remSec.toFixed(1).replace('.', ',')}s`;
    return formatFlightDuration(Math.ceil(remSec));
  };

  const formatUtcHMS = (dateOrMs: Date | number, dwellMs?: number): string => {
    const d = typeof dateOrMs === 'number' ? new Date(dateOrMs) : dateOrMs;
    const ms = d.getTime();
    const effDwell = dwellMs !== undefined ? dwellMs : (solarParams.leapSecondDwellMs || 0);
    const leapState = getLeapSecondPauseState(ms, effDwell);
    const baseD = leapState === 2 && effDwell === 0 ? new Date(ms - 1000) : d;
    const hh = String(baseD.getUTCHours()).padStart(2, '0');
    const mm = String(baseD.getUTCMinutes()).padStart(2, '0');
    const secVal = leapState === 1 ? 59 : baseD.getUTCSeconds();
    const ss = leapState === 2 ? '60' : String(secVal).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  };

  const formatUtcDateShort = (dateOrMs: Date | number): string => {
    const d = typeof dateOrMs === 'number' ? new Date(dateOrMs) : dateOrMs;
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = d.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const unitMaxVal =
    planeDurationUnit === 'hours' ? 24 : planeDurationUnit === 'minutes' ? 1440 : 86400;
  const unitFactor =
    planeDurationUnit === 'hours' ? 3600 : planeDurationUnit === 'minutes' ? 60 : 1;
  const unitDisplayVal =
    planeDurationUnit === 'hours'
      ? Number(Math.max(1 / 3600, planeFlightDurationSec / 3600).toFixed(2))
      : planeDurationUnit === 'minutes'
        ? Number(Math.max(1 / 60, planeFlightDurationSec / 60).toFixed(2))
        : Math.round(planeFlightDurationSec);
  const unitSliderMax =
    planeDurationUnit === 'hours' ? 24 : planeDurationUnit === 'minutes' ? 1440 : 60;
  const unitSliderVal =
    planeDurationUnit === 'hours'
      ? Math.max(1, Math.min(24, Math.round(planeFlightDurationSec / 3600)))
      : planeDurationUnit === 'minutes'
        ? Math.max(1, Math.min(1440, Math.round(planeFlightDurationSec / 60)))
        : Math.max(1, Math.min(60, Math.round(planeFlightDurationSec)));

  // App Master Prompt, Local City & Vice City Visual Prompt copy state (Fórmulas Solares)
  const [promptCopied, setPromptCopied] = useState(false);
  const [vicePromptCopied, setVicePromptCopied] = useState(false);
  const [localCityPromptCopied, setLocalCityPromptCopied] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string | null>(null);
  const [isPromptExpanded, setIsPromptExpanded] = useState(true);
  const [isLocalSimFullscreen, setIsLocalSimFullscreen] = useState(false);
  const [showFullWardrobeCatalog, setShowFullWardrobeCatalog] = useState(false);

  const localCityProfile = resolveLocalCityVisualProfile(
    solarParams.latitude,
    solarParams.longitude,
    solarParams.timeZoneId,
    realCityData?.cityName
  );

  const localExactSimulation = React.useMemo(
    () =>
      buildLocalExactAtmosphericSimulation({
        solarParams,
        solarResults,
        localProfile: localCityProfile,
        weatherPhysics,
        liveWeather,
        moonState,
      }),
    [solarParams, solarResults, localCityProfile, weatherPhysics, liveWeather, moonState]
  );

  const copyTextToClipboard = async (text: string, onSuccess: () => void) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    onSuccess();
  };

  const handleCopyAppPrompt = () =>
    copyTextToClipboard(APP_MASTER_PROMPT, () => {
      setPromptCopied(true);
      window.setTimeout(() => setPromptCopied(false), 2500);
    });

  const handleCopyVicePrompt = () =>
    copyTextToClipboard(GTA_VICE_CITY_PROMPT, () => {
      setVicePromptCopied(true);
      window.setTimeout(() => setVicePromptCopied(false), 2500);
    });

  const handleCopyLocalCityPrompt = () =>
    copyTextToClipboard(localExactSimulation.formattedFullPrompt, () => {
      setLocalCityPromptCopied(true);
      window.setTimeout(() => setLocalCityPromptCopied(false), 2500);
    });

  const handleDetectLocalGpsForCity = () => {
    if (!navigator.geolocation) {
      setGpsStatusMsg('Geolocalização não suportada neste navegador.');
      return;
    }
    setGpsLoading(true);
    setGpsStatusMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        onUpdateParams({ latitude: lat, longitude: lon, autoHistoricalTimezone: true });
        onChangeVisualStyle?.('local_city');
        if (sceneTheme === 'city_real') {
          onLoadRealCity?.(lat, lon, undefined, undefined, false);
        }
        setGpsLoading(false);
        setGpsStatusMsg(`GPS atualizado (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`);
      },
      () => {
        setGpsLoading(false);
        setGpsStatusMsg('Usando a localização local ativa no simulador (GPS bloqueado/indisponível).');
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  const handleSearchRealCity = async () => {
    const q = realCityQuery.trim();
    if (!q || realCitySearching) return;
    setRealCitySearching(true);
    try {
      const matches = await searchWorldCities(q);
      setRealCityResults(matches);
      if (matches.length === 1 && onLoadRealCity) {
        const m = matches[0];
        onLoadRealCity(m.lat, m.lng, m.name, m.country, true);
        setRealCityResults([]);
      }
    } finally {
      setRealCitySearching(false);
    }
  };

  const activeSystemMode = solarParams.timezoneSystemMode || 'noaa_official';
  const activeSystemMeta =
    ALL_TIMEZONE_SYSTEMS.find((s) => s.id === activeSystemMode) || ALL_TIMEZONE_SYSTEMS[0];
  const filteredDockSystems =
    dockTzCategory === 'all'
      ? ALL_TIMEZONE_SYSTEMS
      : ALL_TIMEZONE_SYSTEMS.filter((s) => s.category === dockTzCategory);

  const matchingNoaaLoc = NOAA_LOCATIONS.find(
    (l) =>
      l.id === selectedLocationId &&
      Math.abs(l.latitude - solarParams.latitude) < 0.05 &&
      Math.abs(l.longitude - solarParams.longitude) < 0.05
  );
  const activeFormulaLocationName =
    realCityData?.cityName ||
    matchingNoaaLoc?.name ||
    classifyNoaaTimezone(solarParams.latitude, solarParams.longitude).locationName ||
    'Local Selecionado';
  const activeGeoFeatureName = resolvedGeoInfo?.featureId
    ? getGeoFeatureMeta(resolvedGeoInfo.featureId).name
    : undefined;

  const formulaSteps = getFormulaStepBreakdown(solarParams, solarResults, {
    liveWeather,
    weatherMode,
    activeWeatherCondition,
    locationName: activeFormulaLocationName,
    geoFeatureId: resolvedGeoInfo?.featureId,
    geoFeatureName: activeGeoFeatureName,
  });
  const historicalInfo = solarResults.historicalTimezoneInfo;

  // Sync text inputs when solarResults or solarParams change externally
  useEffect(() => {
    const d = solarResults.localCivilTimeDate;
    const pad = (n: number) => n.toString().padStart(2, '0');
    const day = pad(d.getUTCDate());
    const month = pad(d.getUTCMonth() + 1);
    const year = d.getUTCFullYear();
    setDateTextInput(`${day}/${month}/${year}`);

    const hours = pad(d.getUTCHours());
    const mins = pad(d.getUTCMinutes());
    const secs = solarResults.leapSecondState === 2 ? '60' : pad(d.getUTCSeconds());
    setTimeTextInput(`${hours}:${mins}:${secs}`);

    const activeOffset = historicalInfo ? historicalInfo.offsetHours : solarParams.civilTimezoneOffset;
    setUtcOffsetTextInput(`${activeOffset >= 0 ? '+' : ''}${activeOffset}`);
  }, [solarResults.localCivilTimeFormatted, solarResults.leapSecondState, solarParams.civilTimezoneOffset, historicalInfo]);

  const handleApplyCustomTextDateTime = () => {
    let day = 1, month = 1, year = 2027;
    if (dateTextInput.includes('/')) {
      const parts = dateTextInput.split('/');
      if (parts.length >= 3) {
        day = parseInt(parts[0], 10) || 1;
        month = parseInt(parts[1], 10) || 1;
        year = parseInt(parts[2], 10) || 2027;
      }
    } else if (dateTextInput.includes('-')) {
      const parts = dateTextInput.split('-');
      if (parts.length >= 3) {
        year = parseInt(parts[0], 10) || 2027;
        month = parseInt(parts[1], 10) || 1;
        day = parseInt(parts[2], 10) || 1;
      }
    }

    let hour = 12, minute = 0, second = 0;
    const timeParts = timeTextInput.split(':');
    if (timeParts.length >= 1) hour = parseInt(timeParts[0], 10) || 0;
    if (timeParts.length >= 2) minute = parseInt(timeParts[1], 10) || 0;
    if (timeParts.length >= 3) second = parseInt(timeParts[2], 10) || 0;

    // Leap second support (23:59:60 em UTC ou qualquer fuso sem alterar deslocamento UTC)
    let isLeapSecond = false;
    if (second === 60) {
      isLeapSecond = true;
      second = 59;
    }

    const activeCivilOffset = historicalInfo ? historicalInfo.offsetHours : solarParams.civilTimezoneOffset;
    const appliedOffset = dateTimeInputMode === 'utc' ? 0 : activeCivilOffset;

    const localMs = Date.UTC(year, month - 1, day, hour, minute, second, isLeapSecond ? 999 : 0);
    const utcMs = localMs - appliedOffset * 3600000;

    const targetDate = new Date(utcMs);
    if (!isNaN(targetDate.getTime())) {
      onUpdateParams({
        referenceDate: targetDate,
        civilTimezoneOffset: activeCivilOffset,
        leapSecondDwellMs: isLeapSecond ? 500 : 0,
      });
    }
  };

  const handleSelectLocation = (loc: NOAALocation) => {
    setSelectedLocationId(loc.id);
    const resolved = getHistoricalTimezoneOffset(loc.timeZoneId, solarParams.referenceDate);
    onUpdateParams({
      latitude: loc.latitude,
      longitude: loc.longitude,
      civilTimezoneOffset: resolved.offsetHours,
      timeZoneId: loc.timeZoneId,
      autoHistoricalTimezone: true,
    });
  };

  const handleAskAi = async (queryOverride?: string) => {
    const textToAsk = queryOverride || aiQuery;
    if (!textToAsk.trim() || aiLoading) return;
    setAiLoading(true);
    setAiResponse(null);
    setAiSources([]);
    if (queryOverride) {
      setAiQuery(queryOverride);
    }
    const result = await askGeminiSolarAdvisor(textToAsk, solarParams, solarResults);
    setAiResponse(result.text);
    setAiSources(result.sources || []);
    setAiLoading(false);
  };


  return (
    <div className="SolarDashboard flex flex-col h-full w-full pointer-events-none">
      {/* 1. TOP BAR CONTRACT */}
      <header className="pointer-events-auto flex items-center justify-between gap-8 px-6 py-3 bg-slate-900/90 border-b border-slate-800 text-slate-100 shadow-md">
        {/* Zone 1: Single Brand Title */}
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Sun className="w-5 h-5 animate-pulse" />
          </div>
          <span className="text-sm font-bold tracking-tight text-white font-mono">
            Hora Solar Oficial E Hora NOAA Oficial Mundial 100% Atualizado
          </span>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-950/60 p-1 rounded-lg border border-slate-800/80">
          <button
            onClick={() => onOpenVideoModal?.()}
            className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 bg-rose-600/20 text-rose-300 border border-rose-500/40 hover:bg-rose-600/35 cursor-pointer"
          >
            <Video className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            Vídeo
          </button>
          <button
            onClick={() => onOpenPhotoModal?.()}
            className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 bg-sky-600/20 text-sky-300 border border-sky-500/40 hover:bg-sky-600/35 cursor-pointer"
            title="Foto & Sequência Programada (UTC+0 · até 20 fotos)"
          >
            <Camera className="w-3.5 h-3.5 text-sky-400" />
            Foto
          </button>
          {photosGallery.length > 0 && (
            <button
              onClick={onOpenGallery}
              className="px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/35 cursor-pointer"
              title="Abrir Galeria de Fotos Capturadas"
            >
              <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>{photosGallery.length}</span>
            </button>
          )}
          <button
            onClick={() => setActiveTab('sim')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'sim' ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Simulação 3D
          </button>
          <button
            onClick={() => setActiveTab('maps')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'maps' || activeTab === 'noaa' ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Google Maps & Base NOAA (Fusos 15°)
          </button>
          <button
            onClick={() => setActiveTab('formulas')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'formulas' ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Fórmulas Solares
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'ai' ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Gemini Advisor
          </button>
        </nav>

        {/* Zone 3: Primary Action Button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setActiveTab('maps')}
            className="px-3 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-md cursor-pointer hover:shadow-amber-500/20"
          >
            <Search className="w-3.5 h-3.5" />
            Procurar Locais
          </button>

          <button
            type="button"
            onClick={() => setIsBarConfigModalOpen(true)}
            className="px-3 py-1.5 text-xs font-medium text-sky-200 bg-slate-800/90 hover:bg-slate-700 border border-sky-500/40 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            title="Configuração: escolher o que aparece ou fica oculto na barra de telemetria"
          >
            <Settings className="w-3.5 h-3.5 text-sky-400" />
            Configuração
          </button>

          {onGoLiveNow && (
            <button
              type="button"
              onClick={onGoLiveNow}
              className="px-3 py-1.5 text-xs font-bold text-emerald-200 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
              title="Voltar ao Vivo: hora atual, localização exata do dispositivo, fuso horário do sistema e clima real"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Ao Vivo
            </button>
          )}

          <button
            onClick={onResetTime}
            className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            Reset 2027 UTC
          </button>
        </div>
      </header>

      {/* 2. TOP HUD DATA OVERLAY - CONFIGURABLE SINGLE LINE */}
      {topBarConfig.showBar && (() => {
        const leftNodes: Array<{ key: string; node: React.ReactNode }> = [];
        const rightNodes: Array<{ key: string; node: React.ReactNode }> = [];

        if (topBarConfig.items.coords) {
          leftNodes.push({
            key: 'coords',
            node: (
              <button
                onClick={() => setActiveTab('maps')}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 transition-colors cursor-pointer shrink-0"
                title="Clique para procurar locais no Google Maps"
              >
                <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                <span>Lat <strong>{solarParams.latitude.toFixed(2)}°</strong>, Lon <strong>{solarParams.longitude.toFixed(2)}°</strong></span>
              </button>
            ),
          });
        }

        if (topBarConfig.items.twilight) {
          leftNodes.push({
            key: 'twilight',
            node: <span className="text-amber-400 font-semibold">{solarResults.twilightPhase}</span>,
          });
        }

        if (topBarConfig.items.altitude) {
          leftNodes.push({
            key: 'altitude',
            node: (
              <span>
                Altitude: <strong className="text-slate-100">{solarResults.solarAltitudeDeg.toFixed(2)}°</strong>
              </span>
            ),
          });
        }

        if (topBarConfig.items.zenith) {
          leftNodes.push({
            key: 'zenith',
            node: (
              <span>
                Zênite: <strong className="text-slate-100">{solarResults.solarZenithDeg.toFixed(2)}°</strong>
              </span>
            ),
          });
        }

        if (topBarConfig.items.azimuth) {
          leftNodes.push({
            key: 'azimuth',
            node: (
              <span>
                Azimute: <strong className="text-slate-100">{solarResults.solarAzimuthDeg.toFixed(2)}°</strong>
              </span>
            ),
          });
        }

        if (topBarConfig.items.tilt) {
          leftNodes.push({
            key: 'tilt',
            node: (
              <span>
                Inclinação: <strong className="text-emerald-400">{solarParams.axialTilt.toFixed(2)}°</strong>
              </span>
            ),
          });
        }

        if (topBarConfig.items.declination) {
          const roundedDecl = Math.round(solarResults.declinationDeg * 100) / 100;
          leftNodes.push({
            key: 'declination',
            node: (
              <span title="Declinação do momento da Terra: Norte (+), Sul (-), Equador (00,00)">
                Declinação:{' '}
                {Math.abs(roundedDecl) < 0.005 ? (
                  <strong className="text-emerald-300">00,00°</strong>
                ) : (
                  <strong className={roundedDecl > 0 ? 'text-sky-300' : 'text-amber-300'}>
                    {roundedDecl > 0 ? '+' : '-'}{Math.abs(roundedDecl).toFixed(2).padStart(5, '0').replace('.', ',')}°
                  </strong>
                )}
              </span>
            ),
          });
        }

        if (topBarConfig.items.eot) {
          leftNodes.push({
            key: 'eot',
            node: (
              <span>
                EoT: <strong className="text-amber-300">{solarResults.equationOfTimeMinutes.toFixed(2)}m</strong>
              </span>
            ),
          });
        }

        if (topBarConfig.items.horizon && solarResults.sunHorizonIntensity > 0.05) {
          leftNodes.push({
            key: 'horizon',
            node: (
              <span className="text-orange-400">
                Horizonte: <strong>{(solarResults.sunHorizonIntensity * 100).toFixed(0)}%</strong>
              </span>
            ),
          });
        }

        if (topBarConfig.items.venusBelt && solarResults.beltOfVenusIntensity > 0.1) {
          leftNodes.push({
            key: 'venusBelt',
            node: (
              <span className="text-pink-400">
                Cinturão de Vênus: <strong>{(solarResults.beltOfVenusIntensity * 100).toFixed(0)}%</strong>
              </span>
            ),
          });
        }

        if (topBarConfig.items.stars && solarResults.starsIntensity > 0.05) {
          leftNodes.push({
            key: 'stars',
            node: (
              <span className="text-indigo-300">
                Estrelas: <strong>{(solarResults.starsIntensity * 100).toFixed(0)}%</strong>
              </span>
            ),
          });
        }

        if (topBarConfig.items.season) {
          leftNodes.push({
            key: 'season',
            node: (
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-semibold shrink-0 ${
                  solarResults.seasonInfo.seasonName === 'Verão'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : solarResults.seasonInfo.seasonName === 'Primavera'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : solarResults.seasonInfo.seasonName === 'Outono'
                        ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                        : solarResults.seasonInfo.seasonName === 'Inverno' ||
                            solarResults.seasonInfo.seasonName === 'Inverno Equatorial'
                          ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                          : solarResults.seasonInfo.seasonName === 'Estação Equatorial'
                            ? 'bg-teal-500/15 border-teal-400/45 text-teal-200'
                            : 'bg-slate-800/80 border-slate-700 text-slate-300'
                }`}
                title={`${solarResults.seasonInfo.solarMotionLabel} | Hemisfério Norte (LAT +): ${solarResults.seasonInfo.northHemisphereSeason} | Hemisfério Sul (LAT -): ${solarResults.seasonInfo.southHemisphereSeason}`}
              >
                <span>
                  {solarResults.seasonInfo.seasonName === 'Verão' && '☀️'}
                  {solarResults.seasonInfo.seasonName === 'Primavera' && '🌸'}
                  {solarResults.seasonInfo.seasonName === 'Outono' && '🍂'}
                  {(solarResults.seasonInfo.seasonName === 'Inverno' ||
                    solarResults.seasonInfo.seasonName === 'Inverno Equatorial') && '❄️'}
                  {solarResults.seasonInfo.seasonName === 'Estação Equatorial' && '🌴'}
                  {solarResults.seasonInfo.seasonName === 'Equinócio Permanente' && '⚖️'}
                </span>
                <span>
                  Estação: <strong>{solarResults.seasonInfo.seasonName}</strong>{' '}
                  <span className="opacity-80 text-[10px]">
                    ({Math.abs(solarParams.latitude) < 0.05
                      ? '0° EQ'
                      : solarParams.latitude > 0
                        ? 'LAT+'
                        : 'LAT-'})
                  </span>
                </span>
              </span>
            ),
          });
        }

        if (topBarConfig.items.nextTransition && Math.abs(solarParams.axialTilt) >= 0.01) {
          leftNodes.push({
            key: 'nextTransition',
            node: (
              <button
                type="button"
                onClick={() =>
                  onUpdateParams({
                    referenceDate: new Date(solarResults.seasonInfo.nextTransition.transitionUtcDate.getTime()),
                  })
                }
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 text-indigo-200 font-mono text-[11px] transition-colors cursor-pointer shrink-0"
                title={`Próxima Transição (${solarResults.seasonInfo.nextTransition.eventName}) — Base UTC: ${solarResults.seasonInfo.nextTransition.transitionUtcFormatted} | Clique para ir exatamente para este instante`}
              >
                <span>
                  Próxima Transição:{' '}
                  <strong className="text-amber-300">{solarResults.seasonInfo.nextTransition.nextSeasonName}</strong>{' '}
                  <strong className="text-white">{solarResults.seasonInfo.nextTransition.transitionLocalDateFormatted}</strong>{' '}
                  <strong className="text-emerald-300">{solarResults.seasonInfo.nextTransition.transitionLocalTimeFormatted}</strong>
                </span>
              </button>
            ),
          });
        }

        if (topBarConfig.items.weather && liveWeather) {
          const hudMeta = getWeatherMeta(weatherPhysics.conditionId);
          const trendArrow =
            liveWeather.trendInfo?.hourlyDirection === 'rising'
              ? '📈'
              : liveWeather.trendInfo?.hourlyDirection === 'falling'
                ? '📉'
                : '➡️';
          leftNodes.push({
            key: 'weather',
            node: (
              <button
                type="button"
                onClick={() => setActiveTab('formulas')}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-mono text-[11px] transition-colors cursor-pointer shrink-0"
                title={`${liveWeather.description} · Sensação Térmica (somado tudo): ${liveWeather.feelsLikeC.toFixed(1)}°C · ${liveWeather.trendInfo?.hourlyLabel || ''} · Direção do vento ${weatherPhysics.windDirectionDeg}° · Visibilidade ${weatherPhysics.visibilityKm} km · Clique para abrir Clima`}
              >
                <span>{hudMeta.icon}</span>
                <span>
                  <strong className="text-amber-300">{liveWeather.temperatureC.toFixed(1)}°C</strong>
                  <span className="text-orange-200 text-[10px]"> (Sens. {liveWeather.feelsLikeC.toFixed(1)}°)</span>
                  {' '}
                  <span title={liveWeather.trendInfo?.hourlyLabel}>{trendArrow}</span>
                  {' · '}
                  <span className="text-slate-300">☁️ {Math.round(weatherPhysics.cloudCover * 100)}%</span>
                  {' · '}
                  <span className="text-emerald-300">💨 {Math.round(weatherPhysics.windSpeedKmh)}km/h</span>
                </span>
              </button>
            ),
          });
        }

        if (topBarConfig.items.uvIndex) {
          leftNodes.push({
            key: 'uvIndex',
            node: (
              <button
                type="button"
                onClick={() => setActiveTab('formulas')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[11px] transition-colors cursor-pointer shrink-0 ${realtimeUv.riskBgClass}`}
                title={`Índice UV em Tempo Real: ${realtimeUv.uvIndex.toFixed(1)} (${realtimeUv.riskLevel}) · Irrad. ${realtimeUv.erythemalMwM2} mW/m² · Clique para abrir detalhes em Fórmulas Solares`}
              >
                <span>☀️</span>
                <span>
                  UV: <strong>{realtimeUv.uvIndex.toFixed(1)}</strong>{' '}
                  <span className="text-[10px] opacity-90">({realtimeUv.riskLevel})</span>
                </span>
              </button>
            ),
          });
        }

        if (topBarConfig.items.lstSolar) {
          rightNodes.push({
            key: 'lstSolar',
            node: <span>LST Solar: <strong className="text-emerald-400">{solarResults.lstLocalFormatted}</strong></span>,
          });
        }

        if (topBarConfig.items.civilTime) {
          rightNodes.push({
            key: 'civilTime',
            node: (
              <span>
                {sceneTheme === 'city_real' && realCityVehicleMode === 'plane' ? (
                  <>
                    ✈️ Voo (UTC+0):{' '}
                    <strong className="text-sky-300">{formatUtcHMS(solarParams.referenceDate)} UTC+0</strong>
                  </>
                ) : (
                  <>
                    Hora Civil: <strong className="text-sky-300">{solarResults.localCivilTimeFormatted}</strong>
                    {solarResults.specialClockDisplay && (
                      <strong className="ml-1.5 text-amber-300">({solarResults.specialClockDisplay})</strong>
                    )}
                  </>
                )}
              </span>
            ),
          });
        }

        if (topBarConfig.items.timezoneBadge) {
          rightNodes.push({
            key: 'timezoneBadge',
            node: (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsTimezoneModalOpen(true)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-sans font-medium text-[11px] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  title={`Sistema de Fuso Ativo: ${solarResults.timezoneSystemDescription}${
                    historicalInfo?.timezonePronunciation ? ` | Pronúncia: ${historicalInfo.timezonePronunciation}` : ''
                  }. Clique para escolher entre todos os ${ALL_TIMEZONE_SYSTEMS.length} sistemas de fuso.`}
                >
                  <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>
                    {sceneTheme === 'city_real' && realCityVehicleMode === 'plane' && activeSystemMode === 'utc_standard'
                      ? '✈️ Horário do Voo (UTC+0 / Z)'
                      : (
                        <>
                          {activeSystemMeta.icon}{' '}
                          {activeSystemMode === 'noaa_official'
                            ? historicalInfo && historicalInfo.isAutoApplied
                              ? `NOAA ${historicalInfo.timezoneAbbrev} (UTC${historicalInfo.offsetHours >= 0 ? '+' : ''}${historicalInfo.offsetHours})`
                              : `NOAA Oficial (UTC${solarParams.civilTimezoneOffset >= 0 ? '+' : ''}${solarParams.civilTimezoneOffset})`
                            : solarResults.specialClockDisplay
                              ? `${activeSystemMeta.shortName} · ${solarResults.specialClockDisplay}`
                              : `${activeSystemMeta.shortName} (UTC${Number(solarParams.civilTimezoneOffset.toFixed(2)) >= 0 ? '+' : ''}${Number(solarParams.civilTimezoneOffset.toFixed(2))})`}
                        </>
                      )}
                  </span>
                  {historicalInfo?.isDst && (
                    <span className="ml-1 px-1 rounded bg-amber-400 text-slate-950 font-bold text-[9px] uppercase">
                      DST
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickHolidayInitialTab('holidays');
                    setIsQuickHolidayModalOpen(true);
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 text-amber-200 font-sans font-bold text-[11px] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  title="Painel de Configuração Rápida: Feriados Sazonais e Fuso Oficial"
                >
                  <Settings className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>Config. Rápida</span>
                </button>
              </div>
            ),
          });
        }

        return (
          <div className="pointer-events-auto px-4 py-1.5 flex flex-nowrap items-center justify-between gap-3 text-[11px] text-slate-300 bg-slate-950/75 border-b border-slate-800/60 backdrop-blur-md overflow-x-auto whitespace-nowrap">
            <div className="flex flex-nowrap items-center gap-2 font-mono tabular-nums shrink-0">
              <button
                type="button"
                onClick={() => setIsBarConfigModalOpen(true)}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0 font-sans text-[10px] font-semibold"
                title="Configuração: mostrar ou ocultar itens desta barra"
              >
                <Settings className="w-3 h-3 text-sky-400 shrink-0" />
                <span>Config.</span>
              </button>
              {leftNodes.length === 0 ? (
                <span className="text-[10px] text-slate-400 italic font-sans">
                  Todos os indicadores ocultos — clique em Config. para reexibir
                </span>
              ) : (
                leftNodes.map((item, idx) => (
                  <React.Fragment key={item.key}>
                    {idx > 0 && <span className="text-slate-600">·</span>}
                    {item.node}
                  </React.Fragment>
                ))
              )}
            </div>

            {rightNodes.length > 0 && (
              <div className="flex flex-nowrap items-center gap-2 font-mono tabular-nums text-slate-300 shrink-0">
                {rightNodes.map((item, idx) => (
                  <React.Fragment key={item.key}>
                    {idx > 0 && <span className="text-slate-600">·</span>}
                    {item.node}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. MAIN TAB CONTENT AREA */}
      <div className="flex-1 min-h-0 relative overflow-hidden">
        {/* INTERIOR DE IMÓVEIS REALISTAS (TODOS OS CENÁRIOS · CÔMODOS + ESCADAS + ESCADA DE EMERGÊNCIA) */}
        {activeTab === 'sim' &&
          viewMode === 'landscape' &&
          bigBenInteriorView === 'none' &&
          enteredBuildingTarget !== null &&
          buildingInteriorTelemetry !== null && (() => {
            const setMoveKey = (key: keyof PersonMoveInput, value: boolean) => {
              if (personMoveRef?.current) {
                personMoveRef.current[key] = value;
              }
            };
            const totalFloors = Math.max(1, buildingInteriorTelemetry.totalFloors);
            const isStairZone = buildingInteriorTelemetry.currentRoomLabel.includes('Escadaria');
            const isEmergencyZone = buildingInteriorTelemetry.onEmergencyStairs;

            return (
              <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-3 sm:p-4">
                {/* Top Interior Floor, Room, Fire Escape & Exit Bar */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="pointer-events-auto flex flex-col gap-1.5 px-3.5 py-2.5 rounded-2xl bg-slate-950/92 border border-amber-500/50 text-xs font-mono text-slate-200 shadow-2xl max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <DoorOpen className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="font-bold text-amber-200">{buildingInteriorTelemetry.buildingName}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-[11px]">
                        {buildingInteriorTelemetry.currentFloorLabel}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border font-bold text-[11px] ${
                          isEmergencyZone
                            ? 'bg-rose-500/25 border-rose-400/70 text-rose-200'
                            : isStairZone
                              ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                              : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        }`}
                      >
                        {isEmergencyZone
                          ? '🚨 Escada de Emergência Externa'
                          : isStairZone
                            ? '🪜 Escadaria Interna'
                            : `🛋️ ${buildingInteriorTelemetry.currentRoomLabel}`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                      <span>WASD andar · Shift correr · Arraste olhar · G ou Esc sair</span>
                      {buildingInteriorTelemetry.actionHintPt && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-bold">
                          {buildingInteriorTelemetry.actionHintPt}
                        </span>
                      )}
                    </div>

                    {buildingInteriorTelemetry.archetype === 'tv_studio' && (
                      <div className="pt-1.5 mt-0.5 border-t border-amber-500/30 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-amber-300 mr-1">
                          📺 Conteúdo da TV (Norte 0°):
                        </span>
                        <select
                          value={realCityTvContentMode}
                          onChange={(e) => onChangeRealCityTvContentMode?.(e.target.value as RealCityTvContentMode)}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-bold border bg-slate-900 text-amber-200 border-amber-400/60 cursor-pointer"
                          aria-label="Selecionar conteúdo da TV dentro do estúdio"
                        >
                          <option value="weather">Previsão do Tempo</option>
                          <option value="report">Reportagem</option>
                          <option value="work">Trabalho</option>
                        </select>
                        {realCityTvCameras.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onSelectRealCityTvCamera?.(0)}
                            className="px-2 py-0.5 rounded-lg text-[10px] font-bold border bg-sky-950/90 hover:bg-sky-900 text-sky-200 border-sky-500/50 cursor-pointer transition-colors"
                            title="Alternar para as câmeras rodeando a Cidade Real 360°"
                          >
                            🎥 Câmeras da Cidade ({realCityTvCameras.length})
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Floor Switcher, Fire Escape Teleport & Exit Controls */}
                  <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-950/92 border border-slate-700/80 text-xs font-mono text-slate-200 shadow-2xl">
                    <span className="text-[10px] font-bold text-slate-400 mr-0.5">Pavimentos:</span>
                    {Array.from({ length: totalFloors }).map((_, idx) => {
                      const label =
                        idx === 0
                          ? 'Térreo'
                          : idx === totalFloors - 1 && totalFloors > 2
                            ? 'Terraço'
                            : `${idx}º`;
                      const isActive = buildingInteriorTelemetry.currentFloor === idx;
                      return (
                        <button
                          key={`floor_jump_${idx}`}
                          type="button"
                          onClick={() => {
                            if (buildingActionRef?.current) {
                              buildingActionRef.current = { action: 'jump_floor', floorIndex: idx };
                            }
                          }}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-amber-500 text-slate-950 border-amber-300'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        if (buildingActionRef?.current) {
                          buildingActionRef.current = {
                            action: 'emergency_stairs',
                            floorIndex: buildingInteriorTelemetry.currentFloor,
                          };
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                        isEmergencyZone
                          ? 'bg-rose-500 text-white border-rose-300'
                          : 'bg-rose-950/85 hover:bg-rose-900 text-rose-200 border-rose-500/50'
                      }`}
                      title="Ir direto para a Escada de Emergência Externa no pavimento atual"
                    >
                      🚨 Escada Emergência
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (buildingActionRef?.current) {
                          buildingActionRef.current = { action: 'exit' };
                        } else {
                          onChangeEnteredBuilding?.(null);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-500 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Sair do imóvel e voltar para o cenário externo (G ou Esc)"
                    >
                      <LogOut className="w-3.5 h-3.5 text-amber-300" />
                      Sair do Imóvel
                    </button>
                  </div>
                </div>

                {/* Bottom-Left Indoor Touch / Click WASD Pad */}
                <div className="flex items-end justify-between">
                  <div
                    className="pointer-events-auto select-none flex items-end gap-2"
                    style={{ touchAction: 'none' }}
                  >
                    <div className="grid grid-cols-3 gap-1.5 p-2 rounded-2xl bg-slate-950/88 border border-amber-500/40 shadow-xl">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('sprint', true);
                        }}
                        onPointerUp={() => setMoveKey('sprint', false)}
                        onPointerCancel={() => setMoveKey('sprint', false)}
                        className="w-10 h-10 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border border-slate-700 text-[10px] font-mono font-bold text-amber-300 flex items-center justify-center cursor-pointer"
                        title="Correr (Shift)"
                      >
                        ⚡
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('forward', true);
                        }}
                        onPointerUp={() => setMoveKey('forward', false)}
                        onPointerCancel={() => setMoveKey('forward', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Andar para Frente (W)"
                      >
                        W
                      </button>
                      <div className="w-10 h-10" />

                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('left', true);
                        }}
                        onPointerUp={() => setMoveKey('left', false)}
                        onPointerCancel={() => setMoveKey('left', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Esquerda (A)"
                      >
                        A
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('backward', true);
                        }}
                        onPointerUp={() => setMoveKey('backward', false)}
                        onPointerCancel={() => setMoveKey('backward', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Andar para Trás (S)"
                      >
                        S
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('right', true);
                        }}
                        onPointerUp={() => setMoveKey('right', false)}
                        onPointerCancel={() => setMoveKey('right', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Direita (D)"
                      >
                        D
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* UNIVERSAL OUTDOOR ENTER-BUILDING PROMPT BAR (ALL 8 SCENARIOS) */}
        {activeTab === 'sim' &&
          viewMode === 'landscape' &&
          bigBenInteriorView === 'none' &&
          enteredBuildingTarget === null &&
          nearbyEnterable !== null && (
            <div className="pointer-events-none absolute bottom-4 right-3 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 px-3">
              <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-950/92 border border-amber-400/60 shadow-2xl text-xs font-mono text-slate-100">
                <DoorOpen className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="font-bold text-amber-200">{nearbyEnterable.target.name}</span>
                <span className="text-[11px] text-slate-400">
                  {nearbyEnterable.target.floors} pav. · Cômodos + Escadas + Emergência ·{' '}
                  {nearbyEnterable.distanceM.toFixed(1)}m
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (buildingActionRef?.current) {
                      buildingActionRef.current = {
                        action: 'enter_nearest',
                        target: nearbyEnterable.target,
                      };
                    } else {
                      onChangeEnteredBuilding?.(nearbyEnterable.target);
                    }
                  }}
                  className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
                >
                  🚪 Entrar [G]
                </button>
                {sceneTheme === 'city_real' && (
                  <div className="flex items-center gap-1 pl-1 border-l border-slate-700">
                    <span className="text-[10px] text-slate-400">Clique:</span>
                    <button
                      type="button"
                      onClick={() => onChangeRealCityBuildingClickAction?.('enter')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        realCityBuildingClickAction === 'enter'
                          ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      Entrar
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeRealCityBuildingClickAction?.('rooftop')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        realCityBuildingClickAction === 'rooftop'
                          ? 'bg-sky-500 text-slate-950 border-sky-300'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      Topo
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

        {/* DRONE NA CÂMERA (FPV 6-DoF IN-VIEWPORT HUD & FLIGHT PAD OVERLAY) */}
        {activeTab === 'sim' &&
          viewMode === 'landscape' &&
          enteredBuildingTarget === null &&
          cameraPreset === 'drone' && (() => {
            const setMoveKey = (key: keyof PersonMoveInput, value: boolean) => {
              if (personMoveRef?.current) {
                personMoveRef.current[key] = value;
              }
            };
            const altM = droneTelemetry?.altitudeM ?? 14;
            const speedKmh = droneTelemetry?.speedKmh ?? 0;
            const headingDeg = droneTelemetry?.headingDeg ?? 0;
            const pitchDeg = droneTelemetry?.pitchDeg ?? -18;

            return (
              <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
                {/* FPV Center Horizon & Gimbal Reticle */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-55">
                  <svg width="110" height="72" viewBox="0 0 110 72" fill="none">
                    <path d="M10 18 L10 8 L22 8" stroke="#38bdf8" strokeWidth="1.8" />
                    <path d="M100 18 L100 8 L88 8" stroke="#38bdf8" strokeWidth="1.8" />
                    <path d="M10 54 L10 64 L22 64" stroke="#38bdf8" strokeWidth="1.8" />
                    <path d="M100 54 L100 64 L88 64" stroke="#38bdf8" strokeWidth="1.8" />
                    <line x1="42" y1="36" x2="50" y2="36" stroke="#38bdf8" strokeWidth="1.5" />
                    <line x1="60" y1="36" x2="68" y2="36" stroke="#38bdf8" strokeWidth="1.5" />
                    <circle cx="55" cy="36" r="2.2" stroke="#34d399" strokeWidth="1.5" />
                  </svg>
                </div>

                {/* Top Drone Camera Telemetry & Control Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="pointer-events-auto inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-sky-400/50 text-xs font-mono text-slate-200 shadow-lg">
                    <Navigation className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="font-bold text-sky-300">Drone na Câmera (FPV)</span>
                    <span className="text-slate-600">|</span>
                    <span className="text-[11px] text-slate-300">
                      WASD voar · Espaço subir · C descer · Shift turbo · Arraste câmera
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeCameraPreset('free360')}
                      className="ml-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      Sair para Órbita
                    </button>
                  </div>

                  <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-sky-500/40 text-[11px] font-mono shadow-lg text-slate-200">
                    <span>
                      ALT: <strong className="text-amber-300">{altM.toFixed(1)}m</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      VEL: <strong className="text-emerald-300">{speedKmh} km/h</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      PROA: <strong className="text-sky-300">{headingDeg}°</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      GIMBAL: <strong className="text-indigo-300">{pitchDeg}°</strong>
                    </span>
                  </div>
                </div>

                {/* Bottom-Left Flight D-Pad + Ascend / Descend */}
                <div className="flex items-end justify-between">
                  <div
                    className="pointer-events-auto select-none flex items-end gap-2"
                    style={{ touchAction: 'none' }}
                  >
                    <div className="grid grid-cols-3 gap-1.5 p-2 rounded-2xl bg-slate-950/85 border border-slate-700/80 shadow-xl">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('sprint', true);
                        }}
                        onPointerUp={() => setMoveKey('sprint', false)}
                        onPointerCancel={() => setMoveKey('sprint', false)}
                        className="w-10 h-10 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border border-slate-700 text-[10px] font-mono font-bold text-amber-300 flex items-center justify-center cursor-pointer"
                        title="Turbo Drone (Shift)"
                      >
                        ⚡
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('forward', true);
                        }}
                        onPointerUp={() => setMoveKey('forward', false)}
                        onPointerCancel={() => setMoveKey('forward', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-sky-500 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Voar para Frente (W)"
                      >
                        W
                      </button>
                      <div className="w-10 h-10" />

                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('left', true);
                        }}
                        onPointerUp={() => setMoveKey('left', false)}
                        onPointerCancel={() => setMoveKey('left', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-sky-500 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Esquerda (A)"
                      >
                        A
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('backward', true);
                        }}
                        onPointerUp={() => setMoveKey('backward', false)}
                        onPointerCancel={() => setMoveKey('backward', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-sky-500 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Voar para Trás (S)"
                      >
                        S
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('right', true);
                        }}
                        onPointerUp={() => setMoveKey('right', false)}
                        onPointerCancel={() => setMoveKey('right', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-sky-500 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Direita (D)"
                      >
                        D
                      </button>
                    </div>

                    <div className="flex flex-col gap-1.5 p-2 rounded-2xl bg-slate-950/85 border border-sky-700/70 shadow-xl">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('ascend', true);
                        }}
                        onPointerUp={() => setMoveKey('ascend', false)}
                        onPointerCancel={() => setMoveKey('ascend', false)}
                        className="px-2.5 h-10 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 active:bg-sky-400 active:text-slate-950 border border-sky-500/50 text-xs font-mono font-bold text-sky-200 flex items-center gap-1 cursor-pointer"
                        title="Subir Drone (Espaço)"
                      >
                        <ArrowUp className="w-3.5 h-3.5" /> Subir
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('descend', true);
                        }}
                        onPointerUp={() => setMoveKey('descend', false)}
                        onPointerCancel={() => setMoveKey('descend', false)}
                        className="px-2.5 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-xs font-mono font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                        title="Descer Drone (C)"
                      >
                        <ArrowDown className="w-3.5 h-3.5" /> Descer
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* MODO PESSOA / CIDADE REAL EXPLORAÇÃO IN-VIEWPORT OVERLAY */}
        {activeTab === 'sim' &&
          viewMode === 'landscape' &&
          enteredBuildingTarget === null &&
          (sceneTheme === 'default' || sceneTheme === 'city_cars' || sceneTheme === 'city_people' || sceneTheme === 'city_real' || sceneTheme === 'farm' || sceneTheme === 'solar_time' || sceneTheme === 'geo_local' || sceneTheme === 'stonehenge') &&
          cameraPreset === 'person' && (() => {
            const setMoveKey = (key: keyof PersonMoveInput, value: boolean) => {
              if (personMoveRef?.current) {
                personMoveRef.current[key] = value;
              }
            };
            const signalDot = (color: SignalColor) =>
              color === 'green'
                ? 'bg-emerald-400'
                : color === 'yellow'
                  ? 'bg-amber-400'
                  : 'bg-rose-500';
            const signalLabel = (color: SignalColor) =>
              color === 'green' ? 'VERDE' : color === 'yellow' ? 'AMARELO' : 'VERMELHO';
            const activeGeoMeta = resolvedGeoInfo ? getGeoFeatureMeta(resolvedGeoInfo.featureId) : null;
            const activeModeTitle =
              sceneTheme === 'city_real'
                ? `Cidade Real · ${
                    realCityVehicleMode === 'drone'
                      ? 'Drone 6-DoF'
                      : realCityVehicleMode === 'plane'
                        ? 'Avião'
                        : realCityVehicleMode === 'car'
                          ? 'Dirigindo Carro'
                          : 'A Pé / Entrar & Subir Prédios'
                  }`
                : sceneTheme === 'default'
                  ? 'Modo Pessoa · Relógio Solar & Casa'
                  : sceneTheme === 'geo_local'
                    ? `Local Geográfico · ${activeGeoMeta?.name || 'Terreno'}`
                    : sceneTheme === 'stonehenge'
                      ? `Modo Pessoa · Stonehenge (${stonehengeReport?.culture.regionName || 'Solstício'})`
                      : sceneTheme === 'city_cars'
                        ? 'Modo Pessoa · Cidade De Carros'
                        : sceneTheme === 'city_people'
                          ? 'Modo Pessoa · Cidade De Pessoas'
                          : sceneTheme === 'solar_time'
                            ? 'Modo Pessoa · Relógio Hora Solar 24h'
                            : 'Modo Pessoa · Fazenda';

            const isAirVehicle =
              sceneTheme === 'city_real' &&
              (realCityVehicleMode === 'drone' || realCityVehicleMode === 'plane');

            return (
              <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
                {/* Top floating Semáforo / Fazenda / Cidade Real Telemetry & Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="pointer-events-auto inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-emerald-500/40 text-xs font-mono text-slate-200 shadow-lg">
                    <Footprints className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="font-bold text-emerald-300">{activeModeTitle}</span>
                    <span className="text-slate-600">|</span>
                    <span className="text-[11px] text-slate-300">
                      {sceneTheme === 'city_real' && realCityVehicleMode === 'walk'
                        ? 'WASD · Clique ou G entrar · Espaço subir topo · F descer'
                        : isAirVehicle
                          ? 'WASD voar · Espaço subir · C descer · Arraste câmera'
                          : 'WASD andar · Clique na casa ou G p/ entrar · Arraste olhar'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeCameraPreset('free360')}
                      className="ml-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      Sair para Órbita
                    </button>
                  </div>

                  {/* Right Status Panel */}
                  {sceneTheme === 'city_real' ? (
                    <div className="flex flex-col items-end gap-1.5">
                      <div className="pointer-events-auto flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-sky-500/40 text-[11px] font-mono shadow-lg text-slate-200">
                        <span className="font-bold text-sky-300">
                          🏙️ {realCityData?.cityName || 'Cidade'}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span>
                          Alt:{' '}
                          <strong className="text-amber-300">
                            {(realCityTelemetry?.altitudeM ?? 0) >= 1000
                              ? `${((realCityTelemetry?.altitudeM ?? 0) / 1000).toFixed(2).replace('.', ',')} km`
                              : `${realCityTelemetry?.altitudeM?.toFixed(1) ?? '0.0'}m`}
                          </strong>
                          {realCityVehicleMode === 'plane' && (
                            <span className="text-indigo-300 ml-1">
                              / {planeMaxAltitudeM >= 1000
                                ? `${(planeMaxAltitudeM / 1000).toFixed(planeMaxAltitudeM % 1000 === 0 ? 0 : 1).replace('.', ',')} km`
                                : `${planeMaxAltitudeM}m`}
                            </span>
                          )}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span>
                          Vel: <strong className="text-emerald-300">{realCityTelemetry?.speedKmh ?? 0} km/h</strong>
                        </span>
                        {realCityTelemetry?.onBuildingName && (
                          <>
                            <span className="text-slate-600">·</span>
                            <span className="text-amber-200 font-bold">
                              Topo: {realCityTelemetry.onBuildingName}
                            </span>
                          </>
                        )}
                        {/* Quick in-HUD Vehicle Mode & Rooftop Climb Switcher */}
                        <div className="flex items-center gap-1 ml-1">
                          {(
                            [
                              { id: 'walk', label: '🚶 A Pé' },
                              { id: 'drone', label: '🚁 Drone' },
                              { id: 'plane', label: '✈️ Avião' },
                              { id: 'car', label: '🚗 Carro' },
                            ] as Array<{ id: RealCityVehicleMode; label: string }>
                          ).map((vm) => (
                            <button
                              key={vm.id}
                              type="button"
                              onClick={() => onChangeRealCityVehicleMode?.(vm.id)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                realCityVehicleMode === vm.id
                                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                              }`}
                            >
                              {vm.label}
                            </button>
                          ))}
                          {realCityVehicleMode === 'walk' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  if (realCityActionRef?.current) {
                                    realCityActionRef.current.action = 'climb_nearest';
                                  }
                                }}
                                className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                                title="Subir no topo do prédio mais próximo (Espaço)"
                              >
                                🪜 Subir Prédio
                              </button>
                              {(realCityTelemetry?.altitudeM ?? 0) > 1.0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (realCityActionRef?.current) {
                                      realCityActionRef.current.action = 'descend';
                                    }
                                  }}
                                  className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 cursor-pointer"
                                  title="Descer para a rua (F)"
                                >
                                  ⬇️ Rua
                                </button>
                              )}
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setIsRealCityGlobalMapOpen(true)}
                            className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/25 hover:bg-indigo-500/45 text-indigo-200 border border-indigo-400/50 cursor-pointer transition-colors"
                            title="Abrir Mapa Global Interativo do Mundo Todo dentro da Cidade Real"
                          >
                            🗺️ Mapa Global
                          </button>
                          <button
                            type="button"
                            onClick={() => onFocusRealCityTv?.()}
                            className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer transition-colors"
                            title="Entrar no Estúdio de TV dentro do prédio (virado para o Norte) com Previsão do Tempo, Reportagem e Trabalho"
                          >
                            📺 Estúdio de TV
                          </button>
                        </div>
                      </div>

                      {realCityVehicleMode === 'plane' && (
                        <div className="pointer-events-auto flex flex-col gap-2 px-3 py-2 rounded-xl bg-slate-950/92 border border-indigo-500/45 text-[11px] font-mono shadow-lg text-slate-200 max-w-md w-full sm:w-auto">
                          {/* Standard Aviation UTC+0 Live Clock Header */}
                          <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800/90">
                            <span className="text-[10px] font-bold text-cyan-300 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-cyan-400" />
                              Horário do Voo (UTC+0):
                            </span>
                            <span className="text-[11px] font-bold text-white tabular-nums">
                              {formatUtcHMS(solarParams.referenceDate)}{' '}
                              <span className="text-cyan-300">UTC+0 (Z)</span>
                              <span className="text-slate-400 font-normal ml-1.5 text-[10px]">
                                {formatUtcDateShort(solarParams.referenceDate)}
                              </span>
                            </span>
                          </div>

                          {/* Live Active Worldwide Express Flight Banner */}
                          {planeFlightPlan?.active ? (
                            <div className="p-2 rounded-lg bg-indigo-500/20 border border-indigo-400/50 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-indigo-200 flex items-center gap-1.5">
                                  <Plane className="w-3.5 h-3.5 text-amber-300" />
                                  {planeFlightPlan.originName} → {planeFlightPlan.destName}
                                </span>
                                <button
                                  type="button"
                                  onClick={onCancelGlobalPlaneFlight}
                                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-600 text-[10px] text-slate-200 cursor-pointer"
                                >
                                  Assumir Manual
                                </button>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                                <div
                                  className="h-full bg-amber-400 transition-all duration-100"
                                  style={{
                                    width: `${Math.round((realCityTelemetry?.flightProgress ?? 0) * 100)}%`,
                                  }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-cyan-200">
                                <span>
                                  Decolagem:{' '}
                                  <strong className="text-white">
                                    {formatUtcHMS(planeFlightPlan.departureUtcMs, 0)} UTC+0
                                  </strong>
                                </span>
                                <span>
                                  Pouso (ETA):{' '}
                                  <strong className="text-emerald-300">
                                    {formatUtcHMS(planeFlightPlan.estimatedArrivalUtcMs, 0)} UTC+0
                                  </strong>
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-slate-300">
                                <span>
                                  Restam:{' '}
                                  <strong className="text-amber-300">
                                    {(realCityTelemetry?.flightRemainingKm ?? planeFlightPlan.totalDistanceKm).toLocaleString('pt-BR')} km
                                  </strong>
                                  {realCityTelemetry?.flightRemainingSec !== undefined &&
                                    realCityTelemetry?.flightRemainingSec !== null && (
                                      <span className="text-sky-300 ml-1.5">
                                        · {formatFlightCountdown(realCityTelemetry.flightRemainingSec)}
                                      </span>
                                    )}
                                </span>
                                <span>
                                  {Math.round((realCityTelemetry?.flightProgress ?? 0) * 100)}% ·{' '}
                                  {(realCityTelemetry?.liveLat ?? solarParams.latitude).toFixed(1)}°,{' '}
                                  {(realCityTelemetry?.liveLng ?? solarParams.longitude).toFixed(1)}°
                                </span>
                              </div>
                            </div>
                          ) : (
                            /* Quick Express World Travel Strip inside HUD */
                            <div className="flex flex-col gap-1 pb-1.5 border-b border-slate-800">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold text-sky-300 flex items-center gap-1">
                                  <Globe className="w-3 h-3 text-sky-400" />
                                  Viajar pelo Mundo ({formatFlightDuration(planeFlightDurationSec)}):
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] text-slate-400">
                                    {(realCityTelemetry?.liveLat ?? solarParams.latitude).toFixed(2)}°,{' '}
                                    {(realCityTelemetry?.liveLng ?? solarParams.longitude).toFixed(2)}°
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setIsRealCityGlobalMapOpen(true)}
                                    className="px-1.5 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-[10px] font-bold cursor-pointer"
                                  >
                                    🗺️ Mapa
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-1">
                                {[
                                  'São Paulo',
                                  'Rio de Janeiro',
                                  'Nova York',
                                  'Tóquio',
                                  'Paris',
                                  'Londres',
                                  'Dubai',
                                  'Sydney',
                                ]
                                  .map((cityName) => WORLD_CITY_PRESETS.find((c) => c.name === cityName))
                                  .filter((c): c is RealCitySearchResult => Boolean(c))
                                  .map((c) => (
                                    <button
                                      key={`hud_fly_${c.name}`}
                                      type="button"
                                      onClick={() => onStartGlobalPlaneFlight?.(c.lat, c.lng, c.name, c.country)}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                        realCityData?.cityName === c.name
                                          ? 'bg-sky-500/25 text-sky-200 border-sky-400'
                                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-indigo-500/30 hover:border-indigo-400'
                                      }`}
                                      title={`Voar de avião até ${c.displayName} em ${formatFlightDuration(planeFlightDurationSec)}`}
                                    >
                                      ✈️ {c.name}
                                    </button>
                                  ))}
                              </div>
                            </div>
                          )}

                          {/* Tempo da Viagem de Avião (mín. 1s · Segundos / Minutos / Horas · máx. 24h) */}
                          <div className="flex flex-col gap-1.5 pb-1.5 border-b border-slate-800">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold text-amber-300 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-400" />
                                Tempo de Voo (1s – 24h):
                              </span>
                              <span className="text-[10px] font-bold text-emerald-300">
                                {formatFlightDuration(planeFlightDurationSec)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1">
                                {(
                                  [
                                    { id: 'seconds', label: 'Seg' },
                                    { id: 'minutes', label: 'Min' },
                                    { id: 'hours', label: 'Hora' },
                                  ] as Array<{ id: PlaneFlightTimeUnit; label: string }>
                                ).map((u) => (
                                  <button
                                    key={`hud_u_${u.id}`}
                                    type="button"
                                    onClick={() => {
                                      setPlaneDurationUnit(u.id);
                                      if (u.id === 'minutes' && planeFlightDurationSec < 60) {
                                        onChangePlaneFlightDurationSec?.(60);
                                      } else if (u.id === 'hours' && planeFlightDurationSec < 3600) {
                                        onChangePlaneFlightDurationSec?.(3600);
                                      }
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                      planeDurationUnit === u.id
                                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                                    }`}
                                  >
                                    {u.label}
                                  </button>
                                ))}
                              </div>
                              <div className="flex items-center gap-1.5 flex-1">
                                <input
                                  type="range"
                                  min={1}
                                  max={unitSliderMax}
                                  step={1}
                                  value={unitSliderVal}
                                  onChange={(e) => {
                                    const nextSec = Number(e.target.value) * unitFactor;
                                    onChangePlaneFlightDurationSec?.(nextSec);
                                  }}
                                  className="w-full accent-amber-400 cursor-pointer h-1.5"
                                  aria-label="Controle deslizante do tempo de voo do avião"
                                />
                                <input
                                  type="number"
                                  min={planeDurationUnit === 'seconds' ? 1 : 0.01}
                                  max={unitMaxVal}
                                  step={planeDurationUnit === 'seconds' ? 1 : 'any'}
                                  value={unitDisplayVal}
                                  onChange={(e) => {
                                    const raw = Number(e.target.value);
                                    if (!Number.isNaN(raw) && raw > 0) {
                                      onChangePlaneFlightDurationSec?.(
                                        Math.max(
                                          PLANE_MIN_FLIGHT_DURATION_SEC,
                                          Math.min(PLANE_MAX_FLIGHT_DURATION_SEC, Math.round(raw * unitFactor))
                                        )
                                      );
                                    }
                                  }}
                                  className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-right text-amber-200 font-bold text-[10px] focus:outline-none focus:border-amber-400"
                                  aria-label="Valor do tempo de voo do avião"
                                />
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              {[
                                { s: 1, label: '1s', unit: 'seconds' as PlaneFlightTimeUnit },
                                { s: 4, label: '4s', unit: 'seconds' as PlaneFlightTimeUnit },
                                { s: 15, label: '15s', unit: 'seconds' as PlaneFlightTimeUnit },
                                { s: 60, label: '1m', unit: 'minutes' as PlaneFlightTimeUnit },
                                { s: 300, label: '5m', unit: 'minutes' as PlaneFlightTimeUnit },
                                { s: 3600, label: '1h', unit: 'hours' as PlaneFlightTimeUnit },
                                { s: 43200, label: '12h', unit: 'hours' as PlaneFlightTimeUnit },
                                { s: 86400, label: '24h', unit: 'hours' as PlaneFlightTimeUnit },
                              ].map((tp) => (
                                <button
                                  key={`hud_tp_${tp.s}`}
                                  type="button"
                                  onClick={() => {
                                    setPlaneDurationUnit(tp.unit);
                                    onChangePlaneFlightDurationSec?.(tp.s);
                                  }}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                    planeFlightDurationSec === tp.s
                                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                                  }`}
                                >
                                  {tp.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Velocidade de Deslocamento Global Manual */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-400">Escala Voo:</span>
                            <div className="flex items-center gap-1">
                              {(
                                [
                                  { id: 'city', label: 'Cidade 1x' },
                                  { id: 'regional', label: 'Regional' },
                                  { id: 'global', label: '🌍 Global' },
                                ] as Array<{ id: PlaneTravelSpeedMode; label: string }>
                              ).map((sp) => (
                                <button
                                  key={sp.id}
                                  type="button"
                                  onClick={() => onChangePlaneTravelSpeedMode?.(sp.id)}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                    planeTravelSpeedMode === sp.id
                                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                                  }`}
                                >
                                  {sp.label}
                                </button>
                              ))}
                              {planeTravelSpeedMode !== 'city' && realCityTelemetry?.liveLat !== undefined && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onLoadRealCity?.(
                                      realCityTelemetry.liveLat!,
                                      realCityTelemetry.liveLng!,
                                      undefined,
                                      'Mundo',
                                      true
                                    )
                                  }
                                  className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                                  title="Carregar cidade real nas coordenadas atuais sob o avião"
                                >
                                  📍 Carregar Aqui
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Altura Máxima do Avião (máx. 11 km) */}
                          <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-800">
                            <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                              <Plane className="w-3.5 h-3.5 text-indigo-400" />
                              Altura Máxima (máx. 11 km)
                            </span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={PLANE_MIN_CEILING_M}
                                max={PLANE_MAX_CEILING_M}
                                step={50}
                                value={planeMaxAltitudeM}
                                onChange={(e) => {
                                  const raw = Number(e.target.value);
                                  if (!Number.isNaN(raw)) {
                                    onChangePlaneMaxAltitudeM?.(raw);
                                  }
                                }}
                                className="w-20 px-1.5 py-0.5 rounded bg-slate-900 border border-indigo-500/50 text-right text-amber-300 font-bold text-[11px] focus:outline-none focus:border-indigo-400"
                                aria-label="Altura máxima do avião em metros"
                              />
                              <span className="text-[10px] text-slate-400">
                                m ({(planeMaxAltitudeM / 1000).toFixed(2).replace('.', ',')} km)
                              </span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={PLANE_MIN_CEILING_M}
                            max={PLANE_MAX_CEILING_M}
                            step={50}
                            value={planeMaxAltitudeM}
                            onChange={(e) => onChangePlaneMaxAltitudeM?.(Number(e.target.value))}
                            className="w-full accent-indigo-400 cursor-pointer h-1.5"
                            aria-label="Controle deslizante de altura máxima do avião"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            {[
                              { m: 220, label: '220m' },
                              { m: 500, label: '500m' },
                              { m: 1000, label: '1 km' },
                              { m: 3000, label: '3 km' },
                              { m: 6000, label: '6 km' },
                              { m: 11000, label: '11 km' },
                            ].map((preset) => (
                              <button
                                key={preset.m}
                                type="button"
                                onClick={() => onChangePlaneMaxAltitudeM?.(preset.m)}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                  planeMaxAltitudeM === preset.m
                                    ? 'bg-indigo-500 text-white border-indigo-300'
                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : sceneTheme === 'farm' ? (
                    <div className="pointer-events-auto inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-emerald-600/40 text-[11px] font-mono shadow-lg text-emerald-200">
                      <Tractor className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        Postes ≤ -3°: <strong>{solarResults.solarAltitudeDeg <= -3.0 ? 'LIGADOS' : 'DESL.'}</strong>
                      </span>
                      <span className="text-slate-600">·</span>
                      <span>
                        Casas/Celeiro ≤ -4,5°: <strong>{solarResults.solarAltitudeDeg <= -4.5 ? 'LIGADOS' : 'DESL.'}</strong>
                      </span>
                    </div>
                  ) : (
                    <div className="pointer-events-auto inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-700 text-[11px] font-mono shadow-lg">
                      <span className="text-slate-400 font-bold">Semáforos:</span>
                      <span className="inline-flex items-center gap-1.5 text-slate-100">
                        <span className={`w-2.5 h-2.5 rounded-full ${signalDot(trafficSignal.ew)}`} />
                        L/O: <strong>{signalLabel(trafficSignal.ew)}</strong>
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="inline-flex items-center gap-1.5 text-slate-100">
                        <span className={`w-2.5 h-2.5 rounded-full ${signalDot(trafficSignal.ns)}`} />
                        N/S: <strong>{signalLabel(trafficSignal.ns)}</strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom-Left Touch / Click WASD D-Pad (+ Ascend / Descend for Drone & Airplane) */}
                <div className="flex items-end justify-between">
                  <div
                    className="pointer-events-auto select-none flex items-end gap-2"
                    style={{ touchAction: 'none' }}
                  >
                    <div className="grid grid-cols-3 gap-1.5 p-2 rounded-2xl bg-slate-950/85 border border-slate-700/80 shadow-xl">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('sprint', true);
                        }}
                        onPointerUp={() => setMoveKey('sprint', false)}
                        onPointerCancel={() => setMoveKey('sprint', false)}
                        className="w-10 h-10 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border border-slate-700 text-[10px] font-mono font-bold text-amber-300 flex items-center justify-center cursor-pointer"
                        title="Turbo / Correr (Shift)"
                      >
                        ⚡
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('forward', true);
                        }}
                        onPointerUp={() => setMoveKey('forward', false)}
                        onPointerCancel={() => setMoveKey('forward', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Frente / Acelerar (W)"
                      >
                        W
                      </button>
                      <div className="w-10 h-10" />

                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('left', true);
                        }}
                        onPointerUp={() => setMoveKey('left', false)}
                        onPointerCancel={() => setMoveKey('left', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Esquerda (A)"
                      >
                        A
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('backward', true);
                        }}
                        onPointerUp={() => setMoveKey('backward', false)}
                        onPointerCancel={() => setMoveKey('backward', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Trás / Frear (S)"
                      >
                        S
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setMoveKey('right', true);
                        }}
                        onPointerUp={() => setMoveKey('right', false)}
                        onPointerCancel={() => setMoveKey('right', false)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border border-slate-600 text-sm font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Direita (D)"
                      >
                        D
                      </button>
                    </div>

                    {isAirVehicle && (
                      <div className="flex flex-col gap-1.5 p-2 rounded-2xl bg-slate-950/85 border border-sky-700/70 shadow-xl">
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            setMoveKey('ascend', true);
                          }}
                          onPointerUp={() => setMoveKey('ascend', false)}
                          onPointerCancel={() => setMoveKey('ascend', false)}
                          className="px-2.5 h-10 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 active:bg-sky-400 active:text-slate-950 border border-sky-500/50 text-xs font-mono font-bold text-sky-200 flex items-center gap-1 cursor-pointer"
                          title="Subir Altitude (Espaço)"
                        >
                          <ArrowUp className="w-3.5 h-3.5" /> Subir
                        </button>
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            setMoveKey('descend', true);
                          }}
                          onPointerUp={() => setMoveKey('descend', false)}
                          onPointerCancel={() => setMoveKey('descend', false)}
                          className="px-2.5 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-xs font-mono font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                          title="Descer Altitude (C)"
                        >
                          <ArrowDown className="w-3.5 h-3.5" /> Descer
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* INTERNO BIG BEN OVERLAY BAR (Sala dos Sinos, Escada & Sala do Relógio + Modo Intocável / Tocável) */}
          {activeTab === 'sim' && bigBenInteriorView !== 'none' && (
            <>
              <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-col items-center gap-2">
                {isBigBenPanelCollapsed ? (
                  <div className="pointer-events-auto rounded-2xl bg-slate-950/92 border border-amber-500/45 shadow-2xl px-3 py-1.5 flex flex-wrap items-center gap-2 text-xs font-mono text-slate-200">
                    <span className="font-bold text-amber-300">
                      🕰️ Painel Interno Big Ben
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-white font-bold tabular-nums text-[11px]">
                      🕒 {bigBenTelemetry?.internalClockFormatted ?? solarResults.localCivilTimeDate.toISOString().slice(11, 19)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsBigBenPanelCollapsed(false)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Abrir novamente o Painel Interno Big Ben"
                    >
                      <ChevronDown className="w-3.5 h-3.5 text-amber-300" /> Abrir Painel
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeBigBenInteriorView?.('none')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-500/40 cursor-pointer"
                    >
                      ✕ Voltar à Cidade
                    </button>
                  </div>
                ) : (
                <div className="pointer-events-auto w-full max-w-6xl rounded-2xl bg-slate-950/92 backdrop-blur-md border border-amber-500/45 shadow-2xl px-3.5 py-2.5 flex flex-col gap-2 text-xs font-mono text-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-amber-300 mr-1">
                        🕰️ Interno Big Ben
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeBigBenInteriorView?.('belfry')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                          bigBenInteriorView === 'belfry'
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        🔔 Sala dos Sinos
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeBigBenInteriorView?.('clock_room')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                          bigBenInteriorView === 'clock_room'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                            : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        ⚙️ Sala do Relógio (Mecanismo 1859)
                      </button>

                      {/* Walk vs Orbit Switcher */}
                      <div className="inline-flex rounded-lg overflow-hidden border border-slate-700 bg-slate-900 ml-1">
                        <button
                          type="button"
                          onClick={() => onChangeBigBenWalkMode?.(true)}
                          className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                            bigBenWalkMode
                              ? 'bg-sky-500 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                          title="Andar livremente em 1ª pessoa por dentro e subir/descer a escada entre as salas"
                        >
                          🚶 Andar + Escada
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeBigBenWalkMode?.(false)}
                          className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                            !bigBenWalkMode
                              ? 'bg-sky-500 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                          title="Câmera orbital fixa panorâmica da sala"
                        >
                          🎥 Órbita
                        </button>
                      </div>

                      {/* Intocável vs Tocável Mode Switcher */}
                      <div className="inline-flex rounded-lg overflow-hidden border border-amber-500/45 bg-slate-900 ml-1">
                        <button
                          type="button"
                          onClick={() => onChangeBigBenInteractionMode?.('intocavel')}
                          className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                            bigBenInteractionMode === 'intocavel'
                              ? 'bg-indigo-500 text-white'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                          title="Modo Intocável: modo museu, você observa sem alterar nenhum ponteiro ou mecanismo"
                        >
                          🔒 Intocável
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeBigBenInteractionMode?.('tocavel')}
                          className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                            bigBenInteractionMode === 'tocavel'
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                          title="Modo Tocável: toque ou arraste ponteiros, engrenagens, sinos e trens para alterar a hora do relógio"
                        >
                          ✋ Tocável (Alterar Hora)
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onResetBigBenInteriorCamera?.()}
                        className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                        title="Reposicionar na entrada da sala"
                      >
                        🎯 Enquadrar
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsBigBenPanelCollapsed(true)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-amber-200 border border-amber-500/40 flex items-center gap-1 cursor-pointer transition-colors"
                        title="Guardar (recolher) o Painel Interno Big Ben para visualizar o interior sem obstruções"
                      >
                        <ChevronUp className="w-3.5 h-3.5 text-amber-400" /> Guardar Painel
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeBigBenInteriorView?.('none')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-500/40 cursor-pointer"
                      >
                        ✕ Voltar à Cidade
                      </button>
                    </div>
                  </div>

                  {/* Live Mechanical, Floor & Mode Telemetry + Instant Tests */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-[10.5px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-white font-bold tabular-nums">
                        🕒 Interno: {bigBenTelemetry?.internalClockFormatted ?? solarResults.localCivilTimeDate.toISOString().slice(11, 19)}
                      </span>
                      {bigBenWalkMode && bigBenTelemetry?.currentFloorLabel && (
                        <span className="px-2 py-0.5 rounded bg-sky-950/85 border border-sky-500/50 text-sky-200 font-semibold">
                          {bigBenTelemetry.currentFloorLabel}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded border font-semibold ${
                          bigBenTelemetry?.internalMaintenanceOff
                            ? 'bg-amber-950/90 border-amber-400/60 text-amber-200'
                            : 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                        }`}
                      >
                        {bigBenTelemetry?.internalStatusLabel ?? '✅ Sistema Interno 100% Ligado'}
                      </span>
                      {bigBenTelemetry?.nextFullHourFormatted && (
                        <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/40 text-amber-200 font-semibold tabular-nums">
                          🛎️ Próx. Hora Cheia: {bigBenTelemetry.nextFullHourFormatted} ({bigBenTelemetry.nextFullHourStrikes}×)
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded border font-semibold ${
                          bigBenTelemetry?.newYearSpecialActive
                            ? 'bg-fuchsia-950/85 border-fuchsia-400/55 text-fuchsia-200'
                            : 'bg-slate-900 border-slate-700 text-slate-200'
                        }`}
                      >
                        {bigBenTelemetry?.newYearSpecialActive
                          ? '🎄 Ano Novo: -33s (59:27→00:00)'
                          : '🎼 Padrão: -24s (59:36→00:00)'}
                      </span>
                      <span className="text-amber-200 font-semibold">
                        {bigBenTelemetry?.activeStatusLabel ?? 'Westminster Quarters & Big Ben'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-slate-400 mr-0.5">Ano Novo (-33s):</span>
                      <div className="inline-flex rounded overflow-hidden border border-fuchsia-500/45 bg-slate-900 mr-1">
                        {(
                          [
                            { id: 'auto', label: 'Auto (23/12–04/01)' },
                            { id: 'forcar_ano_novo', label: 'Forçar -33s' },
                            { id: 'desativado', label: 'Padrão -24s' },
                          ] as Array<{ id: BigBenNewYearConfigMode; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeBigBenNewYearConfigMode?.(opt.id)}
                            className={`px-1.5 py-0.5 text-[10px] font-bold cursor-pointer transition-colors ${
                              bigBenNewYearConfigMode === opt.id
                                ? 'bg-fuchsia-500 text-slate-950'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <span className="text-slate-400 mr-0.5">Testar Sinos:</span>
                      {(
                        [
                          { label: 'Q1 (15:00→15:05)', min: 14, sec: 57 },
                          { label: 'Q2 (30:00→30:10)', min: 29, sec: 57 },
                          { label: 'Q3 (45:00→45:15)', min: 44, sec: 57 },
                          {
                            label:
                              bigBenTelemetry?.q4LeadSeconds === 33
                                ? 'Hora Cheia (59:27→00:00)'
                                : 'Hora Cheia (59:36→00:00)',
                            min: 59,
                            sec: bigBenTelemetry?.q4LeadSeconds === 33 ? 24 : 33,
                          },
                        ] as Array<{ label: string; min: number; sec: number }>
                      ).map((q) => (
                        <button
                          key={q.label}
                          type="button"
                          onClick={() => {
                            const base = solarResults.localCivilTimeDate;
                            const off =
                              solarResults.historicalTimezoneInfo?.offsetHours ??
                              solarParams.civilTimezoneOffset;
                            const targetUtc = new Date(
                              Date.UTC(
                                base.getUTCFullYear(),
                                base.getUTCMonth(),
                                base.getUTCDate(),
                                base.getUTCHours(),
                                q.min,
                                q.sec
                              ) -
                                off * 3600000
                            );
                            onUpdateParams({ referenceDate: targetUtc, gameTimeSpeed: 1 });
                            if (!isPlaying) onTogglePlay();
                          }}
                          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-amber-500/35 text-amber-200 text-[10px] font-semibold cursor-pointer"
                        >
                          {q.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const yr = solarResults.localCivilTimeDate.getUTCFullYear();
                          const off =
                            solarResults.historicalTimezoneInfo?.offsetHours ??
                            solarParams.civilTimezoneOffset;
                          const targetUtc = new Date(Date.UTC(yr, 11, 23, 11, 59, 23) - off * 3600000);
                          onUpdateParams({ referenceDate: targetUtc, gameTimeSpeed: 1 });
                          if (!isPlaying) onTogglePlay();
                        }}
                        className="px-2 py-0.5 rounded bg-fuchsia-950/90 hover:bg-fuchsia-900 border border-fuchsia-400/50 text-fuchsia-200 text-[10px] font-semibold cursor-pointer"
                        title="Ir para 23/12 11:59:23 (4s antes das Westminster Chimes -33s da badalada das 12:00)"
                      >
                        🎄 23/12 11:59:23 (-33s)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const tz =
                            solarResults.timezoneSystemMode === 'custom_own'
                              ? 'CustomOwn'
                              : solarResults.historicalTimezoneInfo?.timeZoneId ??
                                solarParams.timeZoneId ??
                                'Europe/London';
                          let info = findNextDstTransitionByDirection(
                            tz,
                            new Date(),
                            'advance',
                            solarParams.customOwnTimezone,
                            { lat: solarParams.latitude, lon: solarParams.longitude }
                          );
                          let useTz = tz;
                          if (!info.hasTransition || !info.transitionUtcDate) {
                            useTz = 'Europe/London';
                            info = findNextDstTransitionByDirection(useTz, new Date(), 'advance');
                          }
                          if (info.hasTransition && info.transitionUtcDate) {
                            const is30 =
                              Math.abs((Math.abs(info.deltaMinutes ?? 60) % 60) - 30) <= 2;
                            const jumpSecBefore = is30 ? 10 * 60 + 8 : 52 * 60 + 40;
                            onUpdateParams({
                              referenceDate: new Date(
                                info.transitionUtcDate.getTime() - jumpSecBefore * 1000
                              ),
                              timezoneSystemMode: useTz === 'CustomOwn' ? 'custom_own' : 'noaa_official',
                              autoHistoricalTimezone: true,
                              timeZoneId: useTz,
                              gameTimeSpeed: 10,
                            });
                            if (!isPlaying) onTogglePlay();
                          }
                        }}
                        className="px-2 py-0.5 rounded bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400/50 text-indigo-200 text-[10px] font-semibold cursor-pointer"
                        title="Salta para o início da manutenção interna (-52m40s ou -10m08s) para ver o sistema interno desligar e religar 100% depois"
                      >
                        🔧 Testar Manutenção Interna
                      </button>

                      {/* Diorama de Manutenção Toggle & Slider */}
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900 border border-amber-500/40">
                        <button
                          type="button"
                          onClick={() => {
                            onChangeBigBenDioramaMode?.(!bigBenDioramaMode);
                            if (!bigBenDioramaMode) onChangeBigBenInteriorView?.('clock_room');
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                            bigBenDioramaMode
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-amber-200 hover:bg-slate-700'
                          }`}
                          title="Modo Diorama de Manutenção: 'explode' o mecanismo da Sala do Relógio com guias de latão mantendo as engrenagens funcionando"
                        >
                          🧩 Diorama Explodido {bigBenDioramaMode ? 'ON' : 'OFF'}
                        </button>
                        {bigBenDioramaMode && (
                          <input
                            type="range"
                            min="0.3"
                            max="2.5"
                            step="0.05"
                            value={bigBenDioramaFactor}
                            onChange={(e) => onChangeBigBenDioramaFactor?.(parseFloat(e.target.value))}
                            className="w-20 accent-amber-400 cursor-pointer h-1"
                            title="Fator de Separação do Diorama"
                          />
                        )}
                      </div>

                      {/* Post-Transition Error Correction Button */}
                      {bigBenTelemetry?.hasPostTransitionError ? (
                        <button
                          type="button"
                          onClick={() => onCorrectBigBenError?.()}
                          className="px-2.5 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-extrabold cursor-pointer shadow-lg animate-pulse"
                          title="Corrigir o erro pós-troca de horário ajustando os pesos do pêndulo na Sala do Relógio"
                        >
                          🪙 Corrigir Erro (+{(bigBenTelemetry?.postTransitionErrorMin ?? 0).toFixed(1)}m)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            // Trigger test error on demand
                            onCorrectBigBenError?.();
                          }}
                          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-semibold cursor-pointer"
                          title="Sem erro pós-troca pendente (0,0s)"
                        >
                          ✅ Erro 0,0s (Pêndulo Ok)
                        </button>
                      )}

                      {/* Timbre do Sino: Big Ben clássico 100% Realista vs Sino de igreja moderno */}
                      <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500/40">
                        <span className="text-slate-400 text-[10px] font-semibold mr-0.5">🔔 Timbre:</span>
                        <button
                          type="button"
                          onClick={() => onChangeBigBenBellTimbre?.('classico_100_realista')}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                            bigBenBellTimbre === 'classico_100_realista'
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                          title="Big Ben clássico 100% Realista: Bronze 1859 Whitechapel, batimento da rachadura histórica (2.0 vs 2.012) e graves profundos"
                        >
                          🏛️ Clássico Realista
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeBigBenBellTimbre?.('moderno_igreja')}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                            bigBenBellTimbre === 'moderno_igreja'
                              ? 'bg-sky-400 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                          title="Sino de igreja moderno: Afinação Simpson harmônica pura, ressonância cristalina sem dissonância"
                        >
                          ⛪ Igreja Moderno
                        </button>
                        <button
                          type="button"
                          onClick={() => onPreviewBigBenTimbre?.()}
                          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 text-[9.5px] font-semibold cursor-pointer border border-slate-700"
                          title="Ouvir badalada de teste no timbre selecionado"
                        >
                          🔊 Ouvir
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onToggleBigBenAudioPanel?.(!bigBenAudioPanelOpen);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold cursor-pointer border transition-colors ${
                            bigBenAudioPanelOpen
                              ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                              : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                          }`}
                          title="Abrir/fechar opções avançadas de áudio do Big Ben (Intensidade, Distância, Reverberação e Eco)"
                        >
                          🎛️ Áudio & Eco
                        </button>
                      </div>

                      {bigBenAudioPanelOpen && (
                        <div className="w-full mt-1 p-2.5 rounded-xl bg-slate-950/95 border border-amber-500/50 space-y-2 text-[10px]">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                            <span className="font-bold text-amber-300">
                              🎛️ Opções de Áudio do Big Ben · Intensidade, Distância, Reverb & Eco
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-sky-300">
                                📍 Distância Câmera: {bigBenCameraDistanceMeters >= 1000 ? `${(bigBenCameraDistanceMeters / 1000).toFixed(2)} km` : `${Math.round(bigBenCameraDistanceMeters)} m`}
                              </span>
                              <button
                                type="button"
                                onClick={() => onPreviewBigBenBell?.(4)}
                                className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold cursor-pointer"
                              >
                                👑 Testar Big Ben (E2)
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                            <div className="p-1.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-slate-300 font-semibold">🎼 Intens. Quartos</span>
                                <strong className="text-sky-300 font-mono">{Math.round(bigBenQuarterIntensity * 100)}%</strong>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="300"
                                step="5"
                                value={Math.round(bigBenQuarterIntensity * 100)}
                                onChange={(e) => onChangeBigBenQuarterIntensity?.(Number(e.target.value) / 100)}
                                className="w-full accent-sky-400 h-1 cursor-pointer"
                              />
                            </div>
                            <div className="p-1.5 rounded-lg bg-amber-950/40 border border-amber-500/45 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-amber-200 font-bold">👑 Intens. Big Ben</span>
                                <strong className="text-amber-300 font-mono">{Math.round(bigBenGreatBellIntensity * 100)}%</strong>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="400"
                                step="5"
                                value={Math.round(bigBenGreatBellIntensity * 100)}
                                onChange={(e) => onChangeBigBenGreatBellIntensity?.(Number(e.target.value) / 100)}
                                className="w-full accent-amber-400 h-1 cursor-pointer"
                              />
                            </div>
                            <div className="p-1.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-slate-300 font-semibold">📡 Alcance Quartos</span>
                                <strong className="text-sky-300 font-mono">
                                  {bigBenQuarterPropagationDistance >= 1000
                                    ? `${(bigBenQuarterPropagationDistance / 1000).toFixed(1)} km`
                                    : `${bigBenQuarterPropagationDistance} m`}
                                </strong>
                              </div>
                              <input
                                type="range"
                                min="200"
                                max="25000"
                                step="100"
                                value={bigBenQuarterPropagationDistance}
                                onChange={(e) => onChangeBigBenQuarterPropagationDistance?.(Number(e.target.value))}
                                className="w-full accent-sky-400 h-1 cursor-pointer"
                              />
                            </div>
                            <div className="p-1.5 rounded-lg bg-amber-950/40 border border-amber-500/45 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-amber-200 font-bold">👑 Alcance Big Ben</span>
                                <strong className="text-amber-300 font-mono">
                                  {bigBenGreatBellPropagationDistance >= 1000
                                    ? `${(bigBenGreatBellPropagationDistance / 1000).toFixed(1)} km`
                                    : `${bigBenGreatBellPropagationDistance} m`}
                                </strong>
                              </div>
                              <input
                                type="range"
                                min="500"
                                max="25000"
                                step="100"
                                value={bigBenGreatBellPropagationDistance}
                                onChange={(e) => onChangeBigBenGreatBellPropagationDistance?.(Number(e.target.value))}
                                className="w-full accent-amber-400 h-1 cursor-pointer"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1 border-t border-slate-800/80">
                            <div className="space-y-0.5">
                              <div className="flex justify-between">
                                <span className="text-violet-300 font-semibold">🌊 Reverb</span>
                                <strong className="font-mono text-white">{Math.round(bigBenReverbAmount * 100)}%</strong>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="100"
                                step="1"
                                value={Math.round(bigBenReverbAmount * 100)}
                                onChange={(e) => onChangeBigBenReverbAmount?.(Number(e.target.value) / 100)}
                                className="w-full accent-violet-400 h-1 cursor-pointer"
                              />
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex justify-between">
                                <span className="text-violet-300 font-semibold">⏳ Cauda</span>
                                <strong className="font-mono text-white">{bigBenReverbDecaySec.toFixed(1)}s</strong>
                              </div>
                              <input
                                type="range"
                                min="0.8"
                                max="8.5"
                                step="0.1"
                                value={bigBenReverbDecaySec}
                                onChange={(e) => onChangeBigBenReverbDecaySec?.(Number(e.target.value))}
                                className="w-full accent-violet-400 h-1 cursor-pointer"
                              />
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex justify-between">
                                <span className="text-cyan-300 font-semibold">🔁 Eco</span>
                                <strong className="font-mono text-white">{Math.round(bigBenEchoAmount * 100)}%</strong>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="100"
                                step="1"
                                value={Math.round(bigBenEchoAmount * 100)}
                                onChange={(e) => onChangeBigBenEchoAmount?.(Number(e.target.value) / 100)}
                                className="w-full accent-cyan-400 h-1 cursor-pointer"
                              />
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex justify-between">
                                <span className="text-cyan-300 font-semibold">⏱️ Delay Eco</span>
                                <strong className="font-mono text-white">{Math.round(bigBenEchoDelayMs)}ms</strong>
                              </div>
                              <input
                                type="range"
                                min="60"
                                max="1200"
                                step="10"
                                value={bigBenEchoDelayMs}
                                onChange={(e) => onChangeBigBenEchoDelayMs?.(Number(e.target.value))}
                                className="w-full accent-cyan-400 h-1 cursor-pointer"
                              />
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex justify-between">
                                <span className="text-cyan-300 font-semibold">♻️ Feedback</span>
                                <strong className="font-mono text-white">{Math.round(bigBenEchoFeedback * 100)}%</strong>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="74"
                                step="1"
                                value={Math.round(bigBenEchoFeedback * 100)}
                                onChange={(e) => onChangeBigBenEchoFeedback?.(Number(e.target.value) / 100)}
                                className="w-full accent-cyan-400 h-1 cursor-pointer"
                              />
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex justify-between">
                                <span className="text-amber-300 font-bold">👑 Eco Big Ben</span>
                                <strong className="font-mono text-amber-200">{bigBenGreatBellReverbBoost.toFixed(2)}×</strong>
                              </div>
                              <input
                                type="range"
                                min="50"
                                max="280"
                                step="5"
                                value={Math.round(bigBenGreatBellReverbBoost * 100)}
                                onChange={(e) => onChangeBigBenGreatBellReverbBoost?.(Number(e.target.value) / 100)}
                                className="w-full accent-amber-400 h-1 cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 100-inch London Eye Live Broadcast Screen */}
                      <button
                        type="button"
                        onClick={() => {
                          if (onFocusBigBenTv) {
                            onFocusBigBenTv();
                          } else {
                            onChangeBigBenInteriorView?.('clock_room');
                          }
                        }}
                        className="px-2 py-0.5 rounded bg-sky-950/90 hover:bg-sky-900 border border-sky-400/50 text-sky-200 text-[10px] font-semibold cursor-pointer"
                        title="Focar na Tela 100″ London Eye (centro até 31/10/2021; lado direito da parede oeste após a troca)"
                      >
                        📺 Tela 100″ London Eye
                      </button>

                      {/* Telão Dos 4 Relógios (4 m × 2,25 m 16:9 Quad-Camera Screen) */}
                      <button
                        type="button"
                        onClick={() => {
                          if (onFocusBigBenQuadTv) {
                            onFocusBigBenQuadTv();
                          } else {
                            onChangeBigBenInteriorView?.('clock_room');
                          }
                        }}
                        className="px-2 py-0.5 rounded bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-400/55 text-emerald-200 text-[10px] font-bold cursor-pointer"
                        title="Focar no Telão Dos 4 Relógios (4 m × 2,25 m 16:9): Face Norte (Mar 15m), Face Sul (Prédio 15m), Face Leste (Ponte 15m) e Face Oeste (Rua Calçadas L-O 15m)"
                      >
                        🖥️ Telão Dos 4 Relógios
                      </button>

                      {/* NYE London Eye & Big Ben Show Jump */}
                      <button
                        type="button"
                        onClick={() => onJumpLondonEyeNewYear?.()}
                        className="px-2.5 py-0.5 rounded bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 hover:opacity-90 text-white text-[10px] font-extrabold cursor-pointer shadow-lg"
                        title="Ir para 31/12 23:59:20 — Show de Virada completo da London Eye com fogos, minas, show de luzes e 12 badaladas sincronizadas"
                      >
                        🎆 Virada London Eye (Show)
                      </button>

                      {/* 2017–2022 Historical Big Ben Renovation Configuration & Telão Dos 4 Relógios Timeline */}
                      {(() => {
                        const interiorProtocol = evaluateCivilClockTransitionProtocol(
                          solarParams.referenceDate,
                          solarResults.historicalTimezoneInfo?.timeZoneId ?? solarParams.timeZoneId,
                          solarResults.timezoneSystemMode,
                          solarParams.autoHistoricalTimezone ?? true,
                          solarParams.customOwnTimezone,
                          { lat: solarParams.latitude, lon: solarParams.longitude }
                        );
                        const tz = solarResults.historicalTimezoneInfo?.timeZoneId ?? solarParams.timeZoneId ?? 'Europe/London';
                        const approxOff = solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;
                        const jumpCivilMs = (civilMs: number, speed?: number) => {
                          const approxUtc = new Date(civilMs - approxOff * 3600000);
                          const exactOff = tz && !tz.startsWith('Etc/') && tz !== 'Custom'
                            ? getHistoricalTimezoneOffset(tz, approxUtc).offsetHours
                            : approxOff;
                          const targetUtc = new Date(civilMs - exactOff * 3600000);
                          onUpdateParams({
                            referenceDate: targetUtc,
                            ...(speed !== undefined ? { gameTimeSpeed: speed } : {}),
                          });
                          if (speed !== undefined && !isPlaying) onTogglePlay();
                        };
                        const telao4Milestones = [
                          { label: '26/12/2010 03h (Rodas)', civilMs: Date.UTC(2010, 11, 26, 3, 0, 0), speed: 1 },
                          { label: '29/12/2010 02h (HD Móvel)', civilMs: Date.UTC(2010, 11, 29, 2, 0, 0), speed: 1 },
                          { label: '13/02/2012 12h (HD→Full HD)', civilMs: Date.UTC(2012, 1, 13, 12, 0, 0), speed: 1 },
                          { label: '10/01/2014 12h (4K Super AMOLED)', civilMs: Date.UTC(2014, 0, 10, 12, 0, 0), speed: 1 },
                          { label: '21/08/2017 17h (Guardado)', civilMs: Date.UTC(2017, 7, 21, 17, 0, 0), speed: 1 },
                          { label: '31/10/2021 12h (Troca Parede)', civilMs: Date.UTC(2021, 9, 31, 12, 0, 0), speed: 1 },
                          { label: '31/10/2021 18h (8K Centro)', civilMs: Date.UTC(2021, 9, 31, 18, 0, 0), speed: 1 },
                        ];
                        return (
                          <>
                            <div className="w-full flex flex-wrap items-center gap-1 pt-0.5 border-t border-slate-800/80">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-950/75 border border-emerald-500/40 text-emerald-200 text-[9.5px] font-semibold">
                                🖥️ {bigBenTelemetry?.telao4StatusLabel ?? 'Telão Dos 4 Relógios (4m×2,25m)'}
                                {bigBenTelemetry?.telao4PanelTechLabel ? ` • ${bigBenTelemetry.telao4PanelTechLabel}` : ''}
                              </span>
                              {telao4Milestones.map((m) => (
                                <button
                                  key={m.label}
                                  type="button"
                                  onClick={() => {
                                    jumpCivilMs(m.civilMs, m.speed);
                                    onFocusBigBenQuadTv?.();
                                  }}
                                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-emerald-950 border border-emerald-500/35 text-emerald-100 text-[9.5px] font-semibold cursor-pointer transition-colors"
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>
                            <ReformaSlider
                              variant="compact"
                              localCivilTimeDate={solarResults.localCivilTimeDate}
                              protocol={interiorProtocol}
                              onSelectCivilMs={jumpCivilMs}
                            />
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
                )}
              </div>

              {/* Bottom Controls inside Interno Big Ben: D-Pad when Walking + Mode Feedback Banner */}
              <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex items-end justify-between gap-2">
                {bigBenWalkMode ? (
                  <div
                    className="pointer-events-auto select-none flex items-end gap-2"
                    style={{ touchAction: 'none' }}
                  >
                    <div className="grid grid-cols-3 gap-1.5 p-2 rounded-2xl bg-slate-950/85 border border-slate-700/80 shadow-xl">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          if (personMoveRef?.current) personMoveRef.current.sprint = true;
                        }}
                        onPointerUp={() => {
                          if (personMoveRef?.current) personMoveRef.current.sprint = false;
                        }}
                        onPointerCancel={() => {
                          if (personMoveRef?.current) personMoveRef.current.sprint = false;
                        }}
                        className="w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border border-slate-700 text-[10px] font-mono font-bold text-amber-300 flex items-center justify-center cursor-pointer"
                        title="Correr (Shift)"
                      >
                        ⚡
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          if (personMoveRef?.current) personMoveRef.current.forward = true;
                        }}
                        onPointerUp={() => {
                          if (personMoveRef?.current) personMoveRef.current.forward = false;
                        }}
                        onPointerCancel={() => {
                          if (personMoveRef?.current) personMoveRef.current.forward = false;
                        }}
                        className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border border-slate-600 text-xs font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Andar para Frente (W)"
                      >
                        W
                      </button>
                      <div className="w-9 h-9" />
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          if (personMoveRef?.current) personMoveRef.current.left = true;
                        }}
                        onPointerUp={() => {
                          if (personMoveRef?.current) personMoveRef.current.left = false;
                        }}
                        onPointerCancel={() => {
                          if (personMoveRef?.current) personMoveRef.current.left = false;
                        }}
                        className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border border-slate-600 text-xs font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Esquerda (A)"
                      >
                        A
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          if (personMoveRef?.current) personMoveRef.current.backward = true;
                        }}
                        onPointerUp={() => {
                          if (personMoveRef?.current) personMoveRef.current.backward = false;
                        }}
                        onPointerCancel={() => {
                          if (personMoveRef?.current) personMoveRef.current.backward = false;
                        }}
                        className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border border-slate-600 text-xs font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Andar para Trás (S)"
                      >
                        S
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          if (personMoveRef?.current) personMoveRef.current.right = true;
                        }}
                        onPointerUp={() => {
                          if (personMoveRef?.current) personMoveRef.current.right = false;
                        }}
                        onPointerCancel={() => {
                          if (personMoveRef?.current) personMoveRef.current.right = false;
                        }}
                        className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border border-slate-600 text-xs font-mono font-bold text-white flex items-center justify-center cursor-pointer"
                        title="Direita (D)"
                      >
                        D
                      </button>
                    </div>
                  </div>
                ) : (
                  <div />
                )}

                <div className="pointer-events-none flex flex-col items-end gap-1.5 font-mono text-[11px]">
                  {bigBenTouchFeedback && (
                    <div className="px-3 py-1.5 rounded-xl bg-amber-500/95 text-slate-950 font-bold shadow-xl border border-amber-200">
                      {bigBenTouchFeedback}
                    </div>
                  )}
                  {!isBigBenPanelCollapsed && (
                    <div className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-700/80 text-slate-200 shadow-lg">
                      {bigBenInteractionMode === 'tocavel' ? (
                        <span className="text-amber-300 font-semibold">
                          ✋ Tocável: arraste ponteiros/engrenagens ou clique nos sinos e trens p/ alterar a hora ·{' '}
                          {bigBenWalkMode ? 'WASD anda e sobe/desce a escada a leste' : 'Arraste fora p/ girar câmera'}
                        </span>
                      ) : (
                        <span className="text-indigo-200 font-semibold">
                          🔒 Intocável: observação protegida (nada pode ser alterado) ·{' '}
                          {bigBenWalkMode ? 'WASD para andar e usar a escada a leste · Arraste p/ olhar' : 'Arraste p/ girar câmera'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

        {/* TAB: FORMULAS INSPECTOR */}
        {activeTab === 'formulas' && (
          <div className="pointer-events-auto absolute inset-0 z-20 bg-slate-950/95 p-6 overflow-y-auto text-slate-200 space-y-6">
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-amber-400" />
                    Detalhamento Matemático dos 6 Passos de Alta Precisão
                  </h2>
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
                    <span>Fórmulas astronômicas de iluminação solar e orientação 3D avaliadas em tempo real.</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono text-[11px]">
                      Inclinação Axial da Terra na EoT: ε = {solarParams.axialTilt.toFixed(2)}° (Fator y = {Math.pow(Math.tan((solarParams.axialTilt * Math.PI / 180) / 2), 2).toFixed(5)})
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('sim')}
                  className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  Voltar à Simulação
                </button>
              </div>

              {/* MODO VISUAL DO MUNDO 3D: VIDA REAL vs PARA A CIDADE (LOCAL) vs GTA VICE CITY */}
              <div className="p-4 rounded-xl bg-slate-900/95 border border-amber-500/40 shadow-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      <Sun className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        Visual do Mundo 3D (Iluminação, Céu & Estética)
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] border ${
                            visualStyle === 'gta_vice_city'
                              ? 'bg-pink-500/20 text-pink-200 border-pink-400/50'
                              : visualStyle === 'local_city'
                                ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          }`}
                        >
                          {visualStyle === 'gta_vice_city'
                            ? 'ATIVO: GTA Vice City (1986 Miami)'
                            : visualStyle === 'local_city'
                              ? `ATIVO: MODO LOCAL — Simulação Exata (${localCityProfile.cityName})`
                              : 'ATIVO: Vida Real (100% Realista)'}
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Alterne o visual da simulação 3D em todos os mapas entre física solar 100% realista, atmosfera local da cidade atual ou estética diurna GTA Vice City (Miami 1986).
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('sim')}
                    className="px-3 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg border border-amber-400 transition-colors cursor-pointer"
                  >
                    Ver no 3D
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Opção 1: Vida Real (100% Realista) */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onChangeVisualStyle?.('real_life')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onChangeVisualStyle?.('real_life');
                      }
                    }}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 flex flex-col justify-between ${
                      visualStyle === 'real_life'
                        ? 'bg-slate-950 border-amber-400 shadow-md ring-1 ring-amber-400/35'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-amber-300 font-mono">
                          Vida Real (100% Realista)
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border shrink-0 ${
                            visualStyle === 'real_life'
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-900 text-slate-400 border-slate-700'
                          }`}
                        >
                          {visualStyle === 'real_life' ? 'SELECIONADO' : 'ATIVAR'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Simulação física astronômica 100% fiel à vida real em todos os mapas: dispersão Rayleigh/Mie real do céu, temperatura de cor natural do Sol por altitude, sombras fiéis sem filtro estilizado e exposição realista.
                      </p>
                    </div>
                  </div>

                  {/* Opção 2: MODO LOCAL - Simulação Atmosférica e Astronômica Exata */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onChangeVisualStyle?.('local_city')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onChangeVisualStyle?.('local_city');
                      }
                    }}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2.5 flex flex-col justify-between ${
                      visualStyle === 'local_city'
                        ? 'bg-slate-950 border-sky-400 shadow-md ring-1 ring-sky-400/35'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs sm:text-sm font-bold text-sky-300 font-mono leading-tight">
                            [MODO LOCAL - SIMULAÇÃO ATMOSFÉRICA E ASTRONÔMICA EXATA]
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono mt-1">
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-200 border border-sky-500/30 font-bold">
                              {localCityProfile.cityName} ({localCityProfile.countryLabel})
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              {localCityProfile.climateZoneLabel}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsLocalSimFullscreen(true);
                            }}
                            className="px-2 py-0.5 rounded text-[10px] font-bold font-mono border bg-slate-900 text-sky-200 border-slate-700 hover:border-sky-400/60 flex items-center gap-1 cursor-pointer transition-colors"
                            title="Abrir Simulação Atmosférica e Astronômica Exata em Tela Cheia"
                          >
                            <Maximize2 className="w-3 h-3" />
                            Expandir
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyLocalCityPrompt();
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border flex items-center gap-1 cursor-pointer transition-colors ${
                              localCityPromptCopied
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-sky-400/60'
                            }`}
                            title="Copiar relatório completo da Simulação Atmosférica e Astronômica Exata"
                          >
                            {localCityPromptCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {localCityPromptCopied ? 'Copiado!' : 'Copiar'}
                          </button>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border ${
                              visualStyle === 'local_city'
                                ? 'bg-sky-500 text-slate-950 border-sky-400'
                                : 'bg-slate-900 text-slate-400 border-slate-700'
                            }`}
                          >
                            {visualStyle === 'local_city' ? 'SELECIONADO' : 'ATIVAR'}
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-900/95 p-2.5 rounded-lg border border-slate-800 space-y-2 max-h-64 overflow-y-auto text-[10px] font-mono leading-relaxed">
                        {/* 1. COORDENADAS E TEMPO */}
                        <div className="space-y-0.5 border-b border-slate-800 pb-1.5">
                          <div className="text-[10px] font-bold text-sky-300 uppercase">
                            1. Coordenadas e Tempo
                          </div>
                          <div className="text-slate-200">
                            Lat: <strong className="text-amber-300">{localExactSimulation.latitudeStr}</strong> · Lon:{' '}
                            <strong className="text-amber-300">{localExactSimulation.longitudeStr}</strong>
                          </div>
                          <div className="text-slate-200">
                            Data: <strong className="text-white">{localExactSimulation.dateStr}</strong> · Hora:{' '}
                            <strong className="text-emerald-300">{localExactSimulation.timeStr}</strong>{' '}
                            <span className="text-slate-400">({localExactSimulation.timezoneLabel})</span>
                          </div>
                        </div>

                        {/* 2. CÁLCULO ASTRONÔMICO */}
                        <div className="space-y-0.5 border-b border-slate-800 pb-1.5">
                          <div className="text-[10px] font-bold text-amber-300 uppercase">
                            2. Cálculo Astronômico (Obrigatório)
                          </div>
                          <div className="text-slate-200">
                            Declinação: <strong className="text-emerald-300">{localExactSimulation.declinationStr}</strong> · Inclinação:{' '}
                            <strong className="text-amber-200">{localExactSimulation.axialTiltStr}</strong>
                          </div>
                          <div className="text-slate-200">
                            Sol — Elevação: <strong className="text-sky-300">{localExactSimulation.solarAltitudeStr}</strong> · Azimute:{' '}
                            <strong className="text-sky-300">{localExactSimulation.solarAzimuthStr}</strong>
                          </div>
                          <div className="text-slate-300">
                            <span className="text-purple-300 font-bold">Lua:</span> {localExactSimulation.moonSummary}
                          </div>
                          <div className="text-slate-300">
                            <span className="text-indigo-300 font-bold">Constelações/Via Láctea:</span>{' '}
                            {localExactSimulation.constellationsAndMilkyWay}
                          </div>
                        </div>

                        {/* 3. CONDIÇÕES CLIMÁTICAS E ATMOSFÉRICAS */}
                        <div className="space-y-0.5 border-b border-slate-800 pb-1.5">
                          <div className="text-[10px] font-bold text-cyan-300 uppercase">
                            3. Condições Climáticas e Atmosféricas
                          </div>
                          <div className="text-slate-200">
                            Clima: <strong className="text-white">{localExactSimulation.weatherConditionStr}</strong>
                          </div>
                          <div className="text-slate-300">{localExactSimulation.humidityAndTempStr}</div>
                          <div className="text-slate-300">
                            <span className="text-cyan-200 font-bold">Aerossóis:</span> {localExactSimulation.airQualityAerosolsStr}
                          </div>
                          <div className="text-slate-300">
                            <span className="text-cyan-200 font-bold">Nuvens:</span> {localExactSimulation.cloudCoverageStr}
                          </div>
                        </div>

                        {/* 4. RESULTADO ESPERADO (SAÍDA) */}
                        <div className="space-y-0.5">
                          <div className="text-[10px] font-bold text-emerald-300 uppercase">
                            4. Resultado Fotográfico & Iluminação Ambiente
                          </div>
                          <div className="text-slate-200">
                            <span className="text-amber-300 font-bold">Luz & Kelvin:</span> {localExactSimulation.lightKelvinAndRatioDesc}
                          </div>
                          <div className="text-slate-300">
                            <span className="text-sky-300 font-bold">Gradiente do Céu:</span> {localExactSimulation.skyGradientDesc}
                          </div>
                          <div className="text-slate-300">
                            <span className="text-emerald-300 font-bold">Sombras:</span> {localExactSimulation.shadowBehaviorDesc}
                          </div>
                          <div className="text-slate-300">
                            <span className="text-pink-300 font-bold">Nuvens/Atmosfera:</span> {localExactSimulation.cloudFilteringDesc}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDetectLocalGpsForCity();
                          }}
                          disabled={gpsLoading}
                          className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-500/40 text-[10px] font-bold font-mono flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                          title="Detectar sua localização local atual via GPS do dispositivo"
                        >
                          {gpsLoading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Navigation className="w-3 h-3" />
                          )}
                          Usar Meu GPS
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onChangeVisualStyle?.('local_city');
                            onChangeSceneTheme('city_real');
                            onChangeViewMode('landscape');
                            onLoadRealCity?.(
                              solarParams.latitude,
                              solarParams.longitude,
                              localCityProfile.cityName,
                              localCityProfile.countryLabel,
                              false
                            );
                            setActiveTab('sim');
                          }}
                          className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/50 text-[10px] font-bold font-mono flex items-center gap-1 cursor-pointer transition-colors"
                          title="Abrir o cenário Cidade Real 3D carregado para esta localização local"
                        >
                          <Building2 className="w-3 h-3" />
                          Abrir Cidade Real 3D
                        </button>
                      </div>
                      {gpsStatusMsg && (
                        <span className="text-[10px] font-mono text-amber-300">{gpsStatusMsg}</span>
                      )}
                    </div>
                  </div>

                  {/* Opção 3: GTA Vice City */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onChangeVisualStyle?.('gta_vice_city')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onChangeVisualStyle?.('gta_vice_city');
                      }
                    }}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 flex flex-col justify-between ${
                      visualStyle === 'gta_vice_city'
                        ? 'bg-slate-950 border-cyan-400 shadow-md ring-1 ring-pink-400/40'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-cyan-300 font-mono">
                          GTA Vice City (1986 Miami)
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyVicePrompt();
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border flex items-center gap-1 cursor-pointer transition-colors ${
                              vicePromptCopied
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-cyan-400/60'
                            }`}
                            title="Copiar prompt do estilo GTA Vice City"
                          >
                            {vicePromptCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {vicePromptCopied ? 'Copiado!' : 'Copiar'}
                          </button>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border ${
                              visualStyle === 'gta_vice_city'
                                ? 'bg-gradient-to-r from-cyan-400 to-pink-400 text-slate-950 border-cyan-300'
                                : 'bg-slate-900 text-slate-400 border-slate-700'
                            }`}
                          >
                            {visualStyle === 'gta_vice_city' ? 'SELECIONADO' : 'ATIVAR'}
                          </span>
                        </div>
                      </div>
                      <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800 font-mono text-[10.5px] leading-relaxed text-pink-200/95">
                        {GTA_VICE_CITY_PROMPT}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CONFIGURAÇÃO DE QUALIDADE DE CÂMERA (6 ERAS + 2030s) */}
              <div className="p-4 rounded-xl bg-slate-900/95 border border-amber-500/40 shadow-lg space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                      Qualidade de Câmera e Eras (6 Qualidades + Especial Anos 2030)
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        {cameraQualityEra.toUpperCase()}
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Válido para câmera normal e câmera ao chão a 30 metros. Escolha entre Padrão, Anos 1980, Anos 1990, Anos 2000, Anos 2010, Anos 2020 e o especial Anos 2030.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {[
                    { id: 'standard', label: 'Padrão (HD)', desc: 'Equilíbrio limpo' },
                    { id: '1980s', label: 'Anos 1980', desc: 'VHS retro & sépia' },
                    { id: '1990s', label: 'Anos 1990', desc: 'Broadcast analógico' },
                    { id: '2000s', label: 'Anos 2000', desc: 'CCD digital' },
                    { id: '2010s', label: 'Anos 2010', desc: 'Widescreen limpo' },
                    { id: '2020s', label: 'Anos 2020', desc: 'HDR moderno' },
                    { id: '2030s', label: 'Anos 2030 ⭐', desc: 'Cyberpunk holográfico' },
                  ].map((era) => (
                    <button
                      key={era.id}
                      onClick={() => onChangeCameraQualityEra(era.id as CameraQualityEra)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        cameraQualityEra === era.id
                          ? 'bg-amber-500 text-slate-950 font-bold border-amber-400 shadow-md ring-1 ring-amber-400/50'
                          : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-bold font-mono">{era.label}</span>
                      <span className={`text-[10px] ${cameraQualityEra === era.id ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                        {era.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* SEGUNDOS BISSEXTOS & NOVA REGRA OFICIAL (HORA BISSEXTA) */}
              <div className="p-4 rounded-xl bg-slate-900/95 border border-amber-500/40 shadow-lg space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                      Segundos Bissextos & Nova Regra Oficial (Hora Bissexta)
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        TAI - UTC = 37s
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Contexto histórico (1972–2016: 27 segundos bissextos positivos) e a nova regra da CGPM (Versalhes, 15/10/2026 / vigência em 20/05/2027): abolição dos segundos bissextos e transição para "hora bissexta".
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <div className="text-amber-300 font-bold">Histórico Real (1972–2016) · Sem Regra Automática</div>
                    <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                      Entre 1972 e 2016 ocorreram apenas 27 segundos bissextos positivos (TAI − UTC = 37s). Não há regra automática de segundo bissexto positivo ou negativo: ele só se aplica nas datas em que realmente existir um evento oficial confirmado (se não houver, não aplica).
                    </p>
                  </div>

                  <div className="bg-slate-950 p-3.5 rounded-xl border border-amber-500/30 space-y-2">
                    <div className="text-amber-300 font-bold">Nova Regra Prevista (Hora Bissexta · Vigência 20/05/2027)</div>
                    <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                      Aprovada na 28ª CGPM em Versalhes (15/10/2026) com vigência em <strong>20 de maio de 2027</strong>: abolição definitiva dos segundos bissextos e tolerância UT1−UTC ampliada para <strong>3.600 segundos (1 hora)</strong>. O ajuste futuro por <strong>Hora Bissexta</strong> só se aplica quando houver realmente uma Hora Bissexta declarada.
                    </p>
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                    Lista Completa dos 27 Segundos Bissextos Históricos (23:59:60 UTC):
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5 text-[11px] font-mono max-h-40 overflow-y-auto pr-1">
                    {[
                      '1. 30/06/1972', '2. 31/12/1972', '3. 31/12/1973', '4. 31/12/1974', '5. 31/12/1975',
                      '6. 31/12/1976', '7. 31/12/1977', '8. 31/12/1978', '9. 31/12/1979', '10. 30/06/1981',
                      '11. 30/06/1982', '12. 30/06/1983', '13. 30/06/1985', '14. 31/12/1987', '15. 31/12/1989',
                      '16. 31/12/1990', '17. 30/06/1992', '18. 30/06/1993', '19. 30/06/1994', '20. 31/12/1995',
                      '21. 30/06/1997', '22. 31/12/1998', '23. 31/12/2005', '24. 31/12/2008', '25. 30/06/2012',
                      '26. 30/06/2015', '27. 31/12/2016'
                    ].map((item, idx) => (
                      <div key={idx} className="bg-slate-900/90 px-2 py-1 rounded border border-slate-800 text-slate-200">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* TABELA "HORÁRIO DE CADA FASE" EM VERTICAL (ACIMA DE HORA DE CADA FENÔMENO) */}
              {dayPhenomenaReport && (
                <div className="p-4 rounded-xl bg-slate-900/95 border border-amber-500/40 shadow-lg space-y-4 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        Horário de Cada Fase (Dia Civil {dayPhenomenaReport.civilDateLabel})
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Tabela Vertical Consolidada
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Relação vertical oficial de cada fase e fenômeno com respectivo Horário Civil Local e Hora Solar Local (LAT).
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 bg-slate-950 text-[11px]">
                          <th className="py-2.5 px-3 font-bold">Fenômeno / Fase</th>
                          <th className="py-2.5 px-3 font-bold">Horário Civil Local (XX:XX:XX)</th>
                          <th className="py-2.5 px-3 font-bold">Hora Solar Local (XX:XX:XX)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 bg-slate-950/60">
                        {dayPhenomenaReport.phenomena.map((ev) => (
                          <tr key={`vert-phase-${ev.id}`} className="hover:bg-slate-900/80 transition-colors">
                            <td className="py-2.5 px-3 font-sans font-semibold text-slate-200">
                              {ev.name}
                            </td>
                            <td className="py-2.5 px-3 text-sky-300 font-bold">
                              {ev.civilLocalFormatted}
                            </td>
                            <td className="py-2.5 px-3 text-emerald-300 font-bold">
                              {ev.solarLocalFormatted}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* HORÁRIO DE CADA FASE ESCOLHIDO (DATA XX/XX/XXXX + TELA CHEIA OPCIONAL + TELEMETRIA ASTRONÔMICA & GEOGRÁFICA) */}
              <div className="p-4 rounded-xl bg-slate-900/95 border border-sky-500/40 shadow-lg space-y-4 mb-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        Horário de Cada Fase Escolhido
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/40">
                          {chosenDayPhaseReport ? `Dia ${chosenDayPhaseReport.chosenDateFormatted}` : 'Escolha XX/XX/XXXX'}
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Informe qualquer dia (XX/XX/XXXX) considerando variações sazonais, mudanças de horário, inclinação da Terra, declinação do momento, EoT média e coordenadas.
                      </p>
                    </div>
                  </div>

                  {/* Controles lá em cima: Data XX/XX/XXXX + Botão Tela Cheia (Opcional) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1">
                      <span className="text-[10px] text-slate-400 font-mono">Data:</span>
                      <input
                        type="text"
                        value={chosenPhaseDateInput}
                        onChange={(e) => setChosenPhaseDateInput(e.target.value)}
                        placeholder="DD/MM/AAAA"
                        maxLength={10}
                        className="w-24 bg-transparent text-xs font-mono font-bold text-amber-300 text-center focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-mono">
                      <button
                        type="button"
                        onClick={() => shiftChosenPhaseDateDays(-1)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                        title="Dia anterior"
                      >
                        -1D
                      </button>
                      <button
                        type="button"
                        onClick={() => setChosenPhaseDateInput(currentCivilDateDDMMYYYY)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 cursor-pointer font-bold"
                        title="Usar data atual da simulação"
                      >
                        Dia Atual
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftChosenPhaseDateDays(1)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                        title="Próximo dia"
                      >
                        +1D
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsChosenPhaseFullscreen(true)}
                      className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                      title="Abrir Horário de Cada Fase Escolhido em Tela Cheia"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Tela Cheia</span>
                    </button>
                  </div>
                </div>

                {!parsedChosenPhaseDate ? (
                  <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 font-mono">
                    Formato de data inválido. Digite no padrão <strong>DD/MM/AAAA</strong> (ex: {currentCivilDateDDMMYYYY}).
                  </div>
                ) : chosenDayPhaseReport && (
                  <>
                    {/* Dados Astronômicos, Fuso/Sazonal e Localização */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                        <div className="text-[10px] text-slate-400 font-sans">Inclinação da Terra (ε)</div>
                        <div className="text-sm font-bold text-amber-300 mt-0.5">
                          {chosenDayPhaseReport.axialTiltDeg.toFixed(2).replace('.', ',')}°
                        </div>
                        <div className="text-[10px] text-slate-500">Obliquidade axial ativa</div>
                      </div>

                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                        <div className="text-[10px] text-slate-400 font-sans">
                          Declinação do Momento (δ)
                        </div>
                        <div className="text-sm font-bold text-emerald-300 mt-0.5">
                          {formatSignedDegXX_XXX(
                            chosenMomentLive?.declinationDeg ?? chosenDayPhaseReport.momentDeclinationDeg
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Às {chosenMomentLive?.timeFormatted ?? chosenDayPhaseReport.momentTimeFormatted} local
                        </div>
                      </div>

                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                        <div className="text-[10px] text-slate-400 font-sans">
                          Equação do Tempo (Média do Dia)
                        </div>
                        <div className="text-sm font-bold text-sky-300 mt-0.5">
                          {chosenDayPhaseReport.meanEotFormatted}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Média diária ({chosenDayPhaseReport.meanEotMinutes >= 0 ? '+' : ''}
                          {chosenDayPhaseReport.meanEotMinutes.toFixed(2).replace('.', ',')} min)
                        </div>
                      </div>

                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                        <div className="text-[10px] text-slate-400 font-sans">
                          Localização (+ Norte/Leste · - Sul/Oeste)
                        </div>
                        <div className="text-[11px] font-bold text-purple-300 mt-0.5 leading-snug">
                          <div>Lat: {formatSignedCoordXX_XXX(chosenDayPhaseReport.latitude, 'Norte', 'Sul')}</div>
                          <div>Lon: {formatSignedCoordXX_XXX(chosenDayPhaseReport.longitude, 'Leste', 'Oeste')}</div>
                        </div>
                      </div>
                    </div>

                    {/* Fuso Horário / Variação Sazonal / Mudança de Horário na Data */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono">
                      <div className="text-slate-300">
                        <span className="text-slate-400">Fuso na Data:</span>{' '}
                        <strong className="text-sky-300">{chosenDayPhaseReport.timezoneAbbrev}</strong>{' '}
                        <span className="text-amber-300">
                          ({formatSecondsShortUtc(Math.round(chosenDayPhaseReport.activeOffsetHours * 3600))})
                        </span>{' '}
                        · <span className="text-slate-400">{chosenDayPhaseReport.timezoneSystemDescription}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {chosenDayPhaseReport.isDstOrSeasonalActive && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-[10px]">
                            Variação Sazonal / DST Ativa
                          </span>
                        )}
                        {chosenDayPhaseReport.hasTimezoneTransitionOnDay && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-500/50 font-bold text-[10px]">
                            ⚡ Mudança de Horário neste Dia:{' '}
                            {formatSecondsShortUtc(Math.round(chosenDayPhaseReport.startOffsetHours * 3600))} →{' '}
                            {formatSecondsShortUtc(Math.round(chosenDayPhaseReport.endOffsetHours * 3600))}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Mesma Tabela Vertical */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-mono border-collapse">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400 bg-slate-950 text-[11px]">
                            <th className="py-2.5 px-3 font-bold">Fenômeno / Fase</th>
                            <th className="py-2.5 px-3 font-bold">Horário Civil Local (XX:XX:XX)</th>
                            <th className="py-2.5 px-3 font-bold">Hora Solar Local (XX:XX:XX)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 bg-slate-950/60">
                          {chosenDayPhaseReport.dayReport.phenomena.map((ev) => (
                            <tr key={`chosen-vert-phase-${ev.id}`} className="hover:bg-slate-900/80 transition-colors">
                              <td className="py-2.5 px-3 font-sans font-semibold text-slate-200">
                                {ev.name}
                              </td>
                              <td className="py-2.5 px-3 text-sky-300 font-bold">
                                {ev.civilLocalFormatted}
                              </td>
                              <td className="py-2.5 px-3 text-emerald-300 font-bold">
                                {ev.solarLocalFormatted}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                      <span>Duração do Dia: <strong className="text-emerald-300">{chosenDayPhaseReport.dayReport.daylightDurationFormatted}</strong></span>
                      <span>
                        Altitude Solar Mín: <strong className="text-sky-300">{chosenDayPhaseReport.dayReport.minAltitudeDeg.toFixed(2).replace('.', ',')}°</strong> · Máx:{' '}
                        <strong className="text-amber-300">{chosenDayPhaseReport.dayReport.maxAltitudeDeg.toFixed(2).replace('.', ',')}°</strong>
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* HORA DE CADA FENÔMENO (EXATO PARA O DIA CIVIL COM HORA CIVIL LOCAL + HORA SOLAR LOCAL) */}
              {dayPhenomenaReport && (
              <div className="p-4 rounded-xl bg-slate-900/95 border border-amber-500/40 shadow-lg space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        Hora de Cada Fenômeno (Dia Civil {dayPhenomenaReport.civilDateLabel})
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Altitude Atual: {solarResults.solarAltitudeDeg.toFixed(2)}°
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Calculado para o Dia Civil Local ({dayPhenomenaReport.civilDateLabel}) em ({solarParams.latitude.toFixed(2)}°, {solarParams.longitude.toFixed(2)}°). Exibe <strong>Hora Civil Local</strong> e <strong>Hora Solar Local (LAT Solar)</strong> onde Meio-Dia Solar = 12:00:00 e Meia-Noite Solar = 00:00:00. Quando não ocorre: <span className="text-amber-300">(Perpétuo)</span> se fica acima ou <span className="text-indigo-300">(Não Tem)</span> se fica abaixo.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-emerald-300">
                      Duração Dia: {dayPhenomenaReport.daylightDurationFormatted}
                    </span>
                    <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-sky-300">
                      Mín: {dayPhenomenaReport.minAltitudeDeg.toFixed(2)}° · Máx: {dayPhenomenaReport.maxAltitudeDeg.toFixed(2)}°
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
                  {dayPhenomenaReport.phenomena.map((ev) => {
                    const isOccurs = ev.status === 'occurs';
                    const isPerpetual = ev.status === 'perpetual';
                    const badgeColor =
                      ev.direction === 'apex'
                        ? 'border-amber-400/60 bg-amber-500/10 text-amber-300'
                        : ev.direction === 'nadir'
                          ? 'border-indigo-400/50 bg-indigo-500/10 text-indigo-300'
                          : ev.direction === 'rising'
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-orange-500/40 bg-orange-500/10 text-orange-300';

                    return (
                      <div
                        key={ev.id}
                        className="bg-slate-950 p-3 rounded-xl border border-slate-800 hover:border-amber-500/40 transition-colors space-y-2 flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-bold text-slate-100 font-sans leading-tight">
                              {ev.name}
                            </div>
                            <div className="text-[10px] text-slate-400 font-sans mt-0.5">{ev.description}</div>
                          </div>
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold shrink-0 ${badgeColor}`}>
                            {ev.thresholdLabel}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/80">
                          <div className="bg-slate-900/90 px-2 py-1.5 rounded-lg border border-slate-800/80">
                            <div className="text-[9px] uppercase text-slate-400 font-sans">Hora Civil Local</div>
                            <div
                              className={`text-xs font-bold ${
                                isOccurs
                                  ? 'text-sky-300'
                                  : isPerpetual
                                    ? 'text-amber-300'
                                    : 'text-indigo-300'
                              }`}
                            >
                              {ev.civilLocalFormatted}
                            </div>
                          </div>
                          <div className="bg-slate-900/90 px-2 py-1.5 rounded-lg border border-slate-800/80">
                            <div className="text-[9px] uppercase text-slate-400 font-sans">Hora Solar Local (LAT)</div>
                            <div
                              className={`text-xs font-bold ${
                                isOccurs
                                  ? 'text-emerald-300'
                                  : isPerpetual
                                    ? 'text-amber-300'
                                    : 'text-indigo-300'
                              }`}
                            >
                              {ev.solarLocalFormatted}
                            </div>
                          </div>
                        </div>

                        {isOccurs && ev.utcMs !== undefined && (
                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                            <span>Azimute: {ev.azimuthDeg?.toFixed(1)}°</span>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateParams({ referenceDate: new Date(ev.utcMs!) });
                                setActiveTab('sim');
                              }}
                              className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-slate-950 border border-amber-500/40 font-bold cursor-pointer transition-colors"
                            >
                              Ver no 3D →
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Golden Hour & Blue Hour Exact Dual-Clock Windows */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
                  {dayPhenomenaReport.specialHours.map((win) => (
                    <div
                      key={win.id}
                      className={`p-3 rounded-xl border space-y-1.5 ${
                        win.id.startsWith('golden')
                          ? 'bg-amber-950/20 border-amber-500/30'
                          : 'bg-indigo-950/25 border-indigo-500/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`font-bold text-[11px] font-sans ${
                            win.id.startsWith('golden') ? 'text-amber-300' : 'text-indigo-300'
                          }`}
                        >
                          {win.id.startsWith('golden') ? '🌅 ' : '🌌 '}
                          {win.name}
                        </span>
                        <span className="text-[9px] text-slate-400">{win.altitudeRange}</span>
                      </div>
                      <div className="text-[10px] text-slate-300">
                        Civil: <strong className="text-sky-300">{win.civilWindow}</strong>
                      </div>
                      <div className="text-[10px] text-slate-300">
                        LAT Solar: <strong className="text-emerald-300">{win.solarWindow}</strong>
                      </div>
                      {win.startUtcMs !== undefined && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateParams({ referenceDate: new Date(win.startUtcMs!) });
                            setActiveTab('sim');
                          }}
                          className="w-full mt-1 py-1 rounded bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-200 cursor-pointer"
                        >
                          Ir para Início
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              )}

              {/* EVENTOS EXTREMOS: SEM NOITE ASTRONÔMICA, DIA 24H, NOITE 24H E DIA 90 GRAUS */}
              {extremeSolarEventsReport && worldExtremeEventsReport && (
              <div className="p-4 rounded-xl bg-slate-900/95 border border-amber-500/40 shadow-lg space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        Eventos Extremos (Sol Contínuo, Sem Noite Astronômica &amp; Dia 90°)
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-amber-500/20 text-amber-200 border border-amber-500/40">
                          Lat {extremeSolarEventsReport.latitude.toFixed(2)}° · ε {extremeSolarEventsReport.axialTilt.toFixed(2)}° · Ref. {extremeSolarEventsReport.referenceDateLabel}
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Cálculo anual completo de <strong className="text-indigo-300">Sem Noite Astronômica (-18°)</strong>, <strong className="text-amber-300">Dia 24 Horas (+0,800°)</strong>, <strong className="text-sky-300">Noite 24 Horas (-0,800°)</strong> e <strong className="text-rose-300">Dia 90 Graus (&lt;0,50° do Zênite)</strong>. Clique em <strong>Começa</strong>, <strong>Auge</strong> ou <strong>Termina</strong> para deslocar a simulação 3D exatamente para aquele instante.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                  {extremeSolarEventsReport.events.map((evt) => {
                    const themeMap = {
                      no_astronomical_night: {
                        border: 'border-indigo-500/40',
                        bg: 'bg-indigo-950/20',
                        badge: 'bg-indigo-500/20 text-indigo-200 border-indigo-500/40',
                        title: 'text-indigo-200',
                        icon: '🌌',
                      },
                      day_24h: {
                        border: 'border-amber-500/40',
                        bg: 'bg-amber-950/20',
                        badge: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
                        title: 'text-amber-200',
                        icon: '☀️',
                      },
                      night_24h: {
                        border: 'border-sky-500/40',
                        bg: 'bg-sky-950/20',
                        badge: 'bg-sky-500/20 text-sky-200 border-sky-500/40',
                        title: 'text-sky-200',
                        icon: '🌑',
                      },
                      zenith_90_day: {
                        border: 'border-rose-500/40',
                        bg: 'bg-rose-950/20',
                        badge: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
                        title: 'text-rose-200',
                        icon: '🎯',
                      },
                    }[evt.id];

                    const statusClass =
                      evt.status === 'active'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : evt.status === 'perpetual'
                          ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                          : evt.status === 'upcoming'
                            ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                            : 'bg-slate-800/80 text-slate-400 border-slate-700';

                    const moments = [
                      { key: 'start', label: 'Começa', accent: 'text-emerald-300 border-emerald-500/35 hover:border-emerald-400 hover:bg-emerald-950/35', point: evt.start },
                      { key: 'peak', label: 'Auge', accent: 'text-amber-300 border-amber-500/40 hover:border-amber-400 hover:bg-amber-950/35', point: evt.peak },
                      { key: 'end', label: 'Termina', accent: 'text-rose-300 border-rose-500/35 hover:border-rose-400 hover:bg-rose-950/35', point: evt.end },
                    ];

                    return (
                      <div
                        key={evt.id}
                        className={`p-3.5 rounded-xl border ${themeMap.border} ${themeMap.bg} flex flex-col justify-between gap-3`}
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className={`text-sm font-bold flex items-center gap-1.5 ${themeMap.title}`}>
                                <span>{themeMap.icon}</span>
                                <span>{evt.name}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span className={`px-2 py-0.5 rounded font-mono text-[10px] border ${themeMap.badge}`}>
                                  {evt.thresholdBadge}
                                </span>
                                <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${statusClass}`}>
                                  {evt.statusLabel}
                                </span>
                              </div>
                            </div>
                            <div className="text-right font-mono">
                              <div className="text-[10px] text-slate-400">Duração</div>
                              <div className="text-xs font-bold text-slate-100">{evt.durationFormatted}</div>
                            </div>
                          </div>

                          <p className="text-[11px] text-slate-300 leading-relaxed">{evt.description}</p>
                          {evt.extraNote && (
                            <div className="text-[10px] font-mono text-slate-300 bg-slate-950/75 border border-slate-800 rounded-lg px-2.5 py-1.5">
                              {evt.extraNote}
                            </div>
                          )}
                        </div>

                        {evt.status === 'never' ? (
                          <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 text-center">
                            Este evento extremo não ocorre para Lat {extremeSolarEventsReport.latitude.toFixed(2)}° com inclinação axial de {extremeSolarEventsReport.axialTilt.toFixed(2)}°. Ajuste a latitude ou a inclinação axial para simular.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {moments.map((m) =>
                              m.point ? (
                                <button
                                  key={m.key}
                                  type="button"
                                  onClick={() => {
                                    onUpdateParams({ referenceDate: new Date(m.point!.utcMs) });
                                    setActiveTab('sim');
                                  }}
                                  className={`p-2.5 rounded-lg bg-slate-950/90 border text-left transition-all cursor-pointer group ${m.accent}`}
                                  title={`Deslocar simulação para ${m.label}: ${m.point.civilDateFormatted} ${m.point.civilTimeFormatted}`}
                                >
                                  <div className="flex items-center justify-between gap-1 mb-1">
                                    <span className="text-[11px] font-bold uppercase tracking-wide">{m.label}</span>
                                    <span className="text-[9px] font-mono opacity-80 group-hover:opacity-100">
                                      Deslocar →
                                    </span>
                                  </div>
                                  <div className="font-mono text-xs font-bold text-white">
                                    {m.point.civilDateFormatted}
                                  </div>
                                  <div className="font-mono text-[11px] text-sky-300 mt-0.5">
                                    Civil: <strong>{m.point.civilTimeFormatted}</strong>
                                  </div>
                                  <div className="font-mono text-[10px] text-emerald-300">
                                    LAT: <strong>{m.point.solarTimeFormatted}</strong>
                                  </div>
                                  <div className="font-mono text-[10px] text-slate-400 mt-1 border-t border-slate-800/80 pt-1">
                                    Alt: {m.point.solarAltitudeDeg >= 0 ? '+' : ''}{m.point.solarAltitudeDeg.toFixed(3)}° · Zen: {m.point.solarZenithDeg.toFixed(2)}°
                                  </div>
                                </button>
                              ) : (
                                <div
                                  key={m.key}
                                  className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800/80 flex flex-col justify-center items-center text-center"
                                >
                                  <span className="text-[10px] font-bold uppercase text-slate-500">{m.label}</span>
                                  <span className="text-[10px] font-mono text-slate-500 mt-1">(Perpétuo)</span>
                                </div>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* TODOS OS EVENTOS EXTREMOS NO MUNDO TODO */}
                <div className="pt-4 mt-2 border-t border-amber-500/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-amber-200 flex items-center gap-2 flex-wrap">
                        🌍 Todos os Eventos Extremos no Mundo Todo
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-950 text-sky-300 border border-sky-500/35">
                          {worldExtremeEventsReport.locations.length} Regiões Globais · ε = {worldExtremeEventsReport.axialTilt.toFixed(2)}°
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Explore todos os locais do planeta com <strong>Sol da Meia-Noite (Dia 24h)</strong>, <strong>Noite Polar (Noite 24h)</strong>, <strong>Noites Brancas (Sem Noite Astronômica)</strong> e <strong>Dia 90 Graus (Zênite / Lahaina Noon)</strong>. Clique em qualquer momento para deslocar local e horário no 3D.
                      </p>
                    </div>
                  </div>

                  {/* Faixas Matemáticas Globais do Planeta para a Inclinação Axial Atual */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-[10px] font-mono">
                    <div className="p-2 rounded-lg bg-indigo-950/35 border border-indigo-500/35">
                      <div className="text-indigo-300 font-bold">🌌 Sem Noite Astronômica (-18°)</div>
                      <div className="text-slate-100 mt-0.5">
                        Faixa Global: <strong>|Lat| ≥ {worldExtremeEventsReport.bands.noAstroNightMinAbsLat.toFixed(2)}°</strong> N/S
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-amber-950/35 border border-amber-500/35">
                      <div className="text-amber-300 font-bold">☀️ Dia 24 Horas (+0,800°)</div>
                      <div className="text-slate-100 mt-0.5">
                        Faixa Polar: <strong>|Lat| ≥ {worldExtremeEventsReport.bands.day24hMinAbsLat.toFixed(2)}°</strong> N/S
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-sky-950/35 border border-sky-500/35">
                      <div className="text-sky-300 font-bold">🌑 Noite 24 Horas (-0,800°)</div>
                      <div className="text-slate-100 mt-0.5">
                        Faixa Polar: <strong>|Lat| ≥ {worldExtremeEventsReport.bands.night24hMinAbsLat.toFixed(2)}°</strong> N/S
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-rose-950/35 border border-rose-500/35">
                      <div className="text-rose-300 font-bold">🎯 Dia 90 Graus (&lt;0,50° Zênite)</div>
                      <div className="text-slate-100 mt-0.5">
                        Zona Intertropical: <strong>|Lat| ≤ {worldExtremeEventsReport.bands.zenith90MaxAbsLat.toFixed(2)}°</strong>
                      </div>
                    </div>
                  </div>

                  {/* Filtros Globais */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'all', label: `Todos no Mundo (${worldExtremeEventsReport.locations.length})` },
                      {
                        id: 'active_now',
                        label: `⚡ Ativos Agora (${worldExtremeEventsReport.locations.filter((l) => l.hasAnyActiveNow).length})`,
                      },
                      { id: 'arctic', label: '🧭 Ártico & Norte' },
                      { id: 'white_nights', label: '🌆 Noites Brancas' },
                      { id: 'antarctic', label: '🇦🇶 Antártida & Sul' },
                      { id: 'tropics_zenith', label: '🎯 Zênite 90° Tropicais' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          setWorldExtremeFilter(f.id as 'all' | 'active_now' | WorldExtremeZoneCategory)
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                          worldExtremeFilter === f.id
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-500/40'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Grade de Locais Extremos do Mundo */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-h-[620px] overflow-y-auto pr-1">
                    {worldExtremeEventsReport.locations
                      .filter((loc) => {
                        if (worldExtremeFilter === 'all') return true;
                        if (worldExtremeFilter === 'active_now') return loc.hasAnyActiveNow;
                        return loc.category === worldExtremeFilter;
                      })
                      .map((loc) => {
                        const occurringEvents = loc.report.events.filter((e) => e.status !== 'never');
                        return (
                          <div
                            key={loc.id}
                            className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-amber-500/45 transition-colors space-y-2.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                                  <span>{loc.flagEmoji}</span>
                                  <span>{loc.name}</span>
                                  <span className="text-[10px] font-normal text-slate-400">· {loc.country}</span>
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                  Lat {loc.latitude.toFixed(2)}° · Lon {loc.longitude.toFixed(2)}° · {loc.timeZoneId}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {loc.hasAnyActiveNow && (
                                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-bold">
                                    ATIVO HOJE
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateParams({
                                      latitude: loc.latitude,
                                      longitude: loc.longitude,
                                      timeZoneId: loc.timeZoneId,
                                      timezoneSystemMode: 'noaa_official',
                                      autoHistoricalTimezone: true,
                                    });
                                    setActiveTab('sim');
                                  }}
                                  className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-500/40 text-[10px] font-bold cursor-pointer"
                                >
                                  Ir ao Local →
                                </button>
                              </div>
                            </div>

                            <p className="text-[11px] text-slate-300">{loc.highlightNote}</p>

                            <div className="space-y-1.5">
                              {occurringEvents.map((ev) => (
                                <div
                                  key={ev.id}
                                  className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1.5"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono">
                                    <span className="font-bold text-amber-200">{ev.name}</span>
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`px-1.5 py-0.5 rounded border ${
                                          ev.status === 'active'
                                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                            : ev.status === 'perpetual'
                                              ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                                              : 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                                        }`}
                                      >
                                        {ev.statusLabel}
                                      </span>
                                      <span className="text-slate-400">{ev.durationFormatted}</span>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                      { key: 'start', label: 'Começa', pt: ev.start, cls: 'text-emerald-300 border-emerald-500/30 hover:border-emerald-400' },
                                      { key: 'peak', label: 'Auge', pt: ev.peak, cls: 'text-amber-300 border-amber-500/35 hover:border-amber-400' },
                                      { key: 'end', label: 'Termina', pt: ev.end, cls: 'text-rose-300 border-rose-500/30 hover:border-rose-400' },
                                    ].map((slot) =>
                                      slot.pt ? (
                                        <button
                                          key={slot.key}
                                          type="button"
                                          onClick={() => {
                                            onUpdateParams({
                                              latitude: loc.latitude,
                                              longitude: loc.longitude,
                                              timeZoneId: loc.timeZoneId,
                                              timezoneSystemMode: 'noaa_official',
                                              autoHistoricalTimezone: true,
                                              referenceDate: new Date(slot.pt!.utcMs),
                                            });
                                            setActiveTab('sim');
                                          }}
                                          className={`p-1.5 rounded bg-slate-950 border text-left cursor-pointer transition-colors ${slot.cls}`}
                                          title={`Ir para ${loc.name} no instante ${slot.label}: ${slot.pt.civilDateFormatted} ${slot.pt.civilTimeFormatted}`}
                                        >
                                          <div className="flex items-center justify-between text-[9px] font-bold uppercase">
                                            <span>{slot.label}</span>
                                            <span>→</span>
                                          </div>
                                          <div className="font-mono text-[10px] font-bold text-white truncate">
                                            {slot.pt.civilDateFormatted}
                                          </div>
                                          <div className="font-mono text-[9px] text-sky-300 truncate">
                                            {slot.pt.civilTimeFormatted}
                                          </div>
                                        </button>
                                      ) : (
                                        <div
                                          key={slot.key}
                                          className="p-1.5 rounded bg-slate-950/50 border border-slate-800 flex items-center justify-center text-[9px] font-mono text-slate-500"
                                        >
                                          {slot.label} (Contínuo)
                                        </div>
                                      )
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* HORÁRIOS EXTREMOS ANUAIS: MAIS CEDO, MAIS TARDE E O PADRÃO (TODAS AS VEZES) */}
                {annualPhenomenaExtremesReport && (
                  <div className="pt-4 mt-2 border-t border-amber-500/30 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-amber-200 flex items-center gap-2 flex-wrap">
                          ⏰ Nascer, Pôr, Meio-Dia &amp; Crepúsculos Extremos no Ano (Mais Cedo · Mais Tarde · Padrão — Todas As Vezes)
                          <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-950 text-emerald-300 border border-emerald-500/35">
                            Ano {annualPhenomenaExtremesReport.year} · Lat {annualPhenomenaExtremesReport.latitude.toFixed(2)}° · ε = {annualPhenomenaExtremesReport.axialTilt.toFixed(2)}°
                          </span>
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Todas as ocorrências anuais (incluindo múltiplos picos bimodais e todas as passagens pelo horário padrão) para <strong className="text-amber-300">Nascer do Sol (-0,800° ↑)</strong>, <strong className="text-orange-300">Pôr do Sol (-0,800° ↓)</strong>, <strong className="text-yellow-200">Meio-Dia Solar</strong> e <strong className="text-indigo-300">Crepúsculos Civil (-6°), Náutico (-12°) e Astronômico (-18°)</strong> de Subida e Descida. Clique em qualquer ocorrência para saltar no 3D.
                        </p>
                      </div>
                    </div>

                    {/* Filtros de Fenômenos Anuais */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'all', label: `Todos os Fenômenos (${annualPhenomenaExtremesReport.items.length})` },
                        { id: 'core', label: '☀️ Nascer, Meio-Dia & Pôr' },
                        { id: 'twilight_rising', label: '🌅 Crepúsculos Subida (↑)' },
                        { id: 'twilight_setting', label: '🌇 Crepúsculos Descida (↓)' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() =>
                            setAnnualExtremesFilter(
                              f.id as 'all' | 'core' | 'twilight_rising' | 'twilight_setting'
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                            annualExtremesFilter === f.id
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-500/40'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-3">
                      {annualPhenomenaExtremesReport.items
                        .filter((item) => {
                          if (annualExtremesFilter === 'all') return true;
                          if (annualExtremesFilter === 'core') {
                            return item.category === 'sunrise' || item.category === 'noon' || item.category === 'sunset';
                          }
                          return item.category === annualExtremesFilter;
                        })
                        .map((item) => {
                          const catBadge =
                            item.category === 'noon'
                              ? 'bg-yellow-500/20 text-yellow-200 border-yellow-500/40'
                              : item.category === 'sunrise'
                                ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                                : item.category === 'sunset'
                                  ? 'bg-orange-500/20 text-orange-200 border-orange-500/40'
                                  : item.category === 'twilight_rising'
                                    ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                                    : 'bg-indigo-500/20 text-indigo-200 border-indigo-500/40';

                          const columns = [
                            {
                              key: 'earliest',
                              title: `⏪ Mais Cedo (${item.earliestList.length}×)`,
                              emptyText: 'Sem ocorrência no ano',
                              list: item.earliestList,
                              cardCls: 'border-emerald-500/35 hover:border-emerald-400 hover:bg-emerald-950/35',
                              titleCls: 'text-emerald-300',
                              tagCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
                            },
                            {
                              key: 'standard',
                              title: `⚖️ O Padrão (${item.standardList.length}× · Ref ${item.standardTimeFormatted})`,
                              emptyText: 'Sem cruzamento exato neste fuso',
                              list: item.standardList,
                              cardCls: 'border-sky-500/35 hover:border-sky-400 hover:bg-sky-950/35',
                              titleCls: 'text-sky-300',
                              tagCls: 'bg-sky-500/20 text-sky-200 border-sky-500/40',
                            },
                            {
                              key: 'latest',
                              title: `⏩ Mais Tarde (${item.latestList.length}×)`,
                              emptyText: 'Sem ocorrência no ano',
                              list: item.latestList,
                              cardCls: 'border-rose-500/35 hover:border-rose-400 hover:bg-rose-950/35',
                              titleCls: 'text-rose-300',
                              tagCls: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
                            },
                          ];

                          return (
                            <div
                              key={item.id}
                              className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs sm:text-sm font-bold text-white">{item.name}</span>
                                  <span className={`px-2 py-0.5 rounded font-mono text-[10px] border ${catBadge}`}>
                                    {item.thresholdBadge}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-300">
                                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                                    Ocorre em <strong>{item.occurringDaysCount}</strong> dias no ano
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-sky-500/30 text-sky-300">
                                    Padrão: <strong>{item.standardTimeFormatted}</strong>
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                {columns.map((col) => (
                                  <div
                                    key={col.key}
                                    className="p-2.5 rounded-lg bg-slate-900/75 border border-slate-800/90 space-y-1.5"
                                  >
                                    <div className={`text-[11px] font-bold font-mono ${col.titleCls}`}>
                                      {col.title}
                                    </div>
                                    {col.list.length === 0 ? (
                                      <div className="text-[10px] font-mono text-slate-500 italic py-1">
                                        {col.emptyText}
                                      </div>
                                    ) : (
                                      <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-0.5">
                                        {col.list.map((occ, oIdx) => (
                                          <button
                                            key={`${item.id}-${col.key}-${occ.utcMs}-${oIdx}`}
                                            type="button"
                                            onClick={() => {
                                              onUpdateParams({ referenceDate: new Date(occ.utcMs) });
                                              setActiveTab('sim');
                                            }}
                                            className={`w-full p-2 rounded-lg bg-slate-950 border text-left cursor-pointer transition-colors space-y-0.5 ${col.cardCls}`}
                                            title={`Ir para ${occ.civilDateFormatted} às ${occ.civilTimeFormatted} (${occ.solarTimeFormatted})`}
                                          >
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="font-mono text-[11px] font-bold text-white">
                                                {occ.civilDateFormatted}
                                              </span>
                                              {occ.tagLabel && (
                                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono border ${col.tagCls}`}>
                                                  {occ.tagLabel}
                                                </span>
                                              )}
                                            </div>
                                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                                              <span className="text-sky-300 font-bold">
                                                Civil: {occ.civilTimeFormatted}
                                              </span>
                                              <span className="text-emerald-300">
                                                LAT: {occ.solarTimeFormatted}
                                              </span>
                                            </div>
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
              )}

              {/* PAINEL DE CONTROLE: CALENDÁRIO DE EVENTOS ASTRONÔMICOS & ECLIPSES (BASEADO NA LOCALIZAÇÃO E DATA) */}
              <div className="p-4 rounded-xl bg-slate-900/95 border border-indigo-500/40 shadow-lg space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      <Orbit className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        Calendário de Eventos Astronômicos, Eclipses & Fases da Lua
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-indigo-500/20 text-indigo-200 border border-indigo-500/40">
                          Baseado em ({solarParams.latitude.toFixed(2)}°, {solarParams.longitude.toFixed(2)}°) · {dayPhenomenaReport?.civilDateLabel || civilDayKey}
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Eclipses Solares e Lunares próximos, Fases da Lua, Superluas, Solstícios, Equinócios e Chuvas de Meteoros calculados por efemérides astronômicas reais com visibilidade local exata.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live Moon State Bar */}
                {moonState && (
                  <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs font-mono">
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans">Lua Atual no Céu</div>
                      <div className="text-sm font-bold text-slate-100">
                        {moonState.phaseEmoji} {moonState.phaseName}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans">Iluminação & Idade</div>
                      <div className="text-sm font-bold text-sky-300">
                        {moonState.illuminationPct}% · {moonState.lunarAgeDays}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans">Altitude / Azimute Lunar</div>
                      <div className={`text-sm font-bold ${moonState.isAboveHorizon ? 'text-emerald-300' : 'text-slate-400'}`}>
                        {moonState.altitudeDeg.toFixed(1)}° / {moonState.azimuthDeg.toFixed(0)}°
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans">Distância Terra-Lua</div>
                      <div className="text-sm font-bold text-indigo-300">
                        {moonState.distanceKm.toLocaleString('pt-BR')} km {moonState.isSupermoon ? '⭐ Superlua' : ''}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[10px] text-slate-400 font-sans">Status de Eclipse Agora</div>
                      <div className={`text-xs font-bold ${moonState.activeEclipseNote ? 'text-amber-300 animate-pulse' : 'text-slate-400'}`}>
                        {moonState.activeEclipseNote || 'Sem eclipse em andamento neste instante'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Control Bar: Filters + Window + Visibility Switch */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Todos' },
                        { id: 'solar_eclipse', label: '☀️ Eclipses Solares' },
                        { id: 'lunar_eclipse', label: '🌕 Eclipses Lunares' },
                        { id: 'lunar_phase', label: '🌓 Fases da Lua' },
                        { id: 'supermoon', label: '✨ Superluas' },
                        { id: 'season', label: '🌐 Estações' },
                        { id: 'meteor_shower', label: '☄️ Meteoros' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCalendarCategoryFilter(cat.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                          calendarCategoryFilter === cat.id
                            ? 'bg-indigo-500 text-white border-indigo-400 font-bold shadow-sm'
                            : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[10px] font-mono">
                      {([90, 365, 730] as const).map((days) => (
                        <button
                          key={days}
                          type="button"
                          onClick={() => setCalendarWindowDays(days)}
                          className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                            calendarWindowDays === days
                              ? 'bg-amber-500 text-slate-950 font-bold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {days === 90 ? '3 Meses' : days === 365 ? '1 Ano' : '2 Anos'}
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-1.5 text-[11px] text-slate-300 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlyLocallyVisibleEvents}
                        onChange={(e) => setOnlyLocallyVisibleEvents(e.target.checked)}
                        className="accent-amber-400"
                      />
                      Somente visíveis aqui
                    </label>
                  </div>
                </div>

                {/* Filtered Events Grid */}
                {(() => {
                  const filteredEvents = astronomicalCalendar.filter((ev) => {
                    if (calendarCategoryFilter !== 'all' && ev.category !== calendarCategoryFilter) return false;
                    if (onlyLocallyVisibleEvents && !ev.isVisibleLocally) return false;
                    return true;
                  });
                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
                      {filteredEvents.length === 0 ? (
                        <div className="col-span-full p-6 text-center text-xs text-slate-400 bg-slate-950 rounded-xl border border-slate-800">
                          Nenhum evento encontrado para este filtro/janela. Experimente ampliar o período para 1 ou 2 anos.
                        </div>
                      ) : (
                        filteredEvents.map((ev) => {
                          const borderMap: Record<typeof ev.badgeColor, string> = {
                            amber: 'border-amber-500/40',
                            rose: 'border-rose-500/40',
                            indigo: 'border-indigo-500/40',
                            emerald: 'border-emerald-500/40',
                            cyan: 'border-sky-500/30',
                            purple: 'border-purple-500/40',
                          };
                          return (
                            <div
                              key={ev.id}
                              className={`bg-slate-950 p-3 rounded-xl border ${borderMap[ev.badgeColor]} space-y-2 flex flex-col justify-between`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                                    <span>{ev.title}</span>
                                    {ev.magnitude !== undefined && (
                                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 border border-slate-700 font-mono text-[9px]">
                                        Mag {ev.magnitude}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">{ev.subtitle}</div>
                                </div>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border shrink-0 ${
                                    ev.isVisibleLocally
                                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                      : 'bg-slate-900 text-slate-400 border-slate-700'
                                  }`}
                                >
                                  {ev.daysFromReference === 0
                                    ? 'HOJE'
                                    : ev.daysFromReference > 0
                                      ? `em +${ev.daysFromReference}d`
                                      : `há ${Math.abs(ev.daysFromReference)}d`}
                                </span>
                              </div>

                              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono bg-slate-900/70 p-2 rounded-lg border border-slate-800/80">
                                <div>
                                  <div className="text-[9px] text-slate-400 font-sans">Data / Hora Civil</div>
                                  <div className="text-sky-300 font-bold">
                                    {ev.localDateFormatted} {ev.localTimeFormatted}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[9px] text-slate-400 font-sans">Hora Solar (LAT)</div>
                                  <div className="text-emerald-300 font-bold">{ev.solarLocalFormatted}</div>
                                </div>
                                <div>
                                  <div className="text-[9px] text-slate-400 font-sans">UTC Oficial</div>
                                  <div className="text-slate-300">{ev.utcFormatted.slice(0, 19)}</div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className={ev.isVisibleLocally ? 'text-emerald-300' : 'text-slate-400'}>
                                  {ev.localVisibilityNote}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateParams({ referenceDate: new Date(ev.utcDate.getTime()) });
                                    setActiveTab('sim');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500 text-indigo-200 hover:text-white border border-indigo-500/40 font-mono font-bold shrink-0 cursor-pointer transition-colors"
                                >
                                  Simular no 3D →
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* INDICADOR DINÂMICO DE ÍNDICE UV & RADIAÇÃO ULTRAVIOLETA (TEMPO REAL) */}
              <div className="p-4 rounded-xl bg-slate-900/95 border border-fuchsia-500/40 shadow-lg space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30">
                      <Sun className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        Indicador Dinâmico de Índice UV & Radiação Ultravioleta
                        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${realtimeUv.riskBgClass}`}>
                          UV {realtimeUv.uvIndex.toFixed(1)} · {realtimeUv.riskLevel}
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Calculado em tempo real pela altitude solar (<strong>{solarResults.solarAltitudeDeg.toFixed(2)}°</strong>), cobertura de nuvens atual (<strong>{Math.round(weatherPhysics.cloudCover * 100)}%</strong>) e coluna de ozônio na localização (<strong>{solarParams.latitude.toFixed(2)}°, {solarParams.longitude.toFixed(2)}°</strong>).
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-[10px] text-slate-400">Irradiância Eritematosa (CIE)</div>
                    <div className={`text-sm font-extrabold ${realtimeUv.riskColorClass}`}>
                      {realtimeUv.erythemalMwM2.toFixed(1)} mW/m²
                    </div>
                  </div>
                </div>

                {/* Live UV Scale Meter (0 to 12+) */}
                <div className="space-y-1.5 p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>0 Nulo</span>
                    <span>1–2 Baixo</span>
                    <span>3–5 Moderado</span>
                    <span>6–7 Alto</span>
                    <span>8–10 Muito Alto</span>
                    <span>11+ Extremo</span>
                  </div>
                  <div className="relative h-3.5 rounded-full overflow-hidden bg-gradient-to-r from-emerald-500 via-amber-400 via-orange-500 via-rose-600 to-fuchsia-600 shadow-inner">
                    <div
                      className="absolute top-0 bottom-0 w-1.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)] ring-2 ring-slate-950 rounded-full transition-all duration-300"
                      style={{
                        left: `calc(${Math.min(98.5, Math.max(0.5, (realtimeUv.uvIndex / 13) * 100))}% - 3px)`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
                    <span className="text-slate-200">{realtimeUv.recommendation}</span>
                    <span className="font-mono text-amber-300 shrink-0">
                      Tempo Seguro Est.: <strong>{realtimeUv.safeExposureLabel}</strong>
                    </span>
                  </div>
                </div>

                {/* Detailed Physics Breakdown Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono">
                  <div>
                    <div className="text-[9px] text-slate-400 font-sans">UV Real (Atual)</div>
                    <div className={`text-sm font-extrabold ${realtimeUv.riskColorClass}`}>
                      {realtimeUv.uvIndex.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-sans">UV Céu Limpo</div>
                    <div className="font-bold text-slate-200">{realtimeUv.uvClearSky.toFixed(1)}</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-sans">Pico UV Hoje (12h Solar)</div>
                    <div className="font-bold text-amber-300">
                      {realtimeUv.uvPeakNoonWithClouds.toFixed(1)}{' '}
                      <span className="text-[10px] text-slate-400">(máx {realtimeUv.uvPeakNoonClear.toFixed(1)})</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-sans">Transmissão Nuvens</div>
                    <div className="font-bold text-sky-300">
                      {realtimeUv.cloudTransmissionPct}% <span className="text-[10px] text-slate-400">({Math.round(weatherPhysics.cloudCover * 100)}% nuv.)</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-sans">Fluxo UV (UVA / UVB)</div>
                    <div className="font-bold text-indigo-300">
                      {realtimeUv.broadbandUvWm2.toFixed(1)} W/m²
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-sans">Divisão UVA / UVB</div>
                    <div className="font-bold text-slate-200">
                      {realtimeUv.uvaPct}% / {realtimeUv.uvbPct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-sans">Ozônio Coluna (DU)</div>
                    <div className="font-bold text-emerald-300">{realtimeUv.ozoneDu} DU</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-sans">Massa de Ar (Kasten)</div>
                    <div className="font-bold text-slate-300">
                      {solarResults.solarAltitudeDeg > 0 ? `${realtimeUv.airMass.toFixed(2)} AM` : 'Horizonte'}
                      {realtimeUv.albedoBoostPct > 0 && ` (+${realtimeUv.albedoBoostPct}% neve)`}
                    </div>
                  </div>
                </div>
              </div>

              {/* CLIMA E PREVISÃO DO TEMPO (TODAS AS 17 POSSIBILIDADES + VIDA REAL NOAA / OPEN-METEO) */}
              <div className="p-4 rounded-xl bg-slate-900/95 border border-sky-500/40 shadow-lg space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30">
                      <Wind className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        Clima & Previsão do Tempo (17 Condições + Vida Real NOAA)
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/40">
                          Ativo no 3D: {getWeatherMeta(weatherMode).icon} {getWeatherMeta(weatherMode).label}
                          {weatherMode === 'real' && ` → ${getWeatherMeta(activeWeatherCondition).label}`}
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Escolha manualmente qualquer condição meteorológica (Nublado, Geada, Neblina, Granizo, Chuva, Tempestade, Ventania, Neve, Arco-Íris, etc.) para simular imediatamente no céu/mundo 3D, ou use <strong>Vida Real (NOAA)</strong> para o clima e previsão da data e local.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live / Resolved Meteorological Telemetry Strip */}
                {liveWeather && (() => {
                  const wp = computeEffectiveWeatherPhysics(weatherMode, liveWeather);
                  const effMeta = getWeatherMeta(wp.conditionId);
                  const compassDirs = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
                  const windCompass = compassDirs[Math.round(((wp.windDirectionDeg % 360) + 360) % 360 / 45) % 8];
                  const sourceBadge =
                    liveWeather.source === 'open-meteo-live'
                      ? 'Ao Vivo (NOAA/ECMWF)'
                      : liveWeather.source === 'open-meteo-forecast'
                        ? 'Previsão Horária'
                        : liveWeather.source === 'open-meteo-archive'
                          ? 'ERA5 Histórico/Sazonal'
                          : 'Modelo Climático';
                  return (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono">
                        <div>
                          <div className="text-[9px] text-slate-400 font-sans">Condição Aplicada</div>
                          <div className="font-bold text-sky-300">{effMeta.icon} {effMeta.label}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 font-sans">Temp. / Sensação Total</div>
                          <div className="font-bold text-amber-300">
                            {liveWeather.temperatureC.toFixed(1)}°C{' '}
                            <span className="text-[10.5px] text-orange-300 font-bold">
                              (Sens. {liveWeather.feelsLikeC.toFixed(1)}°C)
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 font-sans">Vento Real (3D)</div>
                          <div className="font-bold text-emerald-300">
                            {Math.round(wp.windSpeedKmh)} km/h {windCompass} ({wp.windDirectionDeg}°)
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 font-sans">Nuvens / Rad. Solar</div>
                          <div className="font-bold text-slate-200">
                            {Math.round(wp.cloudCover * 100)}% <span className="text-[10px] text-amber-200">· {liveWeather.solarIrradianceWm2 ?? 0} W/m²</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 font-sans">Umidade Relativa</div>
                          <div className="font-bold text-sky-200">{liveWeather.humidityPct}%</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 font-sans">Precipitação Horária</div>
                          <div className="font-bold text-indigo-300">{liveWeather.precipMm} mm/h</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 font-sans">Pressão / UV</div>
                          <div className="font-bold text-slate-200">{liveWeather.pressureHpa} hPa · UV {liveWeather.uvIndex}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 font-sans">Visibilidade / Fonte</div>
                          <div className="font-bold text-slate-300 truncate" title={`${liveWeather.description} (${sourceBadge})`}>
                            {wp.visibilityKm.toFixed(1)} km · {sourceBadge}
                          </div>
                        </div>
                      </div>

                      {/* TEMPERATURE + APPARENT TEMPERATURE ("SOMADO TUDO") + AXIAL TILT & TREND ENGINE */}
                      {liveWeather.apparentBreakdown && liveWeather.trendInfo && (() => {
                        const ab = liveWeather.apparentBreakdown;
                        const tr = liveWeather.trendInfo;
                        const fmtSigned = (v: number) => `${v > 0 ? '+' : v < 0 ? '' : '+'}${v.toFixed(1)}°C`;
                        const toneClass = (v: number) =>
                          v > 0.05 ? 'text-amber-300' : v < -0.05 ? 'text-sky-300' : 'text-slate-400';

                        return (
                          <>
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                            {/* Card 1: Air Temperature Sum */}
                            <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/35 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-amber-300">
                                  🌡️ Temperatura do Ar (Soma Física)
                                </span>
                                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 font-mono text-xs font-bold text-amber-200">
                                  {ab.totalTempC.toFixed(1)}°C
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10.5px] font-mono">
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Base Local/Real:</span>
                                  <span className="text-slate-200 font-semibold">{ab.airBaseC.toFixed(1)}°C</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Inclinação ({solarParams.axialTilt.toFixed(1)}°):</span>
                                  <span className={`font-semibold ${toneClass(ab.tiltAnomalyC)}`}>{fmtSigned(ab.tiltAnomalyC)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Tendência/Forçam.:</span>
                                  <span className={`font-semibold ${toneClass(ab.trendDeltaC)}`}>{fmtSigned(ab.trendDeltaC)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Eclipse Solar:</span>
                                  <span className={`font-semibold ${toneClass(ab.eclipseDeltaC)}`}>{fmtSigned(ab.eclipseDeltaC)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Altitude (Voo/Solo):</span>
                                  <span className={`font-semibold ${toneClass(ab.altitudeDeltaC)}`}>{fmtSigned(ab.altitudeDeltaC)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Condição ({effMeta.icon}):</span>
                                  <span className={`font-semibold ${toneClass(ab.weatherCondDeltaC)}`}>{fmtSigned(ab.weatherCondDeltaC)}</span>
                                </div>
                              </div>
                              <div className="pt-1 border-t border-slate-800/80 text-[10px] font-mono text-slate-300 flex flex-wrap items-center justify-between gap-1">
                                <span>Soma Exata:</span>
                                <span className="text-amber-300 font-bold">
                                  {ab.airBaseC.toFixed(1)} {ab.tiltAnomalyC >= 0 ? '+' : ''}{ab.tiltAnomalyC.toFixed(1)} {ab.trendDeltaC >= 0 ? '+' : ''}{ab.trendDeltaC.toFixed(1)} {ab.eclipseDeltaC >= 0 ? '+' : ''}{ab.eclipseDeltaC.toFixed(1)} {ab.altitudeDeltaC >= 0 ? '+' : ''}{ab.altitudeDeltaC.toFixed(1)} {ab.weatherCondDeltaC >= 0 ? '+' : ''}{ab.weatherCondDeltaC.toFixed(1)} = {ab.totalTempC.toFixed(1)}°C
                                </span>
                              </div>
                            </div>

                            {/* Card 2: Apparent Temperature / Sensação Térmica ("Somado Tudo") */}
                            <div className="p-3 rounded-xl bg-slate-950 border border-orange-500/35 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-orange-300">
                                  {ab.totalFeelsLikeC >= 30 ? '🥵' : ab.totalFeelsLikeC <= 5 ? '🥶' : '🌡️'} Sensação Térmica (Somado Tudo)
                                </span>
                                <span className="px-2 py-0.5 rounded bg-orange-500/20 border border-orange-400/40 font-mono text-xs font-bold text-orange-200">
                                  {ab.totalFeelsLikeC.toFixed(1)}°C
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10.5px] font-mono">
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Temp. do Ar (Ta):</span>
                                  <span className="text-amber-200 font-semibold">{ab.totalTempC.toFixed(1)}°C</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Vento (Wind Chill):</span>
                                  <span className={`font-semibold ${toneClass(ab.windChillC)}`}>{fmtSigned(ab.windChillC)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Umidade (Vapor/HI):</span>
                                  <span className={`font-semibold ${toneClass(ab.humidityHeatC)}`}>{fmtSigned(ab.humidityHeatC)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Rad. Solar/Albedo:</span>
                                  <span className={`font-semibold ${toneClass(ab.solarRadiationC)}`}>{fmtSigned(ab.solarRadiationC)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Chuva / Neve / Gelo:</span>
                                  <span className={`font-semibold ${toneClass(ab.precipCoolingC)}`}>{fmtSigned(ab.precipCoolingC)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400 font-sans">Pressão & Tendência:</span>
                                  <span className={`font-semibold ${toneClass(ab.pressureTrendC)}`}>{fmtSigned(ab.pressureTrendC)}</span>
                                </div>
                              </div>
                              <div className="pt-1 border-t border-slate-800/80 text-[10px] font-mono text-slate-300 flex flex-wrap items-center justify-between gap-1">
                                <span>Soma Total:</span>
                                <span className="text-orange-300 font-bold">
                                  {ab.totalTempC.toFixed(1)} {ab.windChillC >= 0 ? '+' : ''}{ab.windChillC.toFixed(1)} {ab.humidityHeatC >= 0 ? '+' : ''}{ab.humidityHeatC.toFixed(1)} {ab.solarRadiationC >= 0 ? '+' : ''}{ab.solarRadiationC.toFixed(1)} {ab.precipCoolingC >= 0 ? '+' : ''}{ab.precipCoolingC.toFixed(1)} {ab.pressureTrendC >= 0 ? '+' : ''}{ab.pressureTrendC.toFixed(1)} = {ab.totalFeelsLikeC.toFixed(1)}°C
                                </span>
                              </div>
                            </div>

                            {/* Card 3: Clima por Inclinação da Terra & Tendência */}
                            <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/35 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-emerald-300">
                                  🌍 Inclinação da Terra & Tendência
                                </span>
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 font-mono text-[10px] font-bold text-emerald-200">
                                  ε = {solarParams.axialTilt.toFixed(2)}°
                                </span>
                              </div>
                              <div className="space-y-1 text-[10.5px] font-mono">
                                <div className="text-emerald-200 font-semibold truncate" title={tr.tiltRegimeLabel}>
                                  {tr.tiltRegimeLabel}
                                </div>
                                <div className="text-sky-200">{tr.hourlyLabel}</div>
                                <div className="text-amber-200">{tr.seasonalLabel}</div>
                                <div className="text-slate-300 flex items-center justify-between gap-2">
                                  <span>{tr.barometricLabel}</span>
                                  <span className="text-[10px] text-slate-400">
                                    Secular ({solarParams.referenceDate.getUTCFullYear()}): {tr.secularAnomalyC >= 0 ? '+' : ''}{tr.secularAnomalyC.toFixed(1)}°C
                                  </span>
                                </div>
                              </div>

                              {/* Interactive Trend Forcing & Quick Axial Tilt Presets */}
                              <div className="pt-1.5 border-t border-slate-800/80 space-y-1.5">
                                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                                  <span className="text-slate-300 font-sans">Tendência Climática Manual:</span>
                                  <span className={`font-bold ${climateTrendOffsetC > 0 ? 'text-amber-300' : climateTrendOffsetC < 0 ? 'text-sky-300' : 'text-emerald-300'}`}>
                                    {climateTrendOffsetC === 0 ? 'Auto Natural (0.0°C)' : `${climateTrendOffsetC > 0 ? '+' : ''}${climateTrendOffsetC.toFixed(1)}°C`}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={-8}
                                  max={8}
                                  step={0.5}
                                  value={climateTrendOffsetC}
                                  onChange={(e) => onChangeClimateTrendOffsetC?.(parseFloat(e.target.value))}
                                  className="w-full accent-emerald-400 cursor-pointer h-1.5"
                                />
                                <div className="flex flex-wrap gap-1">
                                  {[
                                    { label: 'Auto 0°', val: 0 },
                                    { label: 'Glacial -6°', val: -6 },
                                    { label: 'Frio -3°', val: -3 },
                                    { label: 'Quente +2.5°', val: 2.5 },
                                    { label: 'Extremo +5°', val: 5 },
                                  ].map((p) => (
                                    <button
                                      key={p.label}
                                      type="button"
                                      onClick={() => onChangeClimateTrendOffsetC?.(p.val)}
                                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border cursor-pointer transition-colors ${
                                        Math.abs(climateTrendOffsetC - p.val) < 0.1
                                          ? 'bg-emerald-500 text-slate-950 border-emerald-300 font-bold'
                                          : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                                      }`}
                                    >
                                      {p.label}
                                    </button>
                                  ))}
                                </div>
                                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                  <span className="text-[9.5px] text-slate-400 mr-0.5">Inclinação:</span>
                                  {[0, 23.44, 45, 60, 90].map((tiltPreset) => (
                                    <button
                                      key={tiltPreset}
                                      type="button"
                                      onClick={() => onUpdateParams({ axialTilt: tiltPreset })}
                                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border cursor-pointer transition-colors ${
                                        Math.abs(solarParams.axialTilt - tiltPreset) < 0.1
                                          ? 'bg-sky-500 text-slate-950 border-sky-300 font-bold'
                                          : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                                      }`}
                                    >
                                      {tiltPreset === 23.44 ? '23.44°' : `${tiltPreset}°`}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          {(ab.locationSummary || ab.tiltCausesSummary) && (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                              {ab.locationSummary && (
                                <div className="p-2.5 rounded-xl bg-slate-950/90 border border-sky-500/30 text-[10.5px] space-y-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-sky-300">
                                      📍 Clima Baseado na Localização ({activeFormulaLocationName})
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 font-mono text-[10px] text-sky-200 font-semibold">
                                      Elev. {ab.terrainElevationM ?? 0}m · ΔT Local {fmtSigned(ab.locationGeoDeltaC ?? 0)}
                                    </span>
                                  </div>
                                  <div className="text-slate-300 font-mono leading-relaxed">
                                    {ab.locationSummary}
                                  </div>
                                  <div className="flex flex-wrap gap-3 text-[10px] font-mono text-slate-400">
                                    <span>Correntes/Mar: <strong className="text-sky-200">{fmtSigned(ab.locationMaritimeDeltaC ?? 0)}</strong></span>
                                    <span>Bioma/Terreno: <strong className="text-emerald-200">{fmtSigned(ab.locationBiomeDeltaC ?? 0)}</strong></span>
                                    <span>Insolação Q(φ,δ): <strong className="text-amber-200">{(ab.dailyInsolationQ ?? 0).toFixed(3)}</strong></span>
                                  </div>
                                </div>
                              )}
                              {ab.tiltCausesSummary && (
                                <div className="p-2.5 rounded-xl bg-slate-950/90 border border-emerald-500/30 text-[10.5px] space-y-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-emerald-300">
                                      🌐 Causas Climáticas pela Inclinação Axial (ε = {solarParams.axialTilt.toFixed(2)}°)
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 font-mono text-[10px] text-emerald-200 font-semibold">
                                      ΔT Inclinação {fmtSigned(ab.tiltAnomalyC)}
                                    </span>
                                  </div>
                                  <div className="text-slate-300 font-mono leading-relaxed">
                                    {ab.tiltCausesSummary}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </>
                        );
                      })()}

                      {/* 7-Day Forecast / Historical Archive Row */}
                      {liveWeather.dailyForecast.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wide">
                            Previsão / Histórico Diário para {dayPhenomenaReport?.civilDateLabel || civilDayKey} ({liveWeather.description}):
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                            {liveWeather.dailyForecast.map((day) => (
                              <button
                                key={day.dateIso}
                                type="button"
                                onClick={() => {
                                  const dParts = day.dateIso.split('-').map(Number);
                                  if (dParts.length === 3) {
                                    const cur = new Date(solarParams.referenceDate);
                                    cur.setUTCFullYear(dParts[0], dParts[1] - 1, dParts[2]);
                                    onUpdateParams({ referenceDate: cur });
                                  }
                                }}
                                className="p-2 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-slate-800 hover:border-sky-500/40 text-left space-y-0.5 cursor-pointer transition-colors"
                              >
                                <div className="flex items-center justify-between text-[10px] font-mono">
                                  <span className="font-bold text-slate-200">{day.dateBr}</span>
                                  <span>{day.icon}</span>
                                </div>
                                <div className="text-[10px] font-mono text-amber-300">
                                  {day.tempMaxC.toFixed(0)}° / <span className="text-sky-300">{day.tempMinC.toFixed(0)}°C</span>
                                </div>
                                <div className="text-[9px] text-slate-400 truncate">{day.label}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Weather Category Tabs */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Todas (${ALL_WEATHER_OPTIONS.length})` },
                      { id: 'auto', label: '🌍 Automático (Vida Real)' },
                      { id: 'sol', label: '☀️ Sol & Calor & Arco-Íris' },
                      { id: 'nuvem_neblina', label: '☁️ Nublado & Neblina' },
                      { id: 'chuva_tempestade', label: '⛈️ Chuva & Tempestade' },
                      { id: 'frio_neve', label: '❄️ Geada, Neve & Granizo' },
                      { id: 'vento_extremo', label: '💨 Ventania & Areia' },
                    ] as const
                  ).map((wc) => (
                    <button
                      key={wc.id}
                      type="button"
                      onClick={() => setWeatherCatFilter(wc.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                        weatherCatFilter === wc.id
                          ? 'bg-sky-500 text-slate-950 font-bold border-sky-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {wc.label}
                    </button>
                  ))}
                </div>

                {/* Clickable Grid of ALL 17 Weather Conditions */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {ALL_WEATHER_OPTIONS.filter(
                    (w) => weatherCatFilter === 'all' || w.category === weatherCatFilter
                  ).map((w) => {
                    const isSelected = weatherMode === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onChangeWeatherMode?.(w.id)}
                        className={`p-3 rounded-xl border text-left space-y-1 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-sky-500 text-slate-950 border-sky-300 shadow-lg ring-2 ring-sky-400/50 font-bold'
                            : 'bg-slate-950/85 text-slate-200 border-slate-800 hover:border-sky-500/50 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold font-mono leading-tight">
                            {w.icon} {w.label}
                          </span>
                        </div>
                        <div className={`text-[10px] leading-snug ${isSelected ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                          {w.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PROMPT COMPLETO DO APP PARA COPIAR */}
              <div className="p-4 rounded-xl bg-slate-900/95 border border-amber-500/40 shadow-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        Prompt Completo do APP (Especificação Integral)
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px] font-normal">
                          {APP_MASTER_PROMPT.length} caracteres
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Contém todas as especificações atuais do aplicativo (fórmulas, 597 fusos, Cuba, capitais do Brasil, 5 cenários 3D, Cidade Real, Drone FPV, Google Maps e Gemini).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPromptExpanded((prev) => !prev)}
                      className="px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                      {isPromptExpanded ? 'Ocultar Texto' : 'Ver Texto'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyAppPrompt}
                      className={`px-4 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-md ${
                        promptCopied
                          ? 'bg-emerald-500 text-slate-950 border border-emerald-400'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-400'
                      }`}
                    >
                      {promptCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isPromptExpanded && (
                  <pre className="max-h-72 overflow-y-auto bg-slate-950/90 p-3.5 rounded-lg border border-slate-800 font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre-wrap select-all">
                    {APP_MASTER_PROMPT}
                  </pre>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {formulaSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border transition-colors space-y-3 ${
                      idx === 6
                        ? 'md:col-span-2 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/40 border-sky-500/45 hover:border-sky-400/70'
                        : 'bg-slate-900 border-slate-800 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-sm font-bold font-mono ${idx === 6 ? 'text-sky-300' : 'text-amber-400'}`}>
                        {step.title}
                      </h3>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{step.description}</p>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-xs text-emerald-300 whitespace-pre-wrap">
                      {step.formulaRaw}
                    </div>

                    <div className="bg-amber-950/30 p-2.5 rounded-lg border border-amber-500/20 font-mono text-xs text-amber-200 break-words">
                      <strong>Resultado Calculado:</strong> {step.formulaEvaluated}
                    </div>

                    <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 space-y-1.5">
                      <div className="font-semibold text-slate-300">Variáveis em Execução:</div>
                      {Object.entries(step.variables).map(([k, v]) => (
                        <div key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
                          <span className="shrink-0">{k}:</span>
                          <span className="text-slate-100 font-bold text-right break-words max-w-full sm:max-w-[70%]">
                            {v}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* ================================================================ */}
              {/* FIM DAS FÓRMULAS SOLARES: TESTE DO UTC 23:59:60 & CALENDÁRIO ALTERNATIVO */}
              {/* ================================================================ */}
              <div className="mt-6 space-y-5 pt-5 border-t border-slate-800">
                {/* 1. Teste do UTC 23:59:60 Global em Todos os Fusos */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 border-2 border-amber-500/50 shadow-xl space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">⏱️</span>
                        <h3 className="text-base font-bold text-amber-300 font-mono">
                          Teste do UTC 23:59:60 (Global para Todos os Fusos do Mundo)
                        </h3>
                      </div>
                      <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                        Quando ativado, toda transição de um dia para o outro no Tempo Universal Coordenado (UTC) testa automaticamente o segundo intercalar extra:{' '}
                        <strong className="text-amber-300 font-mono">23:59:59 → 23:59:60 → 00:00:00</strong>. Por ser uma regra do UTC, o segundo <code className="text-emerald-300">:60</code> aplica-se simultaneamente em <strong className="text-white">todos os fusos horários do mundo</strong> sem alterar nenhum deslocamento UTC.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onChangeAlternativeLeapCalendar?.((prev) => ({
                            ...prev,
                            utc235960TestEnabled: !prev.utc235960TestEnabled,
                          }));
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                          alternativeLeapCalendar.utc235960TestEnabled
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-lg'
                            : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'
                        }`}
                      >
                        {alternativeLeapCalendar.utc235960TestEnabled
                          ? '✅ Teste UTC 23:59:60 ATIVO'
                          : '⭕ Ativar Teste UTC 23:59:60'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const cur = solarParams.referenceDate;
                          const targetUtc = new Date(
                            Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth(), cur.getUTCDate(), 23, 59, 55, 0)
                          );
                          onChangeAlternativeLeapCalendar?.((prev) => ({
                            ...prev,
                            utc235960TestEnabled: true,
                          }));
                          onUpdateParams({
                            referenceDate: targetUtc,
                            gameTimeSpeed: 1,
                            leapSecondDwellMs: 0,
                            leapHourDwellMs: 0,
                            solarLeapShiftMs: 0,
                          });
                          onEnsurePlaying?.();
                          setUtcTestFeedback(
                            '⏱️ Posicionado em 23:59:55 UTC (1x): observe 23:59:59 → 23:59:60 → 00:00:00 acontecer em todos os fusos!'
                          );
                        }}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer shadow-lg transition-colors"
                      >
                        ▶ Testar Transição 23:59:55 → :60 → 00:00:00 UTC
                      </button>
                    </div>
                  </div>

                  {utcTestFeedback && (
                    <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200 font-medium">
                      {utcTestFeedback}
                    </div>
                  )}

                  {/* Relógio Ao Vivo Multi-Fuso Provando Aplicação Global Sem Alterar Deslocamento UTC */}
                  {(() => {
                    const pad2 = (n: number) => String(n).padStart(2, '0');
                    const curLeapState = solarResults.leapSecondState ?? 0;
                    const curLeapHourState = solarResults.leapHourState ?? 0;
                    const curHourDwell = solarParams.leapHourDwellMs || 0;
                    const curUtcMs = solarParams.referenceDate.getTime();
                    const worldZones = [
                      { label: '🌍 UTC+0 (Referência)', offset: 0, tag: 'UTC+0' },
                      { label: '🇬🇧 Londres', offset: 0, tag: 'UTC+0 / BST' },
                      { label: '🇧🇷 Brasília', offset: -3, tag: 'UTC-3' },
                      { label: '🇺🇸 Nova York', offset: -5, tag: 'UTC-5' },
                      { label: '🇫🇷 Paris', offset: 1, tag: 'UTC+1' },
                      { label: '🇮🇳 Índia (IST)', offset: 5.5, tag: 'UTC+5:30' },
                      { label: '🇯🇵 Tóquio', offset: 9, tag: 'UTC+9' },
                    ];
                    const isLeapHourNow = curLeapHourState === 2;
                    const isLeapNow = curLeapState === 2 && !isLeapHourNow;
                    return (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="text-slate-300">
                            Status Global Instantâneo:{' '}
                            <strong
                              className={
                                isLeapHourNow
                                  ? 'text-cyan-300'
                                  : curLeapState === 2
                                    ? 'text-emerald-300'
                                    : curLeapState === -1 || curLeapHourState === -1
                                      ? 'text-cyan-300'
                                      : curLeapState === 1 || curLeapHourState === 1
                                        ? 'text-amber-300'
                                        : 'text-slate-200'
                              }
                            >
                              {isLeapHourNow
                                ? 'HORA BISSEXTA ATIVA (+1h EM TODO O MUNDO · 24:MM:SS UTC)'
                                : curLeapState === 2
                                  ? 'SEGUNDO BISSEXTO ATIVO (:60 EM TODO O MUNDO)'
                                  : curLeapHourState === 1
                                    ? 'PREPARANDO HORA BISSEXTA (+1h APÓS 23:59:59 UTC)'
                                    : curLeapState === 1
                                      ? 'PREPARANDO :60 (EM 23:59:59 UTC)'
                                      : curLeapHourState === -1
                                        ? 'HORA BISSEXTA NEGATIVA (-1h: SALTO 22:59:59 → 00:00:00)'
                                        : curLeapState === -1
                                          ? 'SEGUNDO NEGATIVO (-1s: SALTO 23:59:58 → 00:00:00)'
                                          : 'Contagem Normal (sem ajuste bissexto ativo)'}
                            </strong>
                          </span>
                          <span className="text-sky-300">
                            UTC Atual: <strong>{solarResults.utcTimeFormatted || formatUtcHMS(solarParams.referenceDate)}</strong>
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-amber-950/35 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                          <div className="flex flex-wrap items-center gap-4">
                            <span>
                              ☀️ Hora Solar Local (LST Contínua):{' '}
                              <strong className="text-emerald-300 text-xs">{solarResults.lstLocalFormatted}</strong>
                            </span>
                            <span>
                              ☀️ Tempo Solar UTC (TST):{' '}
                              <strong className="text-amber-300 text-xs">{solarResults.tstUtcFormatted}</strong>
                            </span>
                            <span className="text-slate-300">
                              Desvio Solar vs Civil:{' '}
                              <strong className="text-sky-300">
                                {(solarParams.solarLeapShiftMs || 0) >= 0 ? '+' : ''}
                                {Math.round((solarParams.solarLeapShiftMs || 0) / 1000)}s
                              </strong>
                              {(solarParams.solarLeapShiftMs || 0) !== 0 && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateParams({ solarLeapShiftMs: 0 })}
                                  className="ml-2 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[9.5px] text-slate-200 cursor-pointer"
                                  title="Zerar o deslocamento acumulado entre a Hora Solar contínua e o relógio civil"
                                >
                                  Zerar
                                </button>
                              )}
                            </span>
                          </div>
                          <span className="text-[10px] font-sans text-slate-300">
                            A Hora Solar nunca para em :60 nem na Hora Bissexta (avança 1s/s contínuo).
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                          {worldZones.map((wz) => {
                            const effUtcMs =
                              isLeapHourNow && curHourDwell > 0
                                ? curUtcMs + 1 - 3600000 + curHourDwell
                                : curUtcMs;
                            const zDate = new Date(effUtcMs + wz.offset * 3600000);
                            const zDateStr = `${pad2(zDate.getUTCDate())}/${pad2(zDate.getUTCMonth() + 1)}`;
                            const zHms =
                              isLeapHourNow && wz.offset === 0
                                ? `24:${pad2(Math.floor(curHourDwell / 60000) % 60)}:${pad2(Math.floor((curHourDwell % 60000) / 1000))}`
                                : `${pad2(zDate.getUTCHours())}:${pad2(zDate.getUTCMinutes())}:${
                                    isLeapNow ? '60' : pad2(zDate.getUTCSeconds())
                                  }`;
                            return (
                              <div
                                key={wz.label}
                                className={`p-2 rounded-xl border font-mono transition-colors ${
                                  isLeapHourNow
                                    ? 'bg-cyan-950/70 border-cyan-400 text-cyan-100 shadow-md'
                                    : isLeapNow
                                      ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100 shadow-md'
                                      : 'bg-slate-950/80 border-slate-800 text-slate-200'
                                }`}
                              >
                                <div className="text-[10px] font-sans font-semibold text-slate-300 truncate">
                                  {wz.label}
                                </div>
                                <div
                                  className={`text-sm font-black mt-0.5 tabular-nums ${
                                    isLeapHourNow
                                      ? 'text-cyan-300'
                                      : isLeapNow
                                        ? 'text-emerald-300'
                                        : 'text-white'
                                  }`}
                                >
                                  {zHms}
                                </div>
                                <div className="flex items-center justify-between text-[9px] text-slate-400 mt-0.5">
                                  <span>{zDateStr}</span>
                                  <span>{isLeapHourNow ? `${wz.tag} · HB` : wz.tag}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 2. Verificador Interativo de Impacto do Segundo Bissexto de Atraso (+1s) & Sincronismo Solar nos Fusos */}
                <LeapSecondDelayVerifier
                  solarParams={solarParams}
                  solarResults={solarResults}
                  alternativeLeapCalendar={alternativeLeapCalendar}
                  onChangeAlternativeLeapCalendar={onChangeAlternativeLeapCalendar}
                  onUpdateParams={onUpdateParams}
                  onEnsurePlaying={onEnsurePlaying}
                  isPlaying={isPlaying}
                  onTogglePlay={onTogglePlay}
                />

                {/* 3. Nova Regra Prevista (Hora Bissexta) & Eventos Confirmados */}
                <div className="p-5 rounded-xl bg-slate-900 border border-sky-500/40 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                    <div className="space-y-1 max-w-3xl">
                      <h3 className="text-base font-bold text-sky-300 font-mono">
                        Nova Regra Prevista: Hora Bissexta (A partir de 20/05/2027) & Eventos Reais
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        A regra automática de segundo bissexto positivo ou negativo foi removida: um segundo bissexto só é aplicado se realmente existir na data (27 históricos de 1972–2016 ou data oficial confirmada). Pela nova regra prevista da CGPM, aplica-se a <strong className="text-cyan-300">Hora Bissexta (±1h / 3.600s)</strong> somente quando houver uma Hora Bissexta declarada.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onChangeAlternativeLeapCalendar?.((prev) => ({
                          ...prev,
                          leapHourRuleEnabled: !prev.leapHourRuleEnabled,
                        }));
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        alternativeLeapCalendar.leapHourRuleEnabled
                          ? 'bg-sky-400 text-slate-950 border-sky-200'
                          : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'
                      }`}
                    >
                      {alternativeLeapCalendar.leapHourRuleEnabled
                        ? 'Regra da Hora Bissexta: ATIVA'
                        : 'Ativar Regra da Hora Bissexta'}
                    </button>
                  </div>

                  {/* Estado Atual da Hora Bissexta */}
                  <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-200">
                        {alternativeLeapCalendar.scheduledLeapHours.length === 0
                          ? 'Nenhuma Hora Bissexta declarada ou agendada no momento (não aplica).'
                          : `${alternativeLeapCalendar.scheduledLeapHours.length} Hora(s) Bissexta(s) declarada(s) para aplicação:`}
                      </span>
                      <span className="font-mono text-[11px] text-emerald-300">
                        Deslocamento UTC preservado · Hora Solar contínua (1s/s)
                      </span>
                    </div>

                    {/* Agendar / Testar Hora Bissexta apenas quando houver */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                      <div className="md:col-span-3 space-y-1">
                        <label className="text-[11px] font-semibold text-slate-400 block">
                          Data da Hora Bissexta (DD/MM/AAAA)
                        </label>
                        <input
                          type="text"
                          value={leapHourDateInput}
                          onChange={(e) => setLeapHourDateInput(e.target.value)}
                          placeholder="31/12/2099"
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                        />
                      </div>

                      <div className="md:col-span-5 space-y-1">
                        <label className="text-[11px] font-semibold text-slate-400 block">
                          Tipo de Ajuste da Hora Bissexta
                        </label>
                        <select
                          value={leapHourDirectionInput}
                          onChange={(e) => setLeapHourDirectionInput(e.target.value as LeapHourDirection)}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-400 cursor-pointer"
                        >
                          <option value="positive_1h">+1h Atraso Intercalar (23:59:59 → 24:00:00..24:59:59 → 00:00:00)</option>
                          <option value="negative_skip_23h">-1h Adiantamento (22:59:59 → 00:00:00)</option>
                        </select>
                      </div>

                      <div className="md:col-span-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const utcMs = parseDDMMYYYYToUtcLeapHourMs(leapHourDateInput, leapHourDirectionInput);
                            if (utcMs === null) {
                              setLeapRuleFeedback('Data inválida para Hora Bissexta (use DD/MM/AAAA).');
                              return;
                            }
                            const cleanDate = leapHourDateInput.trim();
                            onChangeAlternativeLeapCalendar?.((prev) => {
                              const filtered = prev.scheduledLeapHours.filter((x) => x.dateStr !== cleanDate);
                              return {
                                ...prev,
                                leapHourRuleEnabled: true,
                                scheduledLeapHours: [
                                  ...filtered,
                                  {
                                    id: `lh-${utcMs}`,
                                    dateStr: cleanDate,
                                    utcMs,
                                    direction: leapHourDirectionInput,
                                    label:
                                      leapHourDirectionInput === 'negative_skip_23h'
                                        ? `Hora Bissexta -1h (${cleanDate})`
                                        : `Hora Bissexta +1h (${cleanDate})`,
                                  },
                                ],
                              };
                            });
                            setLeapRuleFeedback(
                              `Hora Bissexta adicionada para ${cleanDate} (${leapHourDirectionInput === 'negative_skip_23h' ? '-1h' : '+1h'}).`
                            );
                          }}
                          className="flex-1 px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          + Agendar Hora Bissexta
                        </button>
                      </div>
                    </div>

                    {alternativeLeapCalendar.scheduledLeapHours.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                        {alternativeLeapCalendar.scheduledLeapHours.map((lh) => (
                          <div
                            key={lh.id}
                            className="p-2.5 rounded-lg bg-slate-900 border border-cyan-500/40 flex items-center justify-between gap-2 text-xs font-mono"
                          >
                            <div>
                              <div className="font-bold text-white">{lh.dateStr}</div>
                              <div className="text-[11px] text-cyan-300">
                                {lh.direction === 'negative_skip_23h'
                                  ? '-1h (22:59:59 → 00:00:00)'
                                  : '+1h (23:59:59 → 24:00:00..24:59:59 → 00:00:00)'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  onChangeAlternativeLeapCalendar?.((prev) => ({
                                    ...prev,
                                    leapHourRuleEnabled: true,
                                  }));
                                  onUpdateParams({
                                    referenceDate: new Date(lh.utcMs - 4000),
                                    gameTimeSpeed: lh.direction === 'positive_1h' ? 60 : 1,
                                    leapSecondDwellMs: 0,
                                    leapHourDwellMs: 0,
                                    solarLeapShiftMs: 0,
                                  });
                                  onEnsurePlaying?.();
                                }}
                                className="px-2.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 text-[11px] font-bold cursor-pointer"
                              >
                                ▶ Testar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeAlternativeLeapCalendar?.((prev) => ({
                                    ...prev,
                                    scheduledLeapHours: prev.scheduledLeapHours.filter((x) => x.id !== lh.id),
                                  }))
                                }
                                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-rose-300 text-[11px] font-bold cursor-pointer"
                              >
                                Remover
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Datas Reais Confirmadas de Segundo Bissexto (opcional — vazio por padrão) */}
                  <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-200">
                        Segundos Bissextos Adicionais (somente se realmente declarado em uma data específica)
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          value={customLeapDateAddInput}
                          onChange={(e) => setCustomLeapDateAddInput(e.target.value)}
                          placeholder="DD/MM/AAAA"
                          className="w-28 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] font-mono text-white"
                        />
                        <select
                          value={customLeapDirInput}
                          onChange={(e) => setCustomLeapDirInput(e.target.value as LeapSecondDirection)}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] font-mono text-white cursor-pointer"
                        >
                          <option value="positive_60">+1s (:60)</option>
                          <option value="negative_skip_59">-1s (pular :59)</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const ms = parseDDMMYYYYToUtcLeapMs(customLeapDateAddInput);
                            if (ms === null) {
                              setLeapRuleFeedback('Data inválida (use DD/MM/AAAA).');
                              return;
                            }
                            const clean = customLeapDateAddInput.trim();
                            onChangeAlternativeLeapCalendar?.((prev) => {
                              const filtered = prev.customDates.filter((d) => d.utcMs !== ms);
                              return {
                                ...prev,
                                alternativeCalendarEnabled: true,
                                customDates: [
                                  ...filtered,
                                  {
                                    id: `confirmed-${ms}`,
                                    dateStr: clean,
                                    utcMs: ms,
                                    direction: customLeapDirInput,
                                    label: `Confirmado (${clean} · ${customLeapDirInput === 'negative_skip_59' ? '-1s' : '+1s'})`,
                                  },
                                ],
                              };
                            });
                            setLeapRuleFeedback(`Segundo bissexto confirmado adicionado para ${clean}.`);
                          }}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-semibold text-sky-200 cursor-pointer"
                        >
                          + Confirmar Data
                        </button>
                      </div>
                    </div>

                    {alternativeLeapCalendar.customDates.length === 0 ? (
                      <div className="text-[11px] font-mono text-slate-400">
                        Nenhuma data extra confirmada além dos 27 históricos (1972–2016). Se não houver, não aplica.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {alternativeLeapCalendar.customDates.map((cd) => (
                          <div
                            key={cd.id}
                            className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-slate-900 border border-sky-500/40 text-[11px] font-mono text-sky-200"
                          >
                            <span>
                              {cd.dateStr} ({cd.direction === 'negative_skip_59' ? '-1s' : '+1s'})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onChangeAlternativeLeapCalendar?.((prev) => ({
                                  ...prev,
                                  alternativeCalendarEnabled: true,
                                }));
                                onUpdateParams({
                                  referenceDate: new Date(cd.utcMs - 4000),
                                  gameTimeSpeed: 1,
                                  leapSecondDwellMs: 0,
                                  leapHourDwellMs: 0,
                                  solarLeapShiftMs: 0,
                                });
                                onEnsurePlaying?.();
                              }}
                              className="text-emerald-300 hover:text-emerald-200 font-bold cursor-pointer"
                            >
                              ▶
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onChangeAlternativeLeapCalendar?.((prev) => ({
                                  ...prev,
                                  customDates: prev.customDates.filter((x) => x.id !== cd.id),
                                }))
                              }
                              className="text-rose-300 hover:text-rose-200 font-bold cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {leapRuleFeedback && (
                      <div className="px-3 py-1.5 rounded bg-sky-500/15 border border-sky-400/35 text-[11px] text-sky-200 font-mono">
                        {leapRuleFeedback}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: UNIFIED GOOGLE MAPS PLATFORM, FUSOS & BASE NOAA */}
        {(activeTab === 'maps' || activeTab === 'noaa') && (
          <div className="pointer-events-auto absolute inset-0 z-20 bg-slate-950 flex flex-col">
            <GoogleMapsSolarView
              apiKey={mapsApiKey || ''}
              solarParams={solarParams}
              solarResults={solarResults}
              onUpdateParams={onUpdateParams}
              onClose={() => setActiveTab('sim')}
              initialSelectedNoaaId={selectedLocationId}
              startTerritoryDrawMode={pendingTerritoryDraw}
              onTerritoryDrawModeStarted={() => setPendingTerritoryDraw(false)}
            />
          </div>
        )}

        {/* TAB: GEMINI SOLAR ADVISOR AI */}
        {activeTab === 'ai' && (
          <div className="pointer-events-auto absolute inset-0 z-20 bg-slate-950/95 p-6 overflow-y-auto text-slate-200 space-y-6">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    Gemini Solar Advisor - Inteligência com Busca na Web
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Equipado com busca na web em tempo real (Google Search Grounding) e análise da mecânica celeste.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('sim')}
                  className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md transition-colors"
                >
                  Voltar à Simulação
                </button>
              </div>

              {/* QUICK PROMPT CHIPS */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono text-slate-400">Sugestões rápidas (com busca em tempo real):</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Que horas são em Tóquio segundo o site timeanddate?',
                    'Qual é o fuso horário oficial e horário de verão em Tóquio?',
                    'Qual é a diferença entre o Meio-Dia Solar Verdadeiro e o Meio-Dia Civil?',
                    'Como a inclinação axial de 23.44° gera as quatro estações do ano?',
                    'Qual é a Equação do Tempo no solstício de verão?'
                  ].map((chip) => (
                    <button
                      key={chip}
                      onClick={() => handleAskAi(chip)}
                      className="px-3 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-slate-300 transition-colors text-left"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* INPUT BOX */}
              <div className="flex gap-3">
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAskAi()}
                  placeholder="Ex: Que horas são em Tóquio segundo o site timeanddate? Ou pergunte sobre a luz solar..."
                  className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                />
                <button
                  onClick={() => handleAskAi()}
                  disabled={aiLoading}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {aiLoading ? (
                    <span className="animate-pulse">Consultando...</span>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Enviar
                    </>
                  )}
                </button>
              </div>

              {aiResponse && (
                <div className="p-6 rounded-xl bg-slate-900 border border-amber-500/30 text-sm leading-relaxed text-slate-200 whitespace-pre-wrap font-sans space-y-4">
                  <div>{aiResponse}</div>

                  {aiSources.length > 0 && (
                    <div className="pt-4 border-t border-slate-800 space-y-2">
                      <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5 font-mono">
                        <Globe className="w-3.5 h-3.5" /> Fontes e Citações da Web (Google Search Grounding):
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {aiSources.map((src, i) => (
                          <a
                            key={i}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-sky-300 hover:text-sky-200 hover:border-sky-500/40 text-xs transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span className="truncate max-w-[220px]">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. UNIFIED COLLAPSIBLE BOTTOM DOCK (Modo Cinema / Painel Principal Rolável) */}
      <div className="pointer-events-auto relative z-30 flex flex-col items-center pb-3 px-4 shrink-0">
        {/* Collapse / Expand Toggle Button */}
        <button
          onClick={() => setIsDockCollapsed(!isDockCollapsed)}
          className="px-3 py-1 bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-t border-x border-slate-700 rounded-t-lg text-xs font-medium flex items-center gap-1.5 transition-colors shadow-lg cursor-pointer"
        >
          {isDockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-amber-400" /> Mostrar Painel (Modo Cinema)
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-amber-400" /> Ocultar Painel (Modo Cinema)
            </>
          )}
        </button>

        {!isDockCollapsed && (
          <div className="w-full max-w-5xl max-h-[44vh] overflow-y-auto overscroll-contain p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-slate-200 shadow-2xl backdrop-blur-md space-y-4">
            
            {/* ROW 1: INCLINAÇÃO AXIAL DA TERRA (0° A 90° - PADRÃO TERRA 23.44°) */}
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-amber-500/30 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Orbit className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-emerald-400 font-mono">
                    Inclinação Axial da Terrestre (Tilt de 0° a 90°):
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Padrão Terra = <strong className="text-amber-300">23.44°</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="90"
                    value={solarParams.axialTilt}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(90, parseFloat(e.target.value) || 0));
                      onUpdateParams({ axialTilt: val });
                    }}
                    className="w-20 px-2 py-1 bg-slate-900 border border-emerald-500/40 rounded text-xs font-mono text-emerald-300 text-right font-bold focus:outline-none focus:border-emerald-400"
                  />
                  <span className="text-xs font-mono text-emerald-400">°</span>
                </div>
              </div>

              {/* SLIDER & PRESETS */}
              <div className="flex flex-col md:flex-row items-center gap-4">
                <div className="flex-1 w-full flex items-center gap-3">
                  <span className="text-[10px] font-mono text-slate-400">0°</span>
                  <input
                    type="range"
                    min="0"
                    max="90"
                    step="0.01"
                    value={solarParams.axialTilt}
                    onChange={(e) => onUpdateParams({ axialTilt: parseFloat(e.target.value) || 0 })}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                  <span className="text-[10px] font-mono text-slate-400">90°</span>
                </div>

                {/* PRESET PLANET BUTTONS */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onUpdateParams({ axialTilt: 23.44 })}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors ${
                      solarParams.axialTilt === 23.44
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    🌍 Terra (23.44°)
                  </button>
                  <button
                    onClick={() => onUpdateParams({ axialTilt: 25.19 })}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors ${
                      solarParams.axialTilt === 25.19
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 font-bold'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    🔴 Marte (25.19°)
                  </button>
                  <button
                    onClick={() => onUpdateParams({ axialTilt: 90 })}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors ${
                      solarParams.axialTilt === 90
                        ? 'bg-sky-500/20 text-sky-300 border-sky-500/50 font-bold'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    🪐 Máximo (90.00°)
                  </button>
                  <button
                    onClick={() => onUpdateParams({ axialTilt: 0 })}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors ${
                      solarParams.axialTilt === 0
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    ☀️ Zero (0.00°)
                  </button>
                </div>
              </div>
            </div>

            {/* ROW: ESCOLHA DO LOCAL & DO SISTEMA DE FUSO HORÁRIO */}
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-sky-500/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-bold text-sky-300 font-mono">
                    Escolher o Local & Sistema de Fuso Horário:
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Lat <strong>{solarParams.latitude.toFixed(2)}°</strong>, Lon <strong>{solarParams.longitude.toFixed(2)}°</strong>
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                    Estação Local: <strong className="text-amber-300">{solarResults.seasonInfo.seasonName}</strong>{' '}
                    <span className="text-slate-500">
                      (Norte LAT+: {solarResults.seasonInfo.northHemisphereSeason} · Sul LAT-: {solarResults.seasonInfo.southHemisphereSeason})
                    </span>
                  </span>
                </div>

                {/* Próxima Transição de Estação (UTC -> Hora Local & Dia XX-XX-XXXX) */}
                {Math.abs(solarParams.axialTilt) >= 0.01 && (
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-indigo-950/40 border border-indigo-500/30 text-[11px] font-mono">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-indigo-300 font-bold">
                        ⏳ Próxima Transição ({solarResults.seasonInfo.nextTransition.eventName}):
                      </span>
                      <span className="text-amber-300 font-bold">
                        Inicia {solarResults.seasonInfo.nextTransition.nextSeasonName}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-300">
                        Dia: <strong className="text-white">{solarResults.seasonInfo.nextTransition.transitionLocalDateFormatted}</strong>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-300">
                        Hora Local:{' '}
                        <strong className="text-emerald-300">
                          {solarResults.seasonInfo.nextTransition.transitionLocalTimeFormatted}
                        </strong>{' '}
                        <span className="text-slate-400">
                          (UTC{solarResults.seasonInfo.nextTransition.transitionOffsetHours >= 0 ? '+' : ''}
                          {Number(solarResults.seasonInfo.nextTransition.transitionOffsetHours.toFixed(2))})
                        </span>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 text-[10px]">
                        UTC Base: {solarResults.seasonInfo.nextTransition.transitionUtcFormatted}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateParams({
                          referenceDate: new Date(solarResults.seasonInfo.nextTransition.transitionUtcDate.getTime()),
                        })
                      }
                      className="px-2 py-0.5 rounded bg-indigo-500/30 hover:bg-indigo-500/50 text-indigo-100 font-bold text-[10px] border border-indigo-400/40 cursor-pointer transition-colors"
                    >
                      Ir para Transição
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTimezoneModalTab('systems');
                      setIsTimezoneModalOpen(true);
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                    title="Mudar fuso horário ou escolher sistema de fuso"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-400" /> Mudar Fuso Horário
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimezoneModalTab('all_zones');
                      setIsTimezoneModalOpen(true);
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                    title="Explorar todas as opções de fusos do computador divididas por Cidade e Versão"
                  >
                    <Globe className="w-3.5 h-3.5 text-emerald-400" /> {COMPUTER_TZ_STATS.totalOptions} Fusos por Cidade & Versão
                  </button>
                  <button
                    onClick={() => setActiveTab('maps')}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" /> Procurar no Google Maps & Base NOAA
                  </button>
                </div>

                {/* Pronúncia & Sigla Oficial do Fuso Horário no Local */}
                {(() => {
                  const targetTz =
                    activeSystemMeta.ianaZoneOverride ||
                    historicalInfo?.timeZoneId ||
                    solarParams.timeZoneId ||
                    'UTC';
                  const pron = getTimezonePronunciation(
                    targetTz,
                    historicalInfo?.timezoneAbbrev || `UTC${solarParams.civilTimezoneOffset >= 0 ? '+' : ''}${solarParams.civilTimezoneOffset}`,
                    historicalInfo?.offsetHours ?? solarParams.civilTimezoneOffset,
                    solarParams.referenceDate
                  );
                  return (
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-amber-500/30 text-[11px] font-mono">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold text-[11px] tracking-wide">
                          {pron.abbrev}
                        </span>
                        <span className="text-slate-100 font-semibold">{pron.fullNamePt}</span>
                        <span className="text-slate-600">·</span>
                        <span className="text-amber-300">
                          Pronúncia: <strong className="text-amber-200 font-semibold">{pron.pronunciationGuide}</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakTimezonePronunciation(pron)}
                        className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                        title="Ouvir pronúncia da sigla e do nome do fuso horário"
                      >
                        <Volume2 className="w-3 h-3" /> Ouvir Pronúncia
                      </button>
                    </div>
                  );
                })()}
              </div>

              {/* Sistema de Fuso Horário Buttons (Todos os 14 Sistemas) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
                  <span className="font-bold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-400" /> Todos os Sistemas de Fuso ({ALL_TIMEZONE_SYSTEMS.length}):
                  </span>
                  <div className="flex flex-wrap items-center gap-2 max-w-full">
                    {solarResults.specialClockDisplay && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold text-[10px]">
                        {solarResults.specialClockDisplay}
                      </span>
                    )}
                    {(activeSystemMode === 'noaa_official' ||
                      activeSystemMode === 'custom_own' ||
                      Boolean(activeSystemMeta.ianaZoneOverride)) &&
                      (() => {
                        const targetTz =
                          activeSystemMode === 'custom_own'
                            ? 'CustomOwn'
                            : activeSystemMeta.ianaZoneOverride ||
                              solarResults.historicalTimezoneInfo?.timeZoneId ||
                              solarParams.timeZoneId ||
                              '';
                        const nextDst = findNextDstTransition(
                          targetTz,
                          solarParams.referenceDate,
                          solarParams.customOwnTimezone,
                          { lat: solarParams.latitude, lon: solarParams.longitude }
                        );
                        if (!nextDst.hasTransition) return null;
                        return (
                          <span
                            className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/40 text-indigo-200 text-[10px]"
                            title={`Próxima mudança de Horário de Verão (${targetTz})`}
                          >
                            ⏰ Próx. Mudança DST: <strong>{nextDst.transitionLocalDateFormatted}</strong> {nextDst.transitionLocalTimeFormatted} ({nextDst.directionLabel})
                          </span>
                        );
                      })()}
                    <span className="text-amber-400 font-semibold truncate max-w-[340px]">
                      {solarResults.timezoneSystemDescription}
                    </span>
                  </div>
                </div>

                {/* Category Filter Chips */}
                <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
                  {TIMEZONE_SYSTEM_CATEGORIES.map((cat) => (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setDockTzCategory(cat.id)}
                      className={`px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                        dockTzCategory === cat.id
                          ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                          : 'bg-slate-900/90 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
                  {filteredDockSystems.map((sys) => {
                    const isActive = activeSystemMode === sys.id;
                    return (
                      <button
                        type="button"
                        key={sys.id}
                        onClick={() =>
                          onUpdateParams({
                            timezoneSystemMode: sys.id,
                            ...(sys.id === 'custom_own'
                              ? {
                                  customOwnTimezone:
                                    solarParams.customOwnTimezone || loadStoredCustomTimezoneProfile(),
                                }
                              : {}),
                          })
                        }
                        onDoubleClick={() => {
                          if (sys.id === 'custom_own') {
                            onUpdateParams({
                              timezoneSystemMode: 'custom_own',
                              customOwnTimezone:
                                solarParams.customOwnTimezone || loadStoredCustomTimezoneProfile(),
                            });
                            setIsCustomTimezoneModalOpen(true);
                          }
                        }}
                        title={sys.description}
                        className={`p-1.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all cursor-pointer ${
                          isActive
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm font-bold'
                            : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800'
                        }`}
                      >
                        <span className="text-[11px] flex items-center gap-1 truncate">
                          <span>{sys.icon}</span>
                          <span className="truncate">{sys.shortName}</span>
                        </span>
                        <span className="text-[9px] text-slate-400 font-normal truncate">{sys.badgeHint}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Inline Manual Offset Stepper & Presets when Manual mode is active */}
                {solarParams.timezoneSystemMode === 'manual_custom' && (
                  <div className="mt-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">Offset Manual:</span>
                      <button
                        type="button"
                        onClick={() => onUpdateParams({ civilTimezoneOffset: Math.max(-12, solarParams.civilTimezoneOffset - 1) })}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                      >
                        -1h
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateParams({ civilTimezoneOffset: Math.max(-12, solarParams.civilTimezoneOffset - 0.5) })}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                      >
                        -30m
                      </button>
                      <span className="font-bold text-amber-400 text-xs min-w-[70px] text-center">
                        UTC{solarParams.civilTimezoneOffset >= 0 ? '+' : ''}{solarParams.civilTimezoneOffset}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateParams({ civilTimezoneOffset: Math.min(14, solarParams.civilTimezoneOffset + 0.5) })}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                      >
                        +30m
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateParams({ civilTimezoneOffset: Math.min(14, solarParams.civilTimezoneOffset + 1) })}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                      >
                        +1h
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {[-10, -8, -5, -3, 0, 1, 2, 3, 5.5, 8, 9, 12].map((off) => (
                        <button
                          type="button"
                          key={off}
                          onClick={() => onUpdateParams({ civilTimezoneOffset: off })}
                          className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                            solarParams.civilTimezoneOffset === off
                              ? 'bg-amber-500 text-slate-950 font-bold'
                              : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
                          }`}
                        >
                          {off >= 0 ? `+${off}` : off}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Inline Fuso Próprio por Local Summary, Saved List & Edit Button */}
                {solarParams.timezoneSystemMode === 'custom_own' &&
                  (() => {
                    const activeProfile =
                      solarParams.customOwnTimezone || loadStoredCustomTimezoneProfile();
                    const resCustom = resolveCustomOwnTimezoneOffset(
                      activeProfile,
                      solarParams.referenceDate,
                      { lat: solarParams.latitude, lon: solarParams.longitude }
                    );
                    const savedList = loadSavedCustomProfilesList();
                    const isMatchedHere = resCustom.matchedByCoverage !== false;
                    return (
                      <div className="mt-2 p-2.5 rounded-xl bg-amber-950/25 border border-amber-500/45 space-y-2 text-[11px] font-mono">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            {isMatchedHere ? (
                              <>
                                <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold">
                                  {resCustom.abbrev}
                                </span>
                                <span className="text-white font-bold truncate">
                                  {resCustom.profileName}
                                </span>
                                <span className="text-sky-300 font-bold">
                                  ({formatSecondsShortUtc(resCustom.offsetSeconds)} · UTC
                                  {formatSecondsToUtcHms(resCustom.offsetSeconds)})
                                </span>
                                <span className="text-emerald-300 text-[10px]">
                                  · {resCustom.activeRuleLabel}
                                  {resCustom.coverageSummary ? ` · 📍 ${resCustom.coverageSummary}` : ''}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-amber-500/40 font-bold">
                                  ⚠️ Sem Fuso Próprio aqui
                                </span>
                                <span className="text-slate-300 text-[10px]">
                                  Usando NOAA local ({solarResults.historicalTimezoneInfo?.timezoneAbbrev || 'UTC'}) · Clique ao lado para criar/importar ou definir abrangência!
                                </span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenMapToDrawTerritory(activeProfile)}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/50 font-bold text-[11px] cursor-pointer shadow-sm"
                              title="Abrir Google Maps com o meridiano de 15° e desenhar o território deste Fuso Próprio"
                            >
                              ✍️ Desenhar no Mapa
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsCustomTimezoneModalOpen(true)}
                              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px] cursor-pointer shadow-sm"
                            >
                              ✏️ {isMatchedHere ? 'Editar / Locais' : 'Criar / Editar Fuso'}
                            </button>
                          </div>
                        </div>

                        {savedList.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-amber-500/20 text-[10px]">
                            <span className="text-slate-400">Locais Salvos ({savedList.length}):</span>
                            {savedList.map((item) => {
                              const isActiveItem = isMatchedHere && resCustom.matchedProfileId === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    saveCustomTimezoneProfile(item);
                                    onUpdateParams({
                                      timezoneSystemMode: 'custom_own',
                                      customOwnTimezone: item,
                                      ...(item.coverage && item.coverage.scopeType !== 'global'
                                        ? {
                                            latitude: item.coverage.centerLat,
                                            longitude: item.coverage.centerLon,
                                          }
                                        : {}),
                                    });
                                  }}
                                  className={`px-2 py-0.5 rounded-lg border cursor-pointer transition-colors ${
                                    isActiveItem
                                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400 font-bold'
                                      : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-amber-400'
                                  }`}
                                  title={`Ir para ${item.coverage?.locationName || item.name} e aplicar (${formatCoverageSummary(item.coverage)})`}
                                >
                                  {isActiveItem ? '✅ ' : '📍 '}
                                  {item.initialAbbrev} · {item.coverage?.locationName || item.name}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
              </div>

              {/* Quick Preset Locations */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                <span className="text-slate-400 mr-1">Locais Rápidos:</span>
                {[
                  { name: 'Londres 🇬🇧', lat: 51.5033, lon: -0.1197, id: 'Europe/London' },
                  { name: 'Brasília 🇧🇷', lat: -15.7938, lon: -47.8827, id: 'America/Sao_Paulo' },
                  { name: 'Recife 🇧🇷', lat: -8.0476, lon: -34.8770, id: 'America/Recife' },
                  { name: 'Salvador 🇧🇷', lat: -12.9714, lon: -38.5014, id: 'America/Bahia' },
                  { name: 'Manaus 🇧🇷', lat: -3.1190, lon: -60.0217, id: 'America/Manaus' },
                  { name: 'Rio Branco 🇧🇷', lat: -9.9750, lon: -67.8243, id: 'America/Rio_Branco' },
                  { name: 'Cuiabá 🇧🇷', lat: -15.6014, lon: -56.0979, id: 'America/Cuiaba' },
                  { name: 'Campo Grande 🇧🇷', lat: -20.4697, lon: -54.6201, id: 'America/Campo_Grande' },
                  { name: 'Belém 🇧🇷', lat: -1.4558, lon: -48.5044, id: 'America/Belem' },
                  { name: 'Altamira (Oeste PA) 🇧🇷', lat: -3.2033, lon: -52.2064, id: 'America/Santarem' },
                  { name: 'Palmas / Araguaína 🇧🇷', lat: -10.2491, lon: -48.3243, id: 'America/Araguaina' },
                  { name: 'Havana 🇨🇺', lat: 23.1136, lon: -82.3666, id: 'America/Havana' },
                  { name: 'Nova York 🇺🇸', lat: 40.7128, lon: -74.0060, id: 'America/New_York' },
                  { name: 'Marrocos 🇲🇦', lat: 33.5731, lon: -7.5898, id: 'Africa/Casablanca' },
                  { name: 'Tóquio 🇯🇵', lat: 35.6762, lon: 139.6503, id: 'Asia/Tokyo' },
                  { name: 'Sydney 🇦🇺', lat: -33.8688, lon: 151.2093, id: 'Australia/Sydney' },
                  { name: 'Nova Delhi 🇮🇳', lat: 28.6139, lon: 77.2090, id: 'Asia/Kolkata' },
                  { name: 'Kiritimati 🇰🇮', lat: 1.8721, lon: -157.4278, id: 'Pacific/Kiritimati' },
                ].map((item) => (
                  <button
                    key={item.name}
                    onClick={() => onUpdateParams({ latitude: item.lat, longitude: item.lon, timeZoneId: item.id })}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            {/* ROW 2: PRECISE TEXT INPUT FOR DATE XX/XX/XXXX, TIME XX:XX:XX, AND UTC OFFSET +/- */}
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" /> Entrada Direta por Texto de Data (DD/MM/YYYY), Hora (HH:MM:SS) & Fuso:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDateTimeInputMode('civil_local')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                      dateTimeInputMode === 'civil_local' ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    🌐 Fuso Civil Local
                  </button>
                  <button
                    type="button"
                    onClick={() => setDateTimeInputMode('utc')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                      dateTimeInputMode === 'utc' ? 'bg-sky-400 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    ⏱️ Fuso UTC (Z)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Data (XX/XX/XXXX):</label>
                  <input
                    type="text"
                    value={dateTextInput}
                    onChange={(e) => setDateTextInput(e.target.value)}
                    placeholder="01/01/2027"
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Hora (XX:XX:XX):</label>
                  <input
                    type="text"
                    value={timeTextInput}
                    onChange={(e) => setTimeTextInput(e.target.value)}
                    placeholder="12:00:00"
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Fuso (UTC +/-):</label>
                  <input
                    type="text"
                    value={utcOffsetTextInput}
                    onChange={(e) => setUtcOffsetTextInput(e.target.value)}
                    placeholder="-3.0"
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="pt-4 md:pt-0">
                  <button
                    onClick={handleApplyCustomTextDateTime}
                    className="w-full py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Aplicar Data, Hora & UTC
                  </button>
                </div>
              </div>
            </div>

            {/* ROW 3: 360 DEGREE CAMERA CONTROL PRESETS (PANORÂMICA ELEVADA + EXATAMENTE NO CHÃO) */}
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-2.5">
              {/* Sub-row 1: Câmera 360° Elevada / Panorâmica */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 pb-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 font-mono mr-1">
                    <Camera className="w-3.5 h-3.5 text-sky-400" /> Câmera:
                  </span>
                  <button
                    onClick={() => onChangeCameraPreset('free360')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 ${
                      cameraPreset === 'free360' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    🔄 Órbita
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeViewMode('landscape');
                      onChangeCameraPreset(cameraPreset === 'drone' ? 'free360' : 'drone');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                      viewMode === 'landscape' && cameraPreset === 'drone'
                        ? 'bg-sky-500 text-slate-950 font-bold'
                        : 'bg-slate-900 text-sky-300 hover:bg-slate-800 border border-sky-500/40'
                    }`}
                    title="Voar com a Câmera como um Drone FPV 6-DoF em qualquer cenário (WASD + Espaço/C + Mouse/Touch)"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Drone na Câmera
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeViewMode('landscape');
                      if (
                        sceneTheme !== 'default' &&
                        sceneTheme !== 'city_cars' &&
                        sceneTheme !== 'city_people' &&
                        sceneTheme !== 'city_real' &&
                        sceneTheme !== 'farm' &&
                        sceneTheme !== 'solar_time' &&
                        sceneTheme !== 'geo_local' &&
                        sceneTheme !== 'stonehenge'
                      ) {
                        onChangeSceneTheme('default');
                      }
                      onChangeCameraPreset(cameraPreset === 'person' ? 'free360' : 'person');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                      viewMode === 'landscape' &&
                      (sceneTheme === 'default' || sceneTheme === 'city_cars' || sceneTheme === 'city_people' || sceneTheme === 'city_real' || sceneTheme === 'farm' || sceneTheme === 'solar_time' || sceneTheme === 'geo_local' || sceneTheme === 'stonehenge') &&
                      cameraPreset === 'person'
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'bg-slate-900 text-emerald-300 hover:bg-slate-800 border border-emerald-500/40'
                    }`}
                    title="Explorar livremente usando W, A, S, D, Touch/Mouse e entrar em casas/imóveis (Padrão, Local Geográfico, Hora Solar, Stonehenge, Cidade Real, Cidade De Carros, Cidade De Pessoas ou Fazenda)"
                  >
                    <Footprints className="w-3.5 h-3.5" /> Modo Pessoa (WASD)
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('zenith')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 ${
                      cameraPreset === 'zenith' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    🔝 Zênite
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('north')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'north' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Norte (0°)"
                  >
                    ⬆️ N
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('northeast')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'northeast' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Nordeste (45°)"
                  >
                    ↗️ NE
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('east')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'east' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Leste (90°)"
                  >
                    ➡️ L
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('southeast')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'southeast' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Sudeste (135°)"
                  >
                    ↘️ SE
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('south')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'south' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Sul (180°)"
                  >
                    ⬇️ S
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('southwest')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'southwest' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Sudoeste (225°)"
                  >
                    ↙️ SO
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('west')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'west' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Oeste (270°)"
                  >
                    ⬅️ O
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('northwest')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'northwest' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Noroeste (315°)"
                  >
                    ↖️ NO
                  </button>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono rounded-md border ${
                      viewMode === 'landscape' && cameraPreset === 'drone'
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                        : viewMode === 'landscape' &&
                          (sceneTheme === 'default' || sceneTheme === 'city_cars' || sceneTheme === 'city_people' || sceneTheme === 'city_real' || sceneTheme === 'farm' || sceneTheme === 'solar_time' || sceneTheme === 'geo_local' || sceneTheme === 'stonehenge') &&
                          cameraPreset === 'person'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : cameraPreset === 'free360'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                            : 'bg-slate-900 text-slate-400 border-slate-700'
                    }`}
                  >
                    {viewMode === 'landscape' && cameraPreset === 'drone'
                      ? 'Movimento: Drone na Câmera (FPV)'
                      : viewMode === 'landscape' &&
                        (sceneTheme === 'default' || sceneTheme === 'city_cars' || sceneTheme === 'city_people' || sceneTheme === 'city_real' || sceneTheme === 'farm' || sceneTheme === 'solar_time' || sceneTheme === 'geo_local' || sceneTheme === 'stonehenge') &&
                        cameraPreset === 'person'
                        ? 'Movimento: Modo Pessoa / Veículo'
                        : cameraPreset === 'free360'
                          ? 'Movimento: Órbita Livre'
                          : 'Câmera Fixa (Movimento bloqueado)'}
                  </span>
                </div>

                {/* View Mode, Scenario Selector (Padrão / Cidade Real / Cidade De Carros / Cidade De Pessoas / Fazenda / Globo) */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSceneTheme('default');
                        onChangeViewMode('landscape');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'landscape' && sceneTheme === 'default'
                          ? 'bg-slate-800 text-amber-400 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Cenário Padrão com Relógio de Sol e Árvores sobre Horizonte da Terra"
                    >
                      <Trees className="w-3.5 h-3.5" /> Padrão
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSceneTheme('city_real');
                        onChangeViewMode('landscape');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'landscape' && sceneTheme === 'city_real'
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Cidade Real: Qualquer cidade do mundo adaptada em 3D com subida em prédios, Drone, Avião e Carro"
                    >
                      <Building2 className="w-3.5 h-3.5" /> Cidade Real
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSceneTheme('city_cars');
                        onChangeViewMode('landscape');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'landscape' && sceneTheme === 'city_cars'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Cidade De Carros: Avenidas de 4 faixas, 18 carros, semáforos, postes ≤ -3° e arranha-céus ≤ -4,5°"
                    >
                      <Car className="w-3.5 h-3.5" /> Cidade De Carros
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSceneTheme('city_people');
                        onChangeViewMode('landscape');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'landscape' && sceneTheme === 'city_people'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Cidade De Pessoas: Calçadões amplos, cafés, bancos, árvores, pessoas andando e iluminação noturna"
                    >
                      <Users className="w-3.5 h-3.5" /> Cidade De Pessoas
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSceneTheme('farm');
                        onChangeViewMode('landscape');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'landscape' && sceneTheme === 'farm'
                          ? 'bg-lime-500/20 text-lime-300 border border-lime-500/40 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Fazenda: Celeiro, Silo, Catavento, Trator, Vacas, Postes ≤ -3° e Casas/Celeiro ≤ -4,5°"
                    >
                      <Tractor className="w-3.5 h-3.5" /> Fazenda
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSceneTheme('solar_time');
                        onChangeViewMode('landscape');
                        if (cameraPreset !== 'free360' && cameraPreset !== 'zenith' && cameraPreset !== 'drone' && cameraPreset !== 'person') {
                          onChangeCameraPreset('free360');
                        }
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'landscape' && sceneTheme === 'solar_time'
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Hora Solar: Relógio Solar de Chão 24h por Sombra (12:00 cima / 00:00 baixo) e Versões de Parede 100% Em Pé (90°), Inclinada (67,5°) e Inclinada (45°) com rotação 0°–360°"
                    >
                      <Clock className="w-3.5 h-3.5" /> Hora Solar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSceneTheme('geo_local');
                        onChangeViewMode('landscape');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'landscape' && sceneTheme === 'geo_local'
                          ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Local Geográfico: 80 formações geográficas reais em 3D com casas e moradias típicas + Modo Automático pela coordenada atual"
                    >
                      <Mountain className="w-3.5 h-3.5" /> Local Geográfico
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSceneTheme('stonehenge');
                        onChangeViewMode('landscape');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'landscape' && sceneTheme === 'stonehenge'
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Stonehenge 3D: Alinhamento de Solstícios/Equinócios com inclinação de terreno, JSON 3D, rituais por país e festival de 36h (18:00 D-1 às 06:00 D+1)"
                    >
                      <Compass className="w-3.5 h-3.5" /> Stonehenge
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeViewMode('globe');
                        if (cameraPreset === 'person') {
                          onChangeCameraPreset('free360');
                        }
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'globe' ? 'bg-slate-800 text-sky-400 font-bold' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" /> Globo
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleVectors}
                    className={`px-2.5 py-1 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                      showVectors
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-slate-950 text-slate-400 border-slate-800'
                    }`}
                  >
                    Raio Solar 3D
                  </button>
                </div>
              </div>

              {/* LOCAL GEOGRÁFICO (80 FORMAÇÕES + MODO AUTOMÁTICO + CASAS & MORADIAS) */}
              {viewMode === 'landscape' && sceneTheme === 'geo_local' && (() => {
                const currentId = resolvedGeoInfo?.featureId || 'praias';
                const activeMeta = getGeoFeatureMeta(currentId);
                const queryLower = geoSearchQuery.trim().toLowerCase();
                const filteredFeatures = ALL_GEO_FEATURES.filter((feat) => {
                  const matchesCat = geoCategoryTab === 'all' || feat.category === geoCategoryTab;
                  const matchesQuery =
                    !queryLower ||
                    feat.name.toLowerCase().includes(queryLower) ||
                    feat.examplePlace.toLowerCase().includes(queryLower) ||
                    feat.houseStyleLabel.toLowerCase().includes(queryLower) ||
                    feat.categoryLabel.toLowerCase().includes(queryLower);
                  return matchesCat && matchesQuery;
                });

                return (
                  <div className="p-3 rounded-xl bg-slate-900/95 border border-cyan-500/40 space-y-2.5 text-[11px] font-mono">
                    {/* Header bar: Active Geo Landform + Auto mode toggle + Modo Pessoa */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-lg">{activeMeta.icon}</span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-cyan-300 text-xs">
                              Local Geográfico: {activeMeta.name}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 text-[10px]">
                              {activeMeta.categoryLabel}
                            </span>
                            {geoFeatureMode === 'auto' && (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold">
                                {resolvedGeoInfo?.source === 'osm-live'
                                  ? '🌐 Automático (OSM Real)'
                                  : '🧭 Automático (Modelo Geográfico)'}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            🏠 {activeMeta.houseStyleLabel} · 📍 Ex: {activeMeta.examplePlace}
                            {resolvedGeoInfo?.reason ? ` · ${resolvedGeoInfo.reason}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onChangeGeoFeatureMode?.('auto')}
                          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors ${
                            geoFeatureMode === 'auto'
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-slate-950 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/20'
                          }`}
                          title="Detecta automaticamente o relevo/bioma real 100% compatível com a latitude e longitude atuais"
                        >
                          🤖 Automático (Coordenada Atual)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateParams({
                              latitude: activeMeta.representativeLat,
                              longitude: activeMeta.representativeLon,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 font-bold cursor-pointer transition-colors"
                          title={`Mover Sol, Fuso NOAA e Clima para ${activeMeta.examplePlace}`}
                        >
                          🌍 Ir para {activeMeta.examplePlace.split('/')[0].trim()}
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeCameraPreset(cameraPreset === 'person' ? 'free360' : 'person')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors ${
                            cameraPreset === 'person'
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                          }`}
                        >
                          <Footprints className="w-3 h-3" />
                          {cameraPreset === 'person' ? 'Modo Pessoa ATIVO' : 'Caminhar no Local (WASD)'}
                        </button>
                      </div>
                    </div>

                    {/* Search + Category Filter Tabs */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/80">
                      <div className="relative flex-1 min-w-[190px]">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={geoSearchQuery}
                          onChange={(e) => setGeoSearchQuery(e.target.value)}
                          placeholder="Buscar entre os 80 locais geográficos (ex: Fiordes, Pantanal, Atóis, Salar, Grutas...)"
                          className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-500 text-[11px] focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setGeoCategoryTab('all')}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                            geoCategoryTab === 'all'
                              ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          Todos (80)
                        </button>
                        {GEO_FEATURE_CATEGORIES.map((cat) => {
                          const catCount = ALL_GEO_FEATURES.filter((f) => f.category === cat.id).length;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setGeoCategoryTab(cat.id)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                                geoCategoryTab === cat.id
                                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
                                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                              }`}
                            >
                              {cat.icon} {cat.shortLabel} ({catCount})
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Grid of 80 Geographic Landforms */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5 max-h-44 overflow-y-auto pr-1">
                      {filteredFeatures.map((feat) => {
                        const isSelected = currentId === feat.id;
                        return (
                          <button
                            key={feat.id}
                            type="button"
                            onClick={() => onChangeGeoFeatureMode?.(feat.id)}
                            className={`text-left px-2 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-sm'
                                : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:bg-slate-800/70'
                            }`}
                            title={`${feat.description} · Casas: ${feat.houseStyleLabel}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-[11px] truncate">
                                {feat.icon} {feat.name}
                              </span>
                            </div>
                            <div className="text-[9px] text-slate-400 truncate mt-0.5">
                              🏠 {feat.houseStyleLabel}
                            </div>
                          </button>
                        );
                      })}
                      {filteredFeatures.length === 0 && (
                        <div className="col-span-full text-center py-3 text-slate-500 text-[11px]">
                          Nenhum local geográfico encontrado para "{geoSearchQuery}".
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* CIDADE REAL CONTROLS (SEARCH ANY WORLD CITY + CLIMB / DRONE / PLANE / CAR) */}
              {viewMode === 'landscape' && sceneTheme === 'city_real' && (
                <div className="p-3 rounded-xl bg-slate-900/95 border border-sky-500/40 space-y-2.5 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Building2 className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="font-bold text-sky-300">
                        Cidade Real 3D: {realCityData?.cityName || 'Carregando...'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 text-[10px]">
                        {realCityData?.source === 'osm'
                          ? `OSM Real (${realCityData.buildings.length} prédios · ${realCityData.roads.length} vias)`
                          : `Adaptada (${realCityData?.buildings.length ?? 0} prédios)`}
                      </span>
                      {realCityLoading && (
                        <span className="inline-flex items-center gap-1 text-amber-300 text-[10px]">
                          <Loader2 className="w-3 h-3 animate-spin" /> Adaptando cidade...
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-bold ${
                          solarResults.solarAltitudeDeg <= -3.0
                            ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <Lightbulb className="w-3 h-3" />
                        Postes ≤ -3°: {solarResults.solarAltitudeDeg <= -3.0 ? 'ON' : 'OFF'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-bold ${
                          solarResults.solarAltitudeDeg <= -4.5
                            ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <Building2 className="w-3 h-3" />
                        Prédios ≤ -4,5°: {solarResults.solarAltitudeDeg <= -4.5 ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  </div>

                  {/* World City Search + Sync Current Coordinates */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex-1 min-w-[220px] flex items-center gap-1.5">
                      <input
                        type="text"
                        value={realCityQuery}
                        onChange={(e) => setRealCityQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearchRealCity()}
                        placeholder="Digite qualquer cidade do mundo (ex: Tóquio, Paris, Havana, NY)..."
                        className="flex-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                      />
                      <button
                        type="button"
                        onClick={handleSearchRealCity}
                        disabled={realCitySearching}
                        className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {realCitySearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                        Adaptar Cidade
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onLoadRealCity?.(
                          solarParams.latitude,
                          solarParams.longitude,
                          `Lat ${solarParams.latitude.toFixed(2)}°, Lon ${solarParams.longitude.toFixed(2)}°`,
                          'Mundo',
                          false
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-[10px] cursor-pointer"
                      title="Adaptar a Cidade Real para as coordenadas atuais selecionadas"
                    >
                      📍 Usar Coordenada Atual
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onLoadRealCity?.(40.4169, -3.7038, 'Puerta del Sol (Madri)', 'Espanha', true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                      title="Atalho rápido para carregar a Puerta del Sol em Madri instantaneamente"
                    >
                      ☀️ Puerta del Sol (Madri)
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsRealCityGlobalMapOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                      title="Abrir o Mapa Global Interativo com o mundo todo, terminador solar e voo instantâneo direto na Cidade Real"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      🗺️ Mapa Global (Mundo Todo)
                    </button>
                  </div>

                  {/* Disambiguation dropdown if multiple city results match */}
                  {realCityResults.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg bg-slate-950 border border-sky-500/40">
                      <span className="text-[10px] text-sky-300 font-bold mr-1">Resultados:</span>
                      {realCityResults.slice(0, 6).map((c, idx) => (
                        <div key={`${c.lat}_${c.lng}_${idx}`} className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadRealCity?.(c.lat, c.lng, c.name, c.country, true);
                              setRealCityResults([]);
                            }}
                            className="px-2 py-0.5 rounded-l bg-slate-900 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-400 text-slate-200 text-[10px] cursor-pointer"
                            title="Abrir cidade instantaneamente"
                          >
                            {c.displayName}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStartGlobalPlaneFlight?.(c.lat, c.lng, c.name, c.country);
                              setRealCityResults([]);
                            }}
                            className="px-1.5 py-0.5 rounded-r bg-indigo-500/25 hover:bg-indigo-500/45 border border-indigo-500/50 text-indigo-200 text-[10px] font-bold cursor-pointer"
                            title={`Viajar de avião para ${c.name} em segundos`}
                          >
                            ✈️ Voar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Region Filter + Quick World City Chips (Click to load or Fly by Airplane) */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] text-slate-400 mr-1">Destinos ({WORLD_CITY_PRESETS.length} globais):</span>
                        {(
                          [
                            'Todos',
                            'Brasil',
                            'Américas',
                            'Europa',
                            'África & Oriente',
                            'Ásia',
                            'Oceania',
                          ] as const
                        ).map((reg) => (
                          <button
                            key={`dock_reg_${reg}`}
                            type="button"
                            onClick={() => setRealCityRegionFilter(reg)}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                              realCityRegionFilter === reg
                                ? 'bg-sky-500 text-slate-950 border-sky-300'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                            }`}
                          >
                            {reg}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsRealCityGlobalMapOpen(true)}
                        className="px-2 py-0.5 rounded bg-slate-950 hover:bg-slate-800 border border-sky-500/40 text-sky-300 text-[10px] font-bold cursor-pointer"
                      >
                        🌍 Ver Tudo no Mapa
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 max-h-20 overflow-y-auto pr-1">
                      {(realCityRegionFilter === 'Todos'
                        ? WORLD_CITY_PRESETS.slice(0, 22)
                        : WORLD_CITY_PRESETS.filter((c) => c.region === realCityRegionFilter)
                      ).map((c) => {
                        const distKm = Math.round(
                          haversineDistanceKm(solarParams.latitude, solarParams.longitude, c.lat, c.lng)
                        );
                        return (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() =>
                              realCityVehicleMode === 'plane'
                                ? onStartGlobalPlaneFlight?.(c.lat, c.lng, c.name, c.country)
                                : onLoadRealCity?.(c.lat, c.lng, c.name, c.country, true)
                            }
                            className={`px-2 py-0.5 rounded text-[10px] border cursor-pointer transition-colors ${
                              realCityData?.cityName === c.name
                                ? 'bg-sky-500/20 text-sky-200 border-sky-400 font-bold'
                                : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                            }`}
                            title={
                              realCityVehicleMode === 'plane'
                                ? `Viajar de avião para ${c.displayName} (${distKm.toLocaleString('pt-BR')} km) em ${formatFlightDuration(planeFlightDurationSec)}`
                                : `Adaptar Cidade Real para ${c.displayName} (${distKm.toLocaleString('pt-BR')} km)`
                            }
                          >
                            {realCityVehicleMode === 'plane' ? `✈️ ${c.name}` : c.name}
                            {distKm > 10 && (
                              <span className="text-slate-500 ml-1">{distKm.toLocaleString('pt-BR')} km</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Exploration / Vehicles Switcher: Subir Prédios, Levantar Drone, Pilotar Avião, Dirigir Carro */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-400 font-bold text-[10px]">Explorar Cidade Real:</span>
                      <button
                        type="button"
                        onClick={() => onChangeRealCityVehicleMode?.('walk')}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                          cameraPreset === 'person' && realCityVehicleMode === 'walk'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-950 text-emerald-300 border-emerald-500/40 hover:bg-slate-800'
                        }`}
                      >
                        <Footprints className="w-3.5 h-3.5" /> A Pé / Subir Prédios
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeRealCityVehicleMode?.('drone')}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                          cameraPreset === 'person' && realCityVehicleMode === 'drone'
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-slate-950 text-sky-300 border-sky-500/40 hover:bg-slate-800'
                        }`}
                      >
                        <Navigation className="w-3.5 h-3.5" /> Levantar Drone
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeRealCityVehicleMode?.('plane')}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                          cameraPreset === 'person' && realCityVehicleMode === 'plane'
                            ? 'bg-indigo-500 text-white border-indigo-400'
                            : 'bg-slate-950 text-indigo-300 border-indigo-500/40 hover:bg-slate-800'
                        }`}
                      >
                        <Plane className="w-3.5 h-3.5" /> Avião
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeRealCityVehicleMode?.('car')}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                          cameraPreset === 'person' && realCityVehicleMode === 'car'
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-950 text-amber-300 border-amber-500/40 hover:bg-slate-800'
                        }`}
                      >
                        <Car className="w-3.5 h-3.5" /> Dirigir Carro
                      </button>
                    </div>

                    {cameraPreset === 'person' && realCityVehicleMode === 'walk' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (realCityActionRef?.current) {
                            realCityActionRef.current.action = 'climb_nearest';
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 font-bold text-[10px] cursor-pointer"
                      >
                        🪜 Subir Prédio Próximo ({realCityTelemetry?.nearestBuildingHeight ?? 15}m)
                      </button>
                    )}
                  </div>

                  {/* Grupo de Controle: Controle do Estúdio TV (Dropdown + Descrições + Câmeras Rodeando + Reportagem Própria com Imagem) */}
                  <div
                    className="p-2.5 rounded-xl bg-slate-950/90 border border-amber-500/45 space-y-2.5"
                    role="group"
                    aria-label="Controle do Estúdio TV"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <h4 className="text-[11.5px] font-bold text-amber-300 tracking-tight">
                          Controle do Estúdio TV
                        </h4>
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-200 font-mono text-[9.5px] font-bold">
                          NO AR · Prédio Norte 0° · #{realCityTvViewSeq}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onFocusRealCityTv?.()}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer transition-colors ${
                          enteredBuildingTarget && buildingInteriorTelemetry?.archetype === 'tv_studio' && realCityTvCameraIndex === -1
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border-amber-400/60'
                        }`}
                        title="Entrar diretamente no Estúdio de TV dentro do prédio (virado para o Norte)"
                      >
                        🏢 Entrar no Estúdio TV
                      </button>
                    </div>

                    {/* Dropdown para alternar realCityTvContentMode + Breve Descrição de Cada Modo */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
                      <div className="md:col-span-5 space-y-1">
                        <label
                          htmlFor="realCityTvContentModeSelect"
                          className="block text-[10px] font-semibold text-slate-300"
                        >
                          Conteúdo da TV do Estúdio (`realCityTvContentMode`):
                        </label>
                        <select
                          id="realCityTvContentModeSelect"
                          value={realCityTvContentMode}
                          onChange={(e) =>
                            onChangeRealCityTvContentMode?.(e.target.value as RealCityTvContentMode)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-amber-500/50 text-xs font-bold text-amber-200 focus:outline-none focus:border-amber-400 cursor-pointer"
                        >
                          <option value="weather">🌤️ Previsão do Tempo</option>
                          <option value="report">🎙️ Reportagem</option>
                          <option value="work">💼 Trabalho</option>
                        </select>
                      </div>

                      <div className="md:col-span-7 grid grid-cols-1 gap-1 text-[10px]">
                        {(
                          [
                            {
                              id: 'weather',
                              title: 'Previsão do Tempo',
                              desc: 'Exibe temperatura real, clima, umidade, vento, altura solar e radar Norte no telão do estúdio.',
                            },
                            {
                              id: 'report',
                              title: 'Reportagem',
                              desc: 'Transmite reportagens ao vivo da Cidade Real ou a sua própria matéria personalizada com foto e manchete.',
                            },
                            {
                              id: 'work',
                              title: 'Trabalho',
                              desc: 'Mostra painel operacional da redação, teleprompter, câmeras externas conectadas e edição.',
                            },
                          ] as Array<{ id: RealCityTvContentMode; title: string; desc: string }>
                        ).map((modeInfo) => {
                          const isActive = realCityTvContentMode === modeInfo.id;
                          return (
                            <div
                              key={`tv_desc_${modeInfo.id}`}
                              className={`px-2 py-1 rounded border transition-colors ${
                                isActive
                                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                                  : 'bg-slate-900/60 border-slate-800 text-slate-400'
                              }`}
                            >
                              <strong className={isActive ? 'text-amber-300' : 'text-slate-300'}>
                                {modeInfo.title}:
                              </strong>{' '}
                              {modeInfo.desc}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Câmeras da Cidade Aqui Rodeando a Cidade (8 Pontos 360°) */}
                    {realCityTvCameras.length > 0 && (
                      <div className="pt-2 border-t border-slate-800/90 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                          <span className="font-bold text-sky-300">
                            🎥 Câmeras da Cidade (Rodeando a Cidade 360°):
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleRealCityTvCameraSurround?.()}
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                realCityTvCameraSurround
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                              }`}
                              title="Ativa ou pausa a órbita automática rodeando a Cidade Real ao selecionar uma câmera externa"
                            >
                              {realCityTvCameraSurround ? '🔄 Rodeando Cidade 360°: ON' : '⏸️ Câmera Fixa'}
                            </button>
                            {realCityTvCameraIndex >= 0 && (
                              <button
                                type="button"
                                onClick={() => onFocusRealCityTv?.()}
                                className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 font-bold cursor-pointer"
                              >
                                ↩ Voltar ao Estúdio
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                          {realCityTvCameras.map((cam, idx) => {
                            const activeCam = realCityTvCameraIndex === idx;
                            return (
                              <button
                                key={cam.id}
                                type="button"
                                onClick={() => onSelectRealCityTvCamera?.(idx)}
                                className={`px-2 py-1 rounded text-[10px] font-semibold border text-left truncate cursor-pointer transition-colors ${
                                  activeCam
                                    ? 'bg-sky-500 text-slate-950 border-sky-300 font-bold'
                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                                }`}
                                title={`Ir para ${cam.label} (${cam.zone}) rodeando a cidade`}
                              >
                                📷 {cam.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Criar Própria Reportagem Com Imagem, Manchete, Repórter & Tarja Ao Vivo */}
                    {realCityTvCustomReport && onChangeRealCityTvCustomReport && (
                      <div className="pt-2 border-t border-slate-800/90 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10.5px] font-bold text-rose-300">
                            🎙️ Fazer Minha Própria Reportagem (Com Imagem &amp; Texto na TV)
                          </span>
                          <div className="flex items-center gap-1.5">
                            {realCityTvCustomReport.enabled && (
                              <button
                                type="button"
                                onClick={() => onChangeRealCityTvCustomReport({ enabled: false })}
                                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] text-slate-300 cursor-pointer"
                              >
                                Usar Padrão
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                onChangeRealCityTvCustomReport({ enabled: true });
                                onChangeRealCityTvContentMode?.('report');
                              }}
                              className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                realCityTvCustomReport.enabled && realCityTvContentMode === 'report'
                                  ? 'bg-rose-500 text-white border-rose-300'
                                  : 'bg-rose-500/25 hover:bg-rose-500/40 text-rose-200 border-rose-400/60'
                              }`}
                            >
                              📺 Transmitir Minha Reportagem na TV
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                          {/* Inputs Textuais */}
                          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                            <input
                              type="text"
                              value={realCityTvCustomReport.headline}
                              onChange={(e) =>
                                onChangeRealCityTvCustomReport({ headline: e.target.value, enabled: true })
                              }
                              placeholder="Manchete da reportagem..."
                              className="sm:col-span-2 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white font-semibold focus:outline-none focus:border-rose-400"
                            />
                            <input
                              type="text"
                              value={realCityTvCustomReport.reporterName}
                              onChange={(e) =>
                                onChangeRealCityTvCustomReport({ reporterName: e.target.value, enabled: true })
                              }
                              placeholder="Nome do repórter..."
                              className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-rose-400"
                            />
                            <input
                              type="text"
                              value={realCityTvCustomReport.locationTag}
                              onChange={(e) =>
                                onChangeRealCityTvCustomReport({ locationTag: e.target.value, enabled: true })
                              }
                              placeholder="Local ao vivo (ex: Avenida Central)..."
                              className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-rose-400"
                            />
                            <input
                              type="text"
                              value={realCityTvCustomReport.imageCaption}
                              onChange={(e) =>
                                onChangeRealCityTvCustomReport({ imageCaption: e.target.value, enabled: true })
                              }
                              placeholder="Texto / resumo da matéria..."
                              className="sm:col-span-2 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-rose-400"
                            />
                            <input
                              type="text"
                              value={realCityTvCustomReport.tickerText}
                              onChange={(e) =>
                                onChangeRealCityTvCustomReport({ tickerText: e.target.value, enabled: true })
                              }
                              placeholder="Tarja de rodapé (Plantão Ao Vivo)..."
                              className="sm:col-span-2 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-amber-200 font-mono focus:outline-none focus:border-amber-400"
                            />
                          </div>

                          {/* Upload ou Captura de Imagem + Preview */}
                          <div className="md:col-span-4 flex flex-col justify-between gap-1.5 bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                            <div className="relative h-20 rounded bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center">
                              {realCityTvCustomReport.imageDataUrl ? (
                                <>
                                  <img
                                    src={realCityTvCustomReport.imageDataUrl}
                                    alt="Preview da Reportagem"
                                    className="w-full h-full object-cover"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onChangeRealCityTvCustomReport({ imageDataUrl: null })
                                    }
                                    className="absolute top-1 right-1 p-0.5 rounded bg-slate-950/85 text-rose-300 hover:text-white border border-slate-700 cursor-pointer"
                                    title="Remover imagem"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </>
                              ) : (
                                <span className="text-[9.5px] text-slate-500 text-center px-2">
                                  Nenhuma imagem anexada ainda
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1">
                              <label className="flex-1 px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-[9.5px] font-bold text-center cursor-pointer flex items-center justify-center gap-1">
                                <Upload className="w-3 h-3 shrink-0" />
                                <span>Enviar Foto</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!file) return;
                                    const reader = new FileReader();
                                    reader.onload = () => {
                                      const dataUrl = String(reader.result || '');
                                      if (dataUrl) {
                                        onChangeRealCityTvCustomReport({
                                          imageDataUrl: dataUrl,
                                          enabled: true,
                                        });
                                        onChangeRealCityTvContentMode?.('report');
                                      }
                                    };
                                    reader.readAsDataURL(file);
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const snap = onCaptureTvReportPhoto?.();
                                  if (snap) {
                                    onChangeRealCityTvCustomReport({
                                      imageDataUrl: snap,
                                      enabled: true,
                                    });
                                    onChangeRealCityTvContentMode?.('report');
                                  }
                                }}
                                className="flex-1 px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[9.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                title="Fotografar a câmera 3D atual da cidade direto para a sua reportagem"
                              >
                                <Camera className="w-3 h-3 shrink-0" />
                                <span>Capturar 3D</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {realCityVehicleMode === 'plane' && (
                    <div className="space-y-2 pt-1.5 border-t border-slate-800/80">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/35">
                        <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          Horário do Voo (Padrão Aviação Zulu):
                        </span>
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          <strong className="text-white tabular-nums">
                            {formatUtcHMS(solarParams.referenceDate)} UTC+0 (Z)
                          </strong>
                          <span className="text-slate-400 text-[10px]">
                            {formatUtcDateShort(solarParams.referenceDate)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Plane className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          <span className="text-[11px] font-bold text-indigo-300">
                            Altura Máxima do Avião (máx. 11 km):
                          </span>
                          <span className="text-[11px] font-mono text-amber-300 font-bold">
                            {planeMaxAltitudeM >= 1000
                              ? `${(planeMaxAltitudeM / 1000).toFixed(2).replace('.', ',')} km (${planeMaxAltitudeM.toLocaleString('pt-BR')} m)`
                              : `${planeMaxAltitudeM} m`}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px] justify-end">
                          <input
                            type="range"
                            min={PLANE_MIN_CEILING_M}
                            max={PLANE_MAX_CEILING_M}
                            step={50}
                            value={planeMaxAltitudeM}
                            onChange={(e) => onChangePlaneMaxAltitudeM?.(Number(e.target.value))}
                            className="w-36 sm:w-48 accent-indigo-400 cursor-pointer h-1.5"
                            aria-label="Selecionar altura máxima do avião até 11 km"
                          />
                          <input
                            type="number"
                            min={PLANE_MIN_CEILING_M}
                            max={PLANE_MAX_CEILING_M}
                            step={50}
                            value={planeMaxAltitudeM}
                            onChange={(e) => {
                              const raw = Number(e.target.value);
                              if (!Number.isNaN(raw)) {
                                onChangePlaneMaxAltitudeM?.(raw);
                              }
                            }}
                            className="w-20 px-2 py-0.5 rounded bg-slate-950 border border-indigo-500/40 text-right font-mono text-[11px] font-bold text-indigo-200 focus:outline-none focus:border-indigo-400"
                            aria-label="Valor em metros da altura máxima do avião"
                          />
                          <div className="flex items-center gap-1">
                            {[
                              { m: 220, label: '220m' },
                              { m: 500, label: '500m' },
                              { m: 1000, label: '1 km' },
                              { m: 3000, label: '3 km' },
                              { m: 6000, label: '6 km' },
                              { m: 11000, label: '11 km' },
                            ].map((preset) => (
                              <button
                                key={preset.m}
                                type="button"
                                onClick={() => onChangePlaneMaxAltitudeM?.(preset.m)}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer transition-colors ${
                                  planeMaxAltitudeM === preset.m
                                    ? 'bg-indigo-500 text-white border-indigo-300'
                                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Tempo da Viagem de Avião (mín. 1s · Segundo, Minuto e Hora · máx. 24h) */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/60">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-[11px] font-bold text-amber-300">
                            Tempo de Voo (1s – 24h):
                          </span>
                          <span className="text-[11px] font-mono text-emerald-300 font-bold">
                            {formatFlightDuration(planeFlightDurationSec)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px] justify-end">
                          <div className="flex items-center gap-1">
                            {(
                              [
                                { id: 'seconds', label: 'Segundos' },
                                { id: 'minutes', label: 'Minutos' },
                                { id: 'hours', label: 'Horas' },
                              ] as Array<{ id: PlaneFlightTimeUnit; label: string }>
                            ).map((u) => (
                              <button
                                key={`dock_u_${u.id}`}
                                type="button"
                                onClick={() => {
                                  setPlaneDurationUnit(u.id);
                                  if (u.id === 'minutes' && planeFlightDurationSec < 60) {
                                    onChangePlaneFlightDurationSec?.(60);
                                  } else if (u.id === 'hours' && planeFlightDurationSec < 3600) {
                                    onChangePlaneFlightDurationSec?.(3600);
                                  }
                                }}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                  planeDurationUnit === u.id
                                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                                }`}
                              >
                                {u.label}
                              </button>
                            ))}
                          </div>

                          <input
                            type="range"
                            min={1}
                            max={unitSliderMax}
                            step={1}
                            value={unitSliderVal}
                            onChange={(e) => {
                              onChangePlaneFlightDurationSec?.(Number(e.target.value) * unitFactor);
                            }}
                            className="w-28 sm:w-40 accent-amber-400 cursor-pointer h-1.5"
                            aria-label="Selecionar tempo de voo entre 1 segundo e 24 horas"
                          />
                          <input
                            type="number"
                            min={planeDurationUnit === 'seconds' ? 1 : 0.01}
                            max={unitMaxVal}
                            step={planeDurationUnit === 'seconds' ? 1 : 'any'}
                            value={unitDisplayVal}
                            onChange={(e) => {
                              const raw = Number(e.target.value);
                              if (!Number.isNaN(raw) && raw > 0) {
                                onChangePlaneFlightDurationSec?.(
                                  Math.max(
                                    PLANE_MIN_FLIGHT_DURATION_SEC,
                                    Math.min(PLANE_MAX_FLIGHT_DURATION_SEC, Math.round(raw * unitFactor))
                                  )
                                );
                              }
                            }}
                            className="w-20 px-2 py-0.5 rounded bg-slate-950 border border-amber-500/40 text-right font-mono text-[11px] font-bold text-amber-200 focus:outline-none focus:border-amber-400"
                            aria-label="Tempo de voo na unidade selecionada"
                          />
                          <div className="flex flex-wrap items-center gap-1">
                            {[
                              { s: 1, label: '1s', unit: 'seconds' as PlaneFlightTimeUnit },
                              { s: 4, label: '4s', unit: 'seconds' as PlaneFlightTimeUnit },
                              { s: 15, label: '15s', unit: 'seconds' as PlaneFlightTimeUnit },
                              { s: 60, label: '1m', unit: 'minutes' as PlaneFlightTimeUnit },
                              { s: 300, label: '5m', unit: 'minutes' as PlaneFlightTimeUnit },
                              { s: 3600, label: '1h', unit: 'hours' as PlaneFlightTimeUnit },
                              { s: 43200, label: '12h', unit: 'hours' as PlaneFlightTimeUnit },
                              { s: 86400, label: '24h', unit: 'hours' as PlaneFlightTimeUnit },
                            ].map((tp) => (
                              <button
                                key={`dock_tp_${tp.s}`}
                                type="button"
                                onClick={() => {
                                  setPlaneDurationUnit(tp.unit);
                                  onChangePlaneFlightDurationSec?.(tp.s);
                                }}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer transition-colors ${
                                  planeFlightDurationSec === tp.s
                                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                                }`}
                              >
                                {tp.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Escala de Voo Mundial (Manual) + Atalho Carregar Cidade Sob o Avião */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/60">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold text-sky-300">
                            🌍 Viagem Livre pelo Mundo:
                          </span>
                          {(
                            [
                              { id: 'city', label: 'Cidade (1x)' },
                              { id: 'regional', label: 'Regional (País)' },
                              { id: 'global', label: 'Global (Planeta em Segundos)' },
                            ] as Array<{ id: PlaneTravelSpeedMode; label: string }>
                          ).map((sp) => (
                            <button
                              key={`dock_sp_${sp.id}`}
                              type="button"
                              onClick={() => onChangePlaneTravelSpeedMode?.(sp.id)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                planeTravelSpeedMode === sp.id
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                  : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                              }`}
                            >
                              {sp.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2 text-[10px] text-slate-400">
                          <span>
                            Posição:{' '}
                            <strong className="text-slate-200">
                              {(realCityTelemetry?.liveLat ?? solarParams.latitude).toFixed(2)}°,{' '}
                              {(realCityTelemetry?.liveLng ?? solarParams.longitude).toFixed(2)}°
                            </strong>
                          </span>
                          {realCityTelemetry?.liveLat !== undefined && (
                            <button
                              type="button"
                              onClick={() =>
                                onLoadRealCity?.(
                                  realCityTelemetry.liveLat!,
                                  realCityTelemetry.liveLng!,
                                  undefined,
                                  'Mundo',
                                  true
                                )
                              }
                              className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-300 font-bold cursor-pointer"
                            >
                              📍 Adaptar Cidade Aqui
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Geografia Real & Pontos Icônicos Locais + Ativos de Terreno DEM Customizados */}
                  {(() => {
                    const geoProfile = resolveRealCityGeographyProfile(
                      realCityTelemetry?.liveLat ?? solarParams.latitude,
                      realCityTelemetry?.liveLng ?? solarParams.longitude,
                      realCityData?.cityName,
                      realCityData?.country,
                      realCityData
                    );
                    const grid = realCityData?.elevationGrid;
                    const loadedAssets =
                      (realCityTelemetry?.loadedTerrainAssets && realCityTelemetry.loadedTerrainAssets.length > 0
                        ? realCityTelemetry.loadedTerrainAssets
                        : terrainLoadState?.loadedAssets) ?? [];
                    const currentGroundAsl = realCityTelemetry?.groundElevationAslM;

                    const handleTerrainJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        try {
                          const manifest = parseCustomTerrainManifestJson(String(reader.result || ''));
                          setTerrainJsonError(null);
                          onApplyCustomTerrainManifest?.(manifest);
                        } catch (err) {
                          setTerrainJsonError(
                            err instanceof Error ? err.message : 'Arquivo JSON de terreno inválido.'
                          );
                        }
                      };
                      reader.readAsText(file);
                    };

                    return (
                      <div className="p-2 rounded-xl bg-slate-950/75 border border-emerald-500/30 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Mountain className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="text-[11px] font-bold text-emerald-300 truncate">
                              {geoProfile.geographyTitle}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {geoProfile.landmarkNames.map((lm) => (
                              <span
                                key={lm}
                                className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[10px] font-semibold"
                              >
                                📍 {lm}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                          <span>
                            🔊 Ambiente Local: <strong className="text-sky-200">{geoProfile.ambientSoundLabel}</strong>
                          </span>
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                            {currentGroundAsl !== undefined && (
                              <span className="text-amber-300 font-bold">
                                Solo Atual: {currentGroundAsl.toFixed(1)} m ASL
                              </span>
                            )}
                            {grid && (
                              <span className="text-slate-400">
                                DEM ({grid.size}×{grid.size}): Base {Math.round(grid.baseElevationM)} m
                                {grid.minElevationM !== undefined && grid.maxElevationM !== undefined
                                  ? ` · ${Math.round(grid.minElevationM)}–${Math.round(grid.maxElevationM)} m`
                                  : ''}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Ativos de Terreno Customizados + LoadingManager */}
                        <div className="pt-1.5 border-t border-slate-800/80 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                              🏔️ Ativos de Terreno Customizados (3D + Altitude Real)
                            </span>
                            {terrainLoadState?.loading && (
                              <span className="text-[10px] font-mono text-sky-300 flex items-center gap-1">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                {terrainLoadState.progressPct}% — {terrainLoadState.activeLabel}
                              </span>
                            )}
                          </div>

                          {terrainLoadState?.loading && (
                            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-emerald-400 transition-all duration-150"
                                style={{ width: `${Math.max(8, terrainLoadState.progressPct)}%` }}
                              />
                            </div>
                          )}

                          {loadedAssets.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              {loadedAssets.map((a) => (
                                <span
                                  key={`${a.id}_${a.source}`}
                                  className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/35 text-sky-200 text-[10px] font-medium"
                                >
                                  ⛰️ {a.name} · Pico {Math.round(a.peakElevationAslM)} m (
                                  {a.source === 'custom-json' ? 'JSON Custom' : 'DEM Nativo'})
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5">
                            {(
                              [
                                { key: 'pao_de_acucar', label: '🚡 Pão de Açúcar (396 m)' },
                                { key: 'cristo_redentor', label: '⛰️ Corcovado (710 m)' },
                                { key: 'serra_da_estrela', label: '❄️ Serra da Estrela (1.993 m)' },
                              ] as const
                            ).map((preset) => {
                              const manifest = BUILTIN_TERRAIN_MANIFESTS[preset.key];
                              const active = customTerrainManifest?.id === manifest.id;
                              return (
                                <button
                                  key={preset.key}
                                  type="button"
                                  onClick={() => {
                                    setTerrainJsonError(null);
                                    onApplyCustomTerrainManifest?.(manifest);
                                  }}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                      : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}

                            <button
                              type="button"
                              onClick={() => {
                                setTerrainJsonError(null);
                                onApplyCustomTerrainManifest?.(SAMPLE_CUSTOM_TERRAIN_MANIFEST);
                              }}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                customTerrainManifest?.id === SAMPLE_CUSTOM_TERRAIN_MANIFEST.id
                                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                                  : 'bg-amber-500/15 text-amber-200 border-amber-400/40 hover:bg-amber-500/25'
                              }`}
                            >
                              📦 Testar Manifesto Custom
                            </button>

                            <label className="px-2 py-0.5 rounded text-[10px] font-bold border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 cursor-pointer transition-colors">
                              📂 Importar Terreno (.json)
                              <input
                                type="file"
                                accept=".json,application/json"
                                onChange={handleTerrainJsonFile}
                                className="hidden"
                              />
                            </label>

                            {customTerrainManifest && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTerrainJsonError(null);
                                  onApplyCustomTerrainManifest?.(null);
                                }}
                                className="px-2 py-0.5 rounded text-[10px] font-bold border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 cursor-pointer transition-colors"
                              >
                                ✕ Limpar Custom
                              </button>
                            )}
                          </div>

                          {terrainJsonError && (
                            <div className="text-[10px] text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded px-2 py-1">
                              ⚠️ {terrainJsonError}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Real City Multi-Modal Living Traffic (4 Levels, Weekday vs Weekend, Padrão / Espanha +1h / Galícia +2h) */}
                  {(() => {
                    const trafficInfo = evaluateRealCityTraffic({
                      localCivilDate: solarResults.localCivilTimeDate,
                      scheduleProfile: realCityTrafficProfile,
                      override: realCityTrafficOverride,
                    });
                    const weekdayWindows = getShiftedScheduleWindows('weekday', realCityTrafficProfile);
                    const weekendWindows = getShiftedScheduleWindows('weekend', realCityTrafficProfile);
                    const bigBenProtocol = evaluateCivilClockTransitionProtocol(
                      solarParams.referenceDate,
                      solarResults.historicalTimezoneInfo?.timeZoneId ?? solarParams.timeZoneId,
                      solarResults.timezoneSystemMode,
                      solarParams.autoHistoricalTimezone ?? true,
                      solarParams.customOwnTimezone,
                      { lat: solarParams.latitude, lon: solarParams.longitude }
                    );

                    const jumpToCivilTransition = (direction: 'advance' | 'delay') => {
                      const activeTz =
                        solarResults.timezoneSystemMode === 'custom_own'
                          ? 'CustomOwn'
                          : solarResults.historicalTimezoneInfo?.timeZoneId ??
                            solarParams.timeZoneId ??
                            'Europe/London';
                      const probeFrom =
                        solarParams.referenceDate instanceof Date && !Number.isNaN(solarParams.referenceDate.getTime())
                          ? solarParams.referenceDate
                          : new Date();
                      let targetTz = activeTz;
                      let info = findNextDstTransitionByDirection(
                        targetTz,
                        probeFrom,
                        direction,
                        solarParams.customOwnTimezone,
                        { lat: solarParams.latitude, lon: solarParams.longitude }
                      );
                      if (!info.hasTransition || !info.transitionUtcDate) {
                        targetTz = 'Europe/London';
                        info = findNextDstTransitionByDirection(targetTz, probeFrom, direction);
                        onLoadRealCity?.(
                          51.502371,
                          -0.121073,
                          'Londres (Westminster & Big Ben)',
                          'Reino Unido',
                          true
                        );
                      }
                      if (info.hasTransition && info.transitionUtcDate) {
                        const leadSec = 5 * 60 + 10;
                        const preTransitionUtc = new Date(info.transitionUtcDate.getTime() - leadSec * 1000);
                        onUpdateParams({
                          referenceDate: preTransitionUtc,
                          timezoneSystemMode: targetTz === 'CustomOwn' ? 'custom_own' : 'noaa_official',
                          autoHistoricalTimezone: true,
                          timeZoneId: targetTz,
                          gameTimeSpeed: 10,
                        });
                        if (!isPlaying) {
                          onTogglePlay();
                        }
                      }
                    };

                    const jumpLocalWeekdayOrHour = (targetDayOfWeek: number | null, hh: number, mm: number) => {
                      const base = solarResults.localCivilTimeDate;
                      let y = base.getUTCFullYear();
                      let m = base.getUTCMonth() + 1;
                      let d = base.getUTCDate();
                      if (targetDayOfWeek !== null) {
                        const curDow = base.getUTCDay();
                        const diffDays = (targetDayOfWeek - curDow + 7) % 7;
                        const shifted = new Date(Date.UTC(y, m - 1, d + diffDays));
                        y = shifted.getUTCFullYear();
                        m = shifted.getUTCMonth() + 1;
                        d = shifted.getUTCDate();
                      }
                      const approxOff =
                        solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;
                      const approxUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0) - approxOff * 3600000);
                      onUpdateParams({ referenceDate: approxUtc });
                    };

                    const levelBadgeClass =
                      trafficInfo.level === 'extremo'
                        ? 'bg-rose-500/25 border-rose-400/50 text-rose-200'
                        : trafficInfo.level === 'alto'
                          ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                          : trafficInfo.level === 'medio'
                            ? 'bg-sky-500/25 border-sky-400/50 text-sky-200'
                            : 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200';

                    return (
                      <div className="pt-2 border-t border-slate-800/80 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            🚦 Trânsito Urbano &amp; Vida Real (Ruas, Veículos &amp; Pedestres)
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${levelBadgeClass}`}>
                              Nível: {trafficInfo.levelLabel}
                            </span>
                            <span className="px-2 py-0.5 rounded border border-slate-700 bg-slate-900/90 text-[10px] text-slate-200 font-semibold">
                              {trafficInfo.dayOfWeekLabel} ·{' '}
                              {trafficInfo.dayType === 'weekend' ? 'Fim de Semana' : 'Dia de Semana'}
                            </span>
                          </div>
                        </div>

                        <div className="text-[10px] text-slate-300 flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 border border-slate-800 rounded-lg px-2.5 py-1.5">
                          <span>
                            🕒 Faixa Ativa: <strong className="text-white">{trafficInfo.phaseLabel}</strong>
                          </span>
                          <span className="font-mono text-amber-300">
                            🚗 {trafficInfo.targetCounts.cars} · 🚌 {trafficInfo.targetCounts.buses} · 🚚{' '}
                            {trafficInfo.targetCounts.trucks} · 🚲 {trafficInfo.targetCounts.bikes} · 🚶{' '}
                            {trafficInfo.targetCounts.pedestrians}
                          </span>
                        </div>

                        {/* Regional Schedule Shift Selector: Padrão vs Resto da Espanha (+1h) vs Galícia (+2h) */}
                        <div className="space-y-1">
                          <div className="text-[10px] font-semibold text-slate-300">
                            Horário Regional de Trânsito:
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                            {(['padrao', 'espanha_resto', 'galicia'] as RealCityTrafficScheduleProfile[]).map(
                              (profileKey) => {
                                const meta = SCHEDULE_PROFILE_META[profileKey];
                                const active = realCityTrafficProfile === profileKey;
                                return (
                                  <button
                                    key={profileKey}
                                    type="button"
                                    onClick={() => onChangeRealCityTrafficProfile?.(profileKey)}
                                    title={meta.description}
                                    className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                      active
                                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                        : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                                    }`}
                                  >
                                    {meta.label}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </div>

                        {/* Density Override Selector */}
                        <div className="space-y-1">
                          <div className="text-[10px] font-semibold text-slate-300">
                            Intensidade do Trânsito (4 Níveis):
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(
                              [
                                { id: 'auto', label: 'Automático (Horário Civil)' },
                                { id: 'baixo', label: 'Baixo' },
                                { id: 'medio', label: 'Médio' },
                                { id: 'alto', label: 'Alto' },
                                { id: 'extremo', label: 'Extremo (Pico)' },
                              ] as const
                            ).map((opt) => {
                              const active = realCityTrafficOverride === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => onChangeRealCityTrafficOverride?.(opt.id)}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                                      : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Weekday vs Weekend Timetable Summary (auto-shifted by 0h / +1h / +2h) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
                          <div
                            className={`rounded-lg border p-2 space-y-1 ${
                              trafficInfo.dayType === 'weekday'
                                ? 'bg-slate-900/90 border-emerald-500/40'
                                : 'bg-slate-950/60 border-slate-800/80 opacity-80'
                            }`}
                          >
                            <div className="font-bold text-emerald-300">
                              📅 Dias de Semana ({SCHEDULE_PROFILE_META[realCityTrafficProfile].shortLabel})
                            </div>
                            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-slate-300 font-mono text-[9.5px]">
                              {weekdayWindows.map((w, idx) => (
                                <div key={idx} className="flex items-center justify-between gap-1">
                                  <span>{w.formattedRange}</span>
                                  <span
                                    className={
                                      w.level === 'extremo'
                                        ? 'text-rose-300 font-bold'
                                        : w.level === 'alto'
                                          ? 'text-amber-300 font-semibold'
                                          : w.level === 'medio'
                                            ? 'text-sky-300'
                                            : 'text-emerald-300'
                                    }
                                  >
                                    {TRAFFIC_LEVEL_META[w.level].shortLabel}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div
                            className={`rounded-lg border p-2 space-y-1 ${
                              trafficInfo.dayType === 'weekend'
                                ? 'bg-slate-900/90 border-amber-500/40'
                                : 'bg-slate-950/60 border-slate-800/80 opacity-80'
                            }`}
                          >
                            <div className="font-bold text-amber-300">
                              🏖️ Fim de Semana ({SCHEDULE_PROFILE_META[realCityTrafficProfile].shortLabel})
                            </div>
                            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-slate-300 font-mono text-[9.5px]">
                              {weekendWindows.map((w, idx) => (
                                <div key={idx} className="flex items-center justify-between gap-1">
                                  <span>{w.formattedRange}</span>
                                  <span
                                    className={
                                      w.level === 'extremo'
                                        ? 'text-rose-300 font-bold'
                                        : w.level === 'alto'
                                          ? 'text-amber-300 font-semibold'
                                          : w.level === 'medio'
                                            ? 'text-sky-300'
                                            : 'text-emerald-300'
                                    }
                                  >
                                    {TRAFFIC_LEVEL_META[w.level].shortLabel}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Quick Jumps to Test Schedules & Big Ben */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="text-[10px] text-slate-400">Testar horário:</span>
                          <button
                            type="button"
                            onClick={() => jumpLocalWeekdayOrHour(1, 8 + trafficInfo.shiftHours, 15)}
                            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-rose-200 text-[10px] cursor-pointer"
                          >
                            Seg {String(8 + trafficInfo.shiftHours).padStart(2, '0')}:15 (Pico)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpLocalWeekdayOrHour(3, 15 + trafficInfo.shiftHours, 0)}
                            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-200 text-[10px] cursor-pointer"
                          >
                            Qua {String(15 + trafficInfo.shiftHours).padStart(2, '0')}:00 (Alto)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpLocalWeekdayOrHour(6, 13 + trafficInfo.shiftHours, 0)}
                            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-200 text-[10px] cursor-pointer"
                          >
                            Sáb {String(13 + trafficInfo.shiftHours).padStart(2, '0')}:00 (Fim Sem.)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpLocalWeekdayOrHour(6, 19 + trafficInfo.shiftHours, 0)}
                            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-fuchsia-200 text-[10px] cursor-pointer"
                          >
                            Sáb {String(19 + trafficInfo.shiftHours).padStart(2, '0')}:00 (Pico Lazer)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpLocalWeekdayOrHour(null, 3, 0)}
                            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-200 text-[10px] cursor-pointer"
                          >
                            03:00 (Baixo)
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadRealCity?.(51.502371, -0.121073, 'Londres (Westminster & Big Ben)', 'Reino Unido', true)}
                            className="px-2 py-0.5 rounded bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-400/50 text-indigo-200 text-[10px] font-semibold cursor-pointer"
                          >
                            🕰️ Big Ben (150m SW Eye · Eye→Oeste · 4 Faces 12h ·{' '}
                            {(() => {
                              const renoState = evaluateBigBenRenovationState(
                                solarResults.localCivilTimeDate,
                                bigBenProtocol
                              );
                              const readoutMs =
                                renoState.handsFrozen && renoState.handsFrozenCivilMs !== null
                                  ? renoState.handsFrozenCivilMs
                                  : solarResults.localCivilTimeDate.getTime() +
                                    bigBenProtocol.appliedShiftMinutes * 60_000;
                              const d = new Date(readoutMs);
                              const h24 = d.getUTCHours();
                              const h12 = h24 % 12 || 12;
                              const mm = String(d.getUTCMinutes()).padStart(2, '0');
                              const ss = String(d.getUTCSeconds()).padStart(2, '0');
                              return `${String(h12).padStart(2, '0')}:${mm}:${ss} ${h24 >= 12 ? 'PM' : 'AM'}`;
                            })()}
                            )
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadRealCity?.(-23.9685, -46.332, 'Santos (Litoral)', 'Brasil', true)}
                            className="px-2 py-0.5 rounded bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-400/50 text-cyan-200 text-[10px] font-semibold cursor-pointer"
                            title="Carrega o Litoral de Santos hiper-detalhado: Praia, Jardim da Orla, Ciclovia, Canais 1–4, Prédios com Sacadas e Navios"
                          >
                            🏖️ Litoral de Santos (Praia, Parque &amp; Orla)
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadRealCity?.(-9.9750, -67.8243, 'Rio Branco (Acre)', 'Brasil', true)}
                            className="px-2 py-0.5 rounded bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-400/50 text-emerald-200 text-[10px] font-semibold cursor-pointer"
                            title="Carrega Rio Branco (Acre · UTC-5 ACT) na Amazônia Ocidental com Rio Acre e floresta equatorial"
                          >
                            🌳 Rio Branco (Acre · UTC-5)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpToCivilTransition('advance')}
                            className="px-2 py-0.5 rounded bg-amber-950/80 hover:bg-amber-900 border border-amber-400/50 text-amber-200 text-[10px] font-semibold cursor-pointer"
                            title="Salta para 5m10s antes do próximo adiantamento de horário civil para ver luzes desligando e ponteiros reajustando"
                          >
                            ⏩ Testar Adiantamento (-5m)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpToCivilTransition('delay')}
                            className="px-2 py-0.5 rounded bg-sky-950/80 hover:bg-sky-900 border border-sky-400/50 text-sky-200 text-[10px] font-semibold cursor-pointer"
                            title="Salta para 5m10s antes do próximo atraso de horário civil para ver luzes desligando e ponteiros voltando"
                          >
                            ⏪ Testar Atraso (-5m)
                          </button>
                        </div>

                        <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[10px] flex flex-wrap items-center justify-between gap-2">
                          <span className="text-slate-300">
                            💡 Refletores de Baixo do Big Ben (<strong>Sul &amp; Leste</strong> · Sol ≤ -4,5°):{' '}
                            {bigBenProtocol.lightsOff ? (
                              <strong className="text-rose-300">Desligados (-5 min pré-mudança de fuso)</strong>
                            ) : solarResults.solarAltitudeDeg <= -4.5 ? (
                              <strong className="text-amber-300">Ligados (Sul e Leste iluminados)</strong>
                            ) : (
                              <strong className="text-slate-400">
                                Desligados (Sol em {solarResults.solarAltitudeDeg.toFixed(1)}° &gt; -4,5°)
                              </strong>
                            )}
                          </span>
                          <span className="font-mono text-fuchsia-300">
                            {bigBenTelemetry?.newYearSpecialActive
                              ? '🎄 Ano Novo: Chimes -33s (23/12 00:32–04/01 11:23)'
                              : '🎼 Padrão: Westminster Chimes -24s'}
                          </span>
                        </div>

                        {(bigBenProtocol.isInProtocol || bigBenProtocol.phase === 'completed_lit') && (
                          <div
                            className={`rounded-lg border px-2.5 py-1.5 text-[10px] flex flex-wrap items-center justify-between gap-2 ${
                              bigBenProtocol.lightsOff
                                ? 'bg-slate-950/90 border-amber-500/60 text-amber-200'
                                : 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                            }`}
                          >
                            <span className="font-semibold">{bigBenProtocol.statusLabel}</span>
                            <span className="font-mono text-[10px]">
                              {bigBenProtocol.secondsToTransition > 0
                                ? `Faltam ${Math.floor(bigBenProtocol.secondsToTransition / 60)}m${String(
                                    Math.floor(bigBenProtocol.secondsToTransition % 60)
                                  ).padStart(2, '0')}s · Ajuste ${
                                    bigBenProtocol.appliedShiftMinutes >= 0 ? '+' : ''
                                  }${bigBenProtocol.appliedShiftMinutes.toFixed(1)}/${
                                    bigBenProtocol.deltaMinutes >= 0 ? '+' : ''
                                  }${bigBenProtocol.deltaMinutes} min`
                                : 'Mostradores e refletores Sul/Leste iluminados no novo horário'}
                            </span>
                          </div>
                        )}

                        {/* 2017–2022 Big Ben Historical Renovation Configuration Panel & Interactive ReformaSlider */}
                        {(() => {
                          const jumpLondonCivilMs = (civilMs: number, speed?: number) => {
                            const approxUtc = new Date(civilMs);
                            const exactOff = getHistoricalTimezoneOffset('Europe/London', approxUtc).offsetHours;
                            const targetUtc = new Date(civilMs - exactOff * 3600000);
                            onUpdateParams({
                              referenceDate: targetUtc,
                              timeZoneId: 'Europe/London',
                              autoHistoricalTimezone: true,
                              timezoneSystemMode: 'noaa_official',
                              ...(speed !== undefined ? { gameTimeSpeed: speed } : {}),
                            });
                            if (speed !== undefined && !isPlaying) onTogglePlay();
                          };
                          return (
                            <ReformaSlider
                              variant="card"
                              localCivilTimeDate={solarResults.localCivilTimeDate}
                              protocol={bigBenProtocol}
                              onSelectCivilMs={jumpLondonCivilMs}
                            />
                          );
                        })()}
                      </div>
                    );
                  })()}

                  {/* Real City Population (0–120 yrs, 0-yr carried babies, Pregnant 0–9m Normal/Multiple unlimited) & Climate Wardrobe */}
                  <div className="rounded-xl border border-teal-500/35 bg-slate-900/80 p-3 space-y-2.5 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-teal-300" />
                        <span className="font-bold text-teal-200 uppercase tracking-wider text-[10.5px]">
                          População (0–120 Anos · Colo · Grávidas 0–9m) &amp; Vestuário
                        </span>
                      </div>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-teal-950/70 border border-teal-400/40 text-teal-200">
                        {liveWeather
                          ? `${liveWeather.temperatureC.toFixed(1)}°C · Sensação ${liveWeather.feelsLikeC.toFixed(1)}°C`
                          : 'Clima Real Ativo'}
                      </span>
                    </div>

                    {realCityTelemetry?.populationSnapshot ? (
                      <>
                        <div className="rounded-lg border border-teal-500/30 bg-slate-950/85 px-2.5 py-1.5 text-[10.5px] text-teal-100">
                          {realCityTelemetry.populationSnapshot.thermalBandLabel}
                        </div>

                        {/* Demography & Pregnancy KPI Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px]">
                          <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5">
                            <div className="text-slate-400">👶 0 Anos (No Colo)</div>
                            <div className="font-mono font-bold text-pink-300 text-xs">
                              {realCityTelemetry.populationSnapshot.carriedBabies0Years} bebês
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5">
                            <div className="text-slate-400">🧒 1–17 · 🧑 18–59</div>
                            <div className="font-mono font-bold text-sky-200 text-xs">
                              {realCityTelemetry.populationSnapshot.childrenYouth1To17} +{' '}
                              {realCityTelemetry.populationSnapshot.adults18To59}
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1.5">
                            <div className="text-slate-400">🧓 60–120 Anos (Máx)</div>
                            <div className="font-mono font-bold text-amber-200 text-xs">
                              {realCityTelemetry.populationSnapshot.seniors60To120} (até{' '}
                              {realCityTelemetry.populationSnapshot.maxAgeObserved}a)
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-950/80 border border-fuchsia-500/30 px-2 py-1.5 col-span-2 sm:col-span-3 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-fuchsia-200 font-semibold">
                                🤰 Grávidas Ativas (0–9 meses):{' '}
                              </span>
                              <span className="font-mono text-white font-bold">
                                {realCityTelemetry.populationSnapshot.pregnantCount}
                              </span>
                              <span className="text-slate-400 ml-1.5">
                                ({realCityTelemetry.populationSnapshot.pregnantNormalCount} normal 1 feto ·{' '}
                                {realCityTelemetry.populationSnapshot.pregnantMultipleCount} múltipla, máx{' '}
                                <strong className="text-fuchsia-300">
                                  {realCityTelemetry.populationSnapshot.maxFetusCountObserved} fetos
                                </strong>
                                )
                              </span>
                            </div>
                            <span className="text-[9.5px] font-mono text-teal-300">
                              Total nas calçadas: {realCityTelemetry.populationSnapshot.totalActive}
                            </span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-2 text-[10px] text-slate-400">
                        Carregue ou navegue na Cidade Real para inspecionar em tempo real os cidadãos de 0 a 120 anos, bebês no colo e grávidas (0–9 meses).
                      </div>
                    )}

                    {/* Coastal / Beachwear Override & Unlimited Multiple Pregnancy Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                      <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-2 space-y-1">
                        <div className="text-[10px] text-slate-400 font-semibold">
                          🏖️ Modo Praia / Orla (Biquíni, Maiô, Sunga, Chinelo)
                        </div>
                        <div className="flex items-center gap-1">
                          {(
                            [
                              { id: 'auto', label: 'Auto' },
                              { id: 'on', label: 'Orla ON' },
                              { id: 'off', label: 'Urbano' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onChangeCoastalCrowdWear?.(opt.id)}
                              className={`flex-1 px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                                coastalCrowdWear === opt.id
                                  ? 'bg-teal-500/20 border-teal-400/70 text-teal-200'
                                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-2 space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <span className="text-fuchsia-300 font-semibold">
                            🤰 Gestação Múltipla (Sem Limite de Fetos)
                          </span>
                          <span className="font-mono text-fuchsia-200">
                            {multipleGestationBoost === 0 ? 'Natural' : `+${multipleGestationBoost} extra`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            step={1}
                            value={multipleGestationBoost}
                            onChange={(e) => {
                              const parsed = Math.max(0, Math.floor(Number(e.target.value) || 0));
                              onChangeMultipleGestationBoost?.(parsed);
                            }}
                            aria-label="Fetos extras em gestações múltiplas sem limite"
                            className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-white font-mono text-[10.5px]"
                          />
                          {[0, 2, 6, 15, 50].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => onChangeMultipleGestationBoost?.(preset)}
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border cursor-pointer ${
                                multipleGestationBoost === preset
                                  ? 'bg-fuchsia-500/25 border-fuchsia-400/70 text-fuchsia-200'
                                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                              }`}
                            >
                              {preset === 0 ? 'Normal' : `+${preset}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Live Wearing Breakdown & Sample Citizens */}
                    {realCityTelemetry?.populationSnapshot && (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                            <div className="font-bold text-sky-300 mb-1">👔 Em Uso Agora (Masculino)</div>
                            <div className="text-slate-300 leading-relaxed">
                              {realCityTelemetry.populationSnapshot.activeMalePieces.slice(0, 12).join(' · ')}
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                            <div className="font-bold text-rose-300 mb-1">👗 Em Uso Agora (Feminino)</div>
                            <div className="text-slate-300 leading-relaxed">
                              {realCityTelemetry.populationSnapshot.activeFemalePieces.slice(0, 12).join(' · ')}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-2 space-y-1">
                          <div className="text-[10px] font-bold text-slate-300">
                            🚶 Amostra de Cidadãos na Cena 3D (Idades 0–120 · Roupas pelo Clima)
                          </div>
                          <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                            {realCityTelemetry.populationSnapshot.sampleProfiles.map((p, i) => (
                              <div
                                key={i}
                                className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] border-b border-slate-800/70 pb-1 last:border-b-0 last:pb-0"
                              >
                                <span className="font-mono text-slate-200">
                                  {p.gender === 'F' ? '♀' : '♂'} {p.ageYears}a ({p.stageLabel})
                                  {p.carriesBaby && (
                                    <span className="ml-1 text-pink-300 font-semibold">· 👶 0a no colo</span>
                                  )}
                                  {p.pregnancyLabel && (
                                    <span className="ml-1 text-fuchsia-300 font-semibold">· {p.pregnancyLabel}</span>
                                  )}
                                </span>
                                <span className="text-teal-200/90">{p.outfitSummary}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Expandable Complete Wardrobe Reference */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowFullWardrobeCatalog((prev) => !prev)}
                        className="w-full flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-slate-800 text-[10px] text-slate-300 cursor-pointer"
                      >
                        <span>
                          📋 Catálogo Completo de Roupas Masculinas &amp; Femininas ({MALE_WARDROBE_CATALOG.tops.length + MALE_WARDROBE_CATALOG.bottoms.length + MALE_WARDROBE_CATALOG.outerwear.length + MALE_WARDROBE_CATALOG.intimateBeach.length + MALE_WARDROBE_CATALOG.footwear.length + FEMALE_WARDROBE_CATALOG.tops.length + FEMALE_WARDROBE_CATALOG.bottoms.length + FEMALE_WARDROBE_CATALOG.onePieces.length + FEMALE_WARDROBE_CATALOG.outerwear.length + FEMALE_WARDROBE_CATALOG.intimateSleepBeach.length + FEMALE_WARDROBE_CATALOG.footwear.length} itens adaptados ao clima)
                        </span>
                        {showFullWardrobeCatalog ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {showFullWardrobeCatalog && (
                        <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[9.5px] rounded-lg border border-slate-800 bg-slate-950/90 p-2.5">
                          <div className="space-y-1 text-slate-300">
                            <div className="font-bold text-sky-300">Roupas Masculinas</div>
                            <div><strong className="text-slate-200">Cima:</strong> {MALE_WARDROBE_CATALOG.tops.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Baixo:</strong> {MALE_WARDROBE_CATALOG.bottoms.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Casacos:</strong> {MALE_WARDROBE_CATALOG.outerwear.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Íntimas/Praia:</strong> {MALE_WARDROBE_CATALOG.intimateBeach.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Calçados:</strong> {MALE_WARDROBE_CATALOG.footwear.map((g) => g.label).join(', ')}</div>
                          </div>
                          <div className="space-y-1 text-slate-300">
                            <div className="font-bold text-rose-300">Roupas Femininas</div>
                            <div><strong className="text-slate-200">Cima:</strong> {FEMALE_WARDROBE_CATALOG.tops.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Baixo:</strong> {FEMALE_WARDROBE_CATALOG.bottoms.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Peças únicas:</strong> {FEMALE_WARDROBE_CATALOG.onePieces.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Casacos:</strong> {FEMALE_WARDROBE_CATALOG.outerwear.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Íntimas/Dormir/Praia:</strong> {FEMALE_WARDROBE_CATALOG.intimateSleepBeach.map((g) => g.label).join(', ')}</div>
                            <div><strong className="text-slate-200">Calçados:</strong> {FEMALE_WARDROBE_CATALOG.footwear.map((g) => g.label).join(', ')}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Seasonal Festive Lights & Fireworks Controls (41 Pyrotechnic Items + Worldwide Anti-Noise Laws) */}
                  {(() => {
                    const seasonalInfo = evaluateSeasonalLightingAndFireworks({
                      localCivilDate: solarResults.localCivilTimeDate,
                      solarAltitudeDeg: solarResults.solarAltitudeDeg,
                      latitude: realCityTelemetry?.liveLat ?? solarParams.latitude,
                      longitude: realCityTelemetry?.liveLng ?? solarParams.longitude,
                      cityName: realCityData?.cityName,
                      country: realCityData?.country,
                      frequencyPreset: fireworksFrequency,
                      autoNewYearShowEnabled,
                    });

                    const jumpToLocalDate = (y: number, m: number, d: number, hh: number, mm: number) => {
                      const approxOff =
                        solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;
                      const approxUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0) - approxOff * 3600000);
                      const tzId = solarParams.timeZoneId;
                      const isIana =
                        tzId &&
                        !tzId.startsWith('Etc/') &&
                        !tzId.startsWith('Solar/') &&
                        !tzId.startsWith('NATO/') &&
                        !tzId.startsWith('Standard/') &&
                        !tzId.startsWith('PermDST/') &&
                        tzId !== 'Custom' &&
                        tzId !== 'UTC' &&
                        tzId !== 'TAI' &&
                        tzId !== 'TT/TDT' &&
                        tzId !== 'BMT/Swatch' &&
                        tzId !== 'Astronomical/LMST' &&
                        tzId !== 'Historical/Decimal10h';
                      const exactOff = isIana
                        ? getHistoricalTimezoneOffset(tzId, approxUtc).offsetHours
                        : approxOff;
                      const exactUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0) - exactOff * 3600000);
                      onUpdateParams({ referenceDate: exactUtc });
                    };

                    const curYear = solarResults.localCivilTimeDate.getUTCFullYear();
                    const curMonth = solarResults.localCivilTimeDate.getUTCMonth() + 1;
                    const nyEndYear = curMonth === 1 ? curYear - 1 : curYear;
                    const nyStartYear = nyEndYear + 1;

                    const selectedItemMeta =
                      FIREWORK_CATALOG.find((f) => f.id === selectedFireworkType) || FIREWORK_CATALOG[0];

                    const categories: Array<{ id: FireworkCategory; label: string; shortLabel: string }> = [
                      { id: 'padrao_desenho', label: '1. Padrões Visuais & Figuras no Céu', shortLabel: '❤️ Figuras & Padrões' },
                      { id: 'efeito_aereo', label: '2. Efeitos Aéreos & Nomes Comerciais', shortLabel: '🎇 Efeitos Aéreos' },
                      { id: 'visual_fonte', label: '3. Visuais, Fontes & Espetáculos', shortLabel: '⛲ Fontes & Tortas' },
                      { id: 'foguete', label: '4. Foguetes & Rojões', shortLabel: '🚀 Foguetes & Rojões' },
                      { id: 'estampido', label: '5. Estampido, Bombas & Pequenos Itens', shortLabel: '🧨 Bombas & Solo' },
                    ];

                    const normalizedFwSearch = fireworkSearchQuery.trim().toLowerCase();
                    const filteredCatalog = FIREWORK_CATALOG.filter((fw) => {
                      if (fireworkCategoryFilter !== 'all' && fw.category !== fireworkCategoryFilter) {
                        return false;
                      }
                      if (normalizedFwSearch) {
                        return (
                          fw.name.toLowerCase().includes(normalizedFwSearch) ||
                          fw.description.toLowerCase().includes(normalizedFwSearch) ||
                          fw.id.toLowerCase().includes(normalizedFwSearch)
                        );
                      }
                      return true;
                    });

                    const quickVisualPatterns: Array<{ id: FireworkTypeId; label: string }> = [
                      { id: 'coracao', label: '❤️ Coração' },
                      { id: 'estrela', label: '⭐ Estrela' },
                      { id: 'cascata', label: '💧 Cascata' },
                      { id: 'saturno', label: '🪐 Saturno' },
                      { id: 'smiley', label: '😊 Carinha Feliz' },
                      { id: 'borboleta', label: '🦋 Borboleta' },
                      { id: 'flor_lotus', label: '🪷 Flor Lótus' },
                      { id: 'espiral', label: '🌀 Espiral' },
                      { id: 'coroa_brocade', label: '👑 Coroa Brocade' },
                      { id: 'peonia', label: '🌸 Peônia' },
                      { id: 'crisantemo', label: '✨ Crisântemo' },
                      { id: 'salgueiro', label: '🌾 Salgueiro' },
                      { id: 'palmeira', label: '🌴 Palmeira' },
                      { id: 'torta_display', label: '🎇 Torta Display' },
                      { id: 'confetti_serpentina', label: '🎊 Confetti' },
                    ];

                    return (
                      <div className="pt-2 border-t border-slate-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold text-amber-300">
                              {seasonalInfo.badgeEmoji} Época & Fogos:
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-950 border border-amber-500/35 text-amber-200 font-bold text-[10px]">
                              {seasonalInfo.seasonName}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                                seasonalInfo.lightsActive
                                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-400'
                              }`}
                            >
                              ✨ Luzes Festivas: {seasonalInfo.lightsActive ? 'ACESAS' : 'OFF'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                                seasonalInfo.fireworksActive
                                  ? 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200'
                                  : 'bg-slate-950 border-slate-800 text-slate-400'
                              }`}
                            >
                              🎆 Fogos: {seasonalInfo.fireworksActive ? 'ATIVOS' : 'PARADOS'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                                seasonalInfo.regulation.isLoudBanned
                                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                                  : 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                              }`}
                              title={seasonalInfo.regulation.reason}
                            >
                              {seasonalInfo.regulation.policyLabel}
                            </span>
                            <button
                              type="button"
                              onClick={onToggleFireworksAudio}
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                                fireworksAudioEnabled
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                  : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                              }`}
                              title="Ativar ou silenciar som realista de disparo, subida, apito e estouro dos fogos"
                            >
                              {fireworksAudioEnabled ? (
                                <Volume2 className="w-3 h-3" />
                              ) : (
                                <VolumeX className="w-3 h-3" />
                              )}
                              {fireworksAudioEnabled ? 'Som Realista ON' : 'Som OFF'}
                            </button>
                          </div>
                        </div>

                        <div className="text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                          <span>{seasonalInfo.scheduleSummary}</span>
                          <span className="text-slate-500">{seasonalInfo.regulation.reason}</span>
                        </div>

                        {/* Individual Mixer: Som Ambiente Local vs Disparos de Fogos */}
                        <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={onToggleAmbientAudio}
                              className={`px-2 py-1 rounded-md border text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                                ambientAudioEnabled
                                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-800'
                              }`}
                              title="Ativar ou silenciar Som Ambiente Local da Cidade Real"
                            >
                              {ambientAudioEnabled ? (
                                <Volume2 className="w-3 h-3" />
                              ) : (
                                <VolumeX className="w-3 h-3" />
                              )}
                              <span>Som Ambiente</span>
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={1}
                              value={Math.round(ambientVolume * 100)}
                              onChange={(e) => onChangeAmbientVolume?.(Number(e.target.value) / 100)}
                              disabled={!ambientAudioEnabled}
                              className="flex-1 min-w-[70px] accent-sky-400 cursor-pointer h-1.5 disabled:opacity-40"
                              aria-label="Volume do som ambiente local"
                            />
                            <span className="w-9 text-right font-mono text-[10px] font-bold text-sky-300 tabular-nums">
                              {ambientAudioEnabled ? `${Math.round(ambientVolume * 100)}%` : 'OFF'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={onToggleFireworksAudio}
                              className={`px-2 py-1 rounded-md border text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                                fireworksAudioEnabled
                                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-800'
                              }`}
                              title="Ativar ou silenciar som de disparos e estouros dos fogos"
                            >
                              {fireworksAudioEnabled ? (
                                <Volume2 className="w-3 h-3" />
                              ) : (
                                <VolumeX className="w-3 h-3" />
                              )}
                              <span>Disparo Fogos</span>
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={1}
                              value={Math.round(fireworksVolume * 100)}
                              onChange={(e) => onChangeFireworksVolume?.(Number(e.target.value) / 100)}
                              disabled={!fireworksAudioEnabled}
                              className="flex-1 min-w-[70px] accent-amber-400 cursor-pointer h-1.5 disabled:opacity-40"
                              aria-label="Volume dos disparos de fogos de artifício"
                            />
                            <span className="w-9 text-right font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                              {fireworksAudioEnabled ? `${Math.round(fireworksVolume * 100)}%` : 'OFF'}
                            </span>
                          </div>
                        </div>

                        {/* Configurações de Áudio do Big Ben (Intensidade, Distância de Propagação, Reverberação & Eco) */}
                        <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/30 border border-amber-500/50 shadow-xl flex flex-col gap-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-base">🎛️</span>
                              <div>
                                <span className="text-xs font-bold text-amber-300 block">
                                  Opções de Áudio do Big Ben · Intensidade, Propagação, Reverb & Eco
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  Controle dedicado para o Grande Sino Big Ben (E2 · 13,7t) e Quartos de Westminster
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-slate-900 border border-sky-500/40 text-[10px] font-mono text-sky-300">
                                📍 Câmera ↔ Torre:{' '}
                                {bigBenCameraDistanceMeters >= 1000
                                  ? `${(bigBenCameraDistanceMeters / 1000).toFixed(2)} km`
                                  : `${Math.round(bigBenCameraDistanceMeters)} m`}
                              </span>
                              <button
                                type="button"
                                onClick={() => onPreviewBigBenBell?.(4)}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/70 text-amber-200 text-[11px] font-bold cursor-pointer flex items-center gap-1.5 transition-colors shadow-sm"
                                title="Ouvir uma badalada do Grande Sino Big Ben (E2) com intensidade, reverb e eco atuais"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Testar Sino Big Ben (E2)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleBigBenAudioPanel?.(!bigBenAudioPanelOpen)}
                                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[10px] font-bold cursor-pointer"
                              >
                                {bigBenAudioPanelOpen ? 'Recolher' : 'Abrir Opções'}
                              </button>
                            </div>
                          </div>

                          {bigBenAudioPanelOpen && (
                            <>
                              {/* Seletor de Timbre: Classico 1859 vs Moderno Sintetizado */}
                              <div className="flex flex-col gap-1.5">
                                <span className="text-[10.5px] font-bold text-slate-300">
                                  🔔 Timbre dos Sinos (Whitechapel 1859 vs Moderno):
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onChangeBigBenBellTimbre?.('classico_1859')}
                                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                                      bigBenBellTimbre === 'classico_1859' || bigBenBellTimbre === 'classico_100_realista'
                                        ? 'bg-amber-950/80 border-amber-400 text-amber-100 shadow-md ring-1 ring-amber-400/50'
                                        : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-[11px] flex items-center gap-1">
                                        🏛️ Clássico 1859 (Whitechapel)
                                      </span>
                                      {(bigBenBellTimbre === 'classico_1859' || bigBenBellTimbre === 'classico_100_realista') && (
                                        <span className="text-[9px] bg-amber-400 text-slate-950 font-extrabold px-1.5 py-0.5 rounded">
                                          ATIVO
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[9.5px] text-slate-400 mt-1 leading-tight">
                                      Bronze histórico Whitechapel 1859 · Batimento da rachadura (2.0 vs 2.012) · Sub-hum E1
                                    </p>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => onChangeBigBenBellTimbre?.('moderno_sintetizado')}
                                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                                      bigBenBellTimbre === 'moderno_sintetizado' || bigBenBellTimbre === 'moderno_igreja'
                                        ? 'bg-sky-950/80 border-sky-400 text-sky-100 shadow-md ring-1 ring-sky-400/50'
                                        : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-[11px] flex items-center gap-1">
                                        ⛪ Moderno Sintetizado (Simpson)
                                      </span>
                                      {(bigBenBellTimbre === 'moderno_sintetizado' || bigBenBellTimbre === 'moderno_igreja') && (
                                        <span className="text-[9px] bg-sky-400 text-slate-950 font-extrabold px-1.5 py-0.5 rounded">
                                          ATIVO
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[9.5px] text-slate-400 mt-1 leading-tight">
                                      Afinação Simpson harmônica pura · Ataque cristalino e harmônicos brilhantes
                                    </p>
                                  </button>
                                </div>
                              </div>

                              {/* Intensidade e Distância de Propagação (Quartos vs Sino Big Ben) */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1 border-t border-slate-800/80">
                                {/* Quartos de Westminster */}
                                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-sky-300">
                                      🎼 Quartos Westminster (4 Sinos)
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onPreviewBigBenBell?.(0)}
                                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-[9.5px] font-bold cursor-pointer"
                                    >
                                      🔊 Testar Quarto
                                    </button>
                                  </div>
                                  <div className="space-y-1">
                                    <div className="flex justify-between text-[10px]">
                                      <span className="text-slate-300">Intensidade dos Quartos:</span>
                                      <strong className="font-mono text-sky-300">
                                        {Math.round(bigBenQuarterIntensity * 100)}%
                                      </strong>
                                    </div>
                                    <input
                                      type="range"
                                      min="0"
                                      max="300"
                                      step="5"
                                      value={Math.round(bigBenQuarterIntensity * 100)}
                                      onChange={(e) => onChangeBigBenQuarterIntensity?.(Number(e.target.value) / 100)}
                                      className="w-full accent-sky-400 cursor-pointer h-1.5"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <div className="flex justify-between text-[10px]">
                                      <span className="text-slate-300">Distância de Propagação:</span>
                                      <strong className="font-mono text-sky-300">
                                        {bigBenQuarterPropagationDistance >= 1000
                                          ? `${(bigBenQuarterPropagationDistance / 1000).toFixed(1)} km`
                                          : `${bigBenQuarterPropagationDistance} m`}
                                      </strong>
                                    </div>
                                    <input
                                      type="range"
                                      min="200"
                                      max="25000"
                                      step="100"
                                      value={bigBenQuarterPropagationDistance}
                                      onChange={(e) => onChangeBigBenQuarterPropagationDistance?.(Number(e.target.value))}
                                      className="w-full accent-sky-400 cursor-pointer h-1.5"
                                    />
                                  </div>
                                </div>

                                {/* Grande Sino Big Ben (Destaque Especial) */}
                                <div className="p-2.5 rounded-xl bg-amber-950/35 border border-amber-400/60 space-y-2 shadow-inner">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold text-amber-300">
                                      👑 Sino Big Ben (E2 · Destaque Especial)
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onPreviewBigBenBell?.(4)}
                                      className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9.5px] font-extrabold cursor-pointer"
                                    >
                                      👑 Testar E2
                                    </button>
                                  </div>
                                  <div className="space-y-1">
                                    <div className="flex justify-between text-[10px]">
                                      <span className="text-amber-100 font-semibold">Intensidade do Big Ben:</span>
                                      <strong className="font-mono text-amber-300">
                                        {Math.round(bigBenGreatBellIntensity * 100)}%
                                      </strong>
                                    </div>
                                    <input
                                      type="range"
                                      min="0"
                                      max="400"
                                      step="5"
                                      value={Math.round(bigBenGreatBellIntensity * 100)}
                                      onChange={(e) => onChangeBigBenGreatBellIntensity?.(Number(e.target.value) / 100)}
                                      className="w-full accent-amber-400 cursor-pointer h-1.5"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <div className="flex justify-between text-[10px]">
                                      <span className="text-amber-100 font-semibold">Distância de Propagação:</span>
                                      <strong className="font-mono text-amber-300">
                                        {bigBenGreatBellPropagationDistance >= 1000
                                          ? `${(bigBenGreatBellPropagationDistance / 1000).toFixed(1)} km`
                                          : `${bigBenGreatBellPropagationDistance} m`}
                                      </strong>
                                    </div>
                                    <input
                                      type="range"
                                      min="500"
                                      max="25000"
                                      step="100"
                                      value={bigBenGreatBellPropagationDistance}
                                      onChange={(e) => onChangeBigBenGreatBellPropagationDistance?.(Number(e.target.value))}
                                      className="w-full accent-amber-400 cursor-pointer h-1.5"
                                    />
                                    <div className="flex flex-wrap gap-1 pt-0.5">
                                      {[
                                        { label: '1 km', val: 1000 },
                                        { label: '5 km', val: 5000 },
                                        { label: '10 km', val: 10000 },
                                        { label: '25 km (Global)', val: 25000 },
                                      ].map((p) => (
                                        <button
                                          key={p.val}
                                          type="button"
                                          onClick={() => onChangeBigBenGreatBellPropagationDistance?.(p.val)}
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer border ${
                                            bigBenGreatBellPropagationDistance === p.val
                                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                                          }`}
                                        >
                                          {p.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Opções Avançadas: Reverberação & Eco do Sino Big Ben */}
                              <div className="p-2.5 rounded-xl bg-slate-950/90 border border-violet-500/45 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setBigBenAdvancedAudioOpen((prev) => !prev)}
                                    className="flex items-center gap-1.5 text-[11px] font-bold text-violet-300 cursor-pointer hover:text-violet-200"
                                  >
                                    <span>🌊 Opções Avançadas: Reverberação & Eco do Sino Big Ben</span>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 border border-violet-400/40">
                                      {bigBenAdvancedAudioOpen ? '▼ Aberto' : '▶ Abrir'}
                                    </span>
                                  </button>

                                  <div className="flex flex-wrap gap-1">
                                    {[
                                      { label: '🏛️ Câmara', rev: 0.25, dec: 1.8, echo: 0.12, del: 160, fb: 0.18, boost: 1.1 },
                                      { label: '🌉 Tâmisa', rev: 0.42, dec: 3.4, echo: 0.28, del: 320, fb: 0.34, boost: 1.45 },
                                      { label: '🏰 Catedral', rev: 0.72, dec: 6.2, echo: 0.45, del: 480, fb: 0.48, boost: 1.85 },
                                      { label: '🎆 Monumental', rev: 0.88, dec: 7.8, echo: 0.65, del: 620, fb: 0.58, boost: 2.4 },
                                    ].map((pre) => (
                                      <button
                                        key={pre.label}
                                        type="button"
                                        onClick={() => {
                                          onChangeBigBenReverbAmount?.(pre.rev);
                                          onChangeBigBenReverbDecaySec?.(pre.dec);
                                          onChangeBigBenEchoAmount?.(pre.echo);
                                          onChangeBigBenEchoDelayMs?.(pre.del);
                                          onChangeBigBenEchoFeedback?.(pre.fb);
                                          onChangeBigBenGreatBellReverbBoost?.(pre.boost);
                                        }}
                                        className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-violet-900/50 border border-slate-700 hover:border-violet-400/60 text-[9.5px] font-semibold text-slate-200 cursor-pointer"
                                      >
                                        {pre.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {bigBenAdvancedAudioOpen && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1 border-t border-slate-800/80 text-[10px]">
                                    <div className="space-y-1">
                                      <div className="flex justify-between">
                                        <span className="text-violet-200">🌊 Reverberação (Wet):</span>
                                        <strong className="font-mono text-violet-300">{Math.round(bigBenReverbAmount * 100)}%</strong>
                                      </div>
                                      <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={Math.round(bigBenReverbAmount * 100)}
                                        onChange={(e) => onChangeBigBenReverbAmount?.(Number(e.target.value) / 100)}
                                        className="w-full accent-violet-400 cursor-pointer h-1.5"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex justify-between">
                                        <span className="text-violet-200">⏳ Decaimento Reverb (Cauda):</span>
                                        <strong className="font-mono text-violet-300">{bigBenReverbDecaySec.toFixed(1)}s</strong>
                                      </div>
                                      <input
                                        type="range"
                                        min="0.8"
                                        max="8.5"
                                        step="0.1"
                                        value={bigBenReverbDecaySec}
                                        onChange={(e) => onChangeBigBenReverbDecaySec?.(Number(e.target.value))}
                                        className="w-full accent-violet-400 cursor-pointer h-1.5"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex justify-between">
                                        <span className="text-cyan-200">🔁 Nível do Eco (Wet):</span>
                                        <strong className="font-mono text-cyan-300">{Math.round(bigBenEchoAmount * 100)}%</strong>
                                      </div>
                                      <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={Math.round(bigBenEchoAmount * 100)}
                                        onChange={(e) => onChangeBigBenEchoAmount?.(Number(e.target.value) / 100)}
                                        className="w-full accent-cyan-400 cursor-pointer h-1.5"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex justify-between">
                                        <span className="text-cyan-200">⏱️ Atraso do Eco (Delay):</span>
                                        <strong className="font-mono text-cyan-300">{Math.round(bigBenEchoDelayMs)} ms</strong>
                                      </div>
                                      <input
                                        type="range"
                                        min="60"
                                        max="1200"
                                        step="10"
                                        value={bigBenEchoDelayMs}
                                        onChange={(e) => onChangeBigBenEchoDelayMs?.(Number(e.target.value))}
                                        className="w-full accent-cyan-400 cursor-pointer h-1.5"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex justify-between">
                                        <span className="text-cyan-200">♻️ Repetições (Feedback):</span>
                                        <strong className="font-mono text-cyan-300">{Math.round(bigBenEchoFeedback * 100)}%</strong>
                                      </div>
                                      <input
                                        type="range"
                                        min="0"
                                        max="74"
                                        step="1"
                                        value={Math.round(bigBenEchoFeedback * 100)}
                                        onChange={(e) => onChangeBigBenEchoFeedback?.(Number(e.target.value) / 100)}
                                        className="w-full accent-cyan-400 cursor-pointer h-1.5"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex justify-between">
                                        <span className="text-amber-300 font-bold">👑 Realce Reverb/Eco Big Ben:</span>
                                        <strong className="font-mono text-amber-300">{bigBenGreatBellReverbBoost.toFixed(2)}×</strong>
                                      </div>
                                      <input
                                        type="range"
                                        min="50"
                                        max="280"
                                        step="5"
                                        value={Math.round(bigBenGreatBellReverbBoost * 100)}
                                        onChange={(e) => onChangeBigBenGreatBellReverbBoost?.(Number(e.target.value) / 100)}
                                        className="w-full accent-amber-400 cursor-pointer h-1.5"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Controle de Volume Independente + Volume da Vida Real (dBA) */}
                              <div className="flex flex-col gap-2 pt-1 border-t border-slate-800/80">
                                {/* Toggle Forçar Sinos no Máximo & 100% Operacionais */}
                                <div className="flex items-center justify-between p-2 rounded-xl bg-amber-950/40 border border-amber-500/40">
                                  <span className="text-[10px] font-bold text-amber-200 flex items-center gap-1.5">
                                    <span>🔔 Sinos 100% no Máximo & Operacionais (Ignorar Restrição):</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onChangeForceMaxBells?.(!forceMaxBells)}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-sm ${
                                      forceMaxBells
                                        ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300'
                                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                    }`}
                                  >
                                    {forceMaxBells ? 'ATIVO (100% MÁXIMO)' : 'DESLIGADO'}
                                  </button>
                                </div>

                                <div className="flex items-center justify-between">
                                  <span className="text-[10.5px] font-bold text-slate-300 flex items-center gap-1">
                                    <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Volume Mestre das Badaladas & Real-Life dBA:</span>
                                  </span>
                                  <span className="font-mono text-xs font-bold text-amber-300">
                                    {Math.round((bigBenBellVolume ?? 0.85) * 100)}% (~{Math.round(85 + (bigBenBellVolume ?? 0.85) * 23)} dBA)
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min="0"
                                  max="100"
                                  step="1"
                                  value={Math.round((bigBenBellVolume ?? 0.85) * 100)}
                                  onChange={(e) => onChangeBigBenBellVolume?.(Number(e.target.value) / 100)}
                                  className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                                  aria-label="Volume independente das badaladas do Big Ben"
                                />
                                <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                                  <span>Mudo (0 dBA)</span>
                                  <span>Padrão Urbano (95 dBA)</span>
                                  <span>Real da Torre a 1m (~108 dBA)</span>
                                </div>
                              </div>

                              {/* Status de Sincronização com o Cronograma de Reforma */}
                              <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-[10px] text-slate-300 flex items-center justify-between gap-2">
                                <span className="flex items-center gap-1.5">
                                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                  <span>Sincronização Ativa: Respeita rigorosamente o cronograma de reforma 2017–2022 e silenciamentos</span>
                                </span>
                                <span className="font-mono text-amber-300 font-bold">100% Síncrono</span>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Frequency Intensity & Automatic 31/12 New Year Show Controls */}
                        <div className="p-2 rounded-xl bg-slate-950/75 border border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold text-slate-300 mr-0.5">
                              🎚️ Frequência:
                            </span>
                            {(['baixa', 'media', 'alta', 'festival'] as FireworksFrequencyPreset[]).map(
                              (preset) => {
                                const meta = FIREWORKS_FREQUENCY_META[preset];
                                const active = fireworksFrequency === preset;
                                return (
                                  <button
                                    key={preset}
                                    type="button"
                                    onClick={() => onChangeFireworksFrequency?.(preset)}
                                    title={meta.description}
                                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                                      active
                                        ? preset === 'festival'
                                          ? 'bg-gradient-to-r from-fuchsia-500 to-amber-500 text-slate-950 border-amber-300 shadow-sm'
                                          : 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                                    }`}
                                  >
                                    {preset === 'festival' ? `🎇 ${meta.label}` : meta.label}
                                  </button>
                                );
                              }
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={onToggleAutoNewYearShow}
                            className={`px-2.5 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                              autoNewYearShowEnabled
                                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30'
                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
                            }`}
                            title="Ativar ou desativar o espetáculo automático de Ano Novo no dia 31/12 e madrugada de 01/01"
                          >
                            <span>{autoNewYearShowEnabled ? '✅' : '⏸️'}</span>
                            <span>
                              Espetáculo Automático 31/12:{' '}
                              {autoNewYearShowEnabled ? 'ATIVADO' : 'DESATIVADO'}
                            </span>
                          </button>
                        </div>

                        {/* Temporizador de Contagem Regressiva para Início Automático dos Fogos */}
                        {(() => {
                          const totalMs = Math.max(1000, fireworksCountdownDurationSec * 1000);
                          const remMs = Math.max(0, fireworksCountdownRemainingMs);
                          const remTotalTenths = Math.ceil(remMs / 100);
                          const remMins = Math.floor(remTotalTenths / 600);
                          const remSecs = Math.floor((remTotalTenths % 600) / 10);
                          const remTenths = remTotalTenths % 10;
                          const formattedCountdown = `${String(remMins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}.${remTenths}`;
                          const progressPct =
                            fireworksCountdownStatus === 'triggered'
                              ? 100
                              : Math.min(100, Math.max(0, ((totalMs - remMs) / totalMs) * 100));
                          const presetValues = [5, 10, 15, 30, 60, 120, 300, 600];
                          const selectVal = presetValues.includes(fireworksCountdownDurationSec)
                            ? String(fireworksCountdownDurationSec)
                            : 'custom';

                          return (
                            <div className="p-2.5 rounded-xl bg-slate-950/90 border border-cyan-500/40 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs">⏱️</span>
                                  <span className="text-[11px] font-bold text-cyan-300">
                                    Temporizador de Contagem Regressiva (Início Automático dos Fogos)
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`px-2 py-0.5 rounded border font-mono text-xs font-extrabold tabular-nums ${
                                      fireworksCountdownStatus === 'running'
                                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                                        : fireworksCountdownStatus === 'triggered'
                                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                          : fireworksCountdownStatus === 'paused'
                                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                            : 'bg-slate-900 border-slate-700 text-slate-200'
                                    }`}
                                  >
                                    {formattedCountdown}
                                  </span>
                                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                    {fireworksCountdownStatus === 'running'
                                      ? 'Contando...'
                                      : fireworksCountdownStatus === 'paused'
                                        ? 'Pausado'
                                        : fireworksCountdownStatus === 'triggered'
                                          ? 'Disparado!'
                                          : 'Pronto'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <label className="text-[10px] text-slate-400 font-bold">
                                  Tempo:
                                </label>
                                <select
                                  value={selectVal}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v !== 'custom') {
                                      onChangeFireworksCountdownDurationSec?.(Number(v));
                                    }
                                  }}
                                  className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-cyan-100 font-semibold focus:outline-none focus:border-cyan-400"
                                  aria-label="Seletor de duração da contagem regressiva dos fogos"
                                >
                                  <option value="5">5 segundos</option>
                                  <option value="10">10 segundos</option>
                                  <option value="15">15 segundos</option>
                                  <option value="30">30 segundos</option>
                                  <option value="60">1 minuto (60s)</option>
                                  <option value="120">2 minutos (120s)</option>
                                  <option value="300">5 minutos (300s)</option>
                                  <option value="600">10 minutos (600s)</option>
                                  <option value="custom">Personalizado ({fireworksCountdownDurationSec}s)</option>
                                </select>

                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min={1}
                                    max={3600}
                                    value={fireworksCountdownDurationSec}
                                    onChange={(e) => {
                                      const n = Number(e.target.value);
                                      if (!Number.isNaN(n) && n > 0) {
                                        onChangeFireworksCountdownDurationSec?.(n);
                                      }
                                    }}
                                    className="w-16 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100 font-mono text-center focus:outline-none focus:border-cyan-400"
                                    aria-label="Segundos exatos da contagem regressiva"
                                  />
                                  <span className="text-[10px] text-slate-400">seg</span>
                                </div>

                                <select
                                  value={fireworksCountdownTargetMode}
                                  onChange={(e) =>
                                    onChangeFireworksCountdownTargetMode?.(
                                      e.target.value as FireworksCountdownTargetMode
                                    )
                                  }
                                  className="flex-1 min-w-[190px] px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-amber-200 font-semibold focus:outline-none focus:border-cyan-400"
                                  aria-label="Evento a iniciar quando zerar o temporizador"
                                >
                                  <option value="festival">🎆 Modo Festival (Todos os Prédios)</option>
                                  <option value="london_nye_00">🎡 Show London Eye, Bases & Big Ben (00:00:00)</option>
                                  <option value="alta_salvo">🎇 Bateria Sincronizada + Modo Alta</option>
                                </select>

                                <div className="flex items-center gap-1">
                                  {fireworksCountdownStatus !== 'running' ? (
                                    <button
                                      type="button"
                                      onClick={() => onStartFireworksCountdown?.()}
                                      className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-[11px] cursor-pointer transition-colors"
                                    >
                                      {fireworksCountdownStatus === 'paused' ? '▶ Retomar' : '▶ Iniciar'}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onPauseFireworksCountdown?.()}
                                      className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] cursor-pointer transition-colors"
                                    >
                                      ⏸ Pausar
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onResetFireworksCountdown?.()}
                                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-[11px] cursor-pointer transition-colors"
                                    title="Zerar / reiniciar temporizador"
                                  >
                                    ↺ Zerar
                                  </button>
                                </div>
                              </div>

                              <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                                <div
                                  className="h-full bg-gradient-to-r from-cyan-400 via-amber-400 to-fuchsia-500 transition-all duration-75"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })()}

                        {/* Quick Year-End / Seasonal Schedule Jumps */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 font-bold">Datas Festivas:</span>
                          <button
                            type="button"
                            onClick={() => jumpToLocalDate(nyEndYear, 12, 31, 14, 0)}
                            className="px-2 py-0.5 rounded bg-slate-950 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-amber-200 text-[10px] font-bold cursor-pointer"
                          >
                            🧨 31/12 14:00 (Dia)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpToLocalDate(nyEndYear, 12, 31, 23, 5)}
                            className="px-2 py-0.5 rounded bg-slate-950 hover:bg-fuchsia-500/20 border border-slate-700 hover:border-fuchsia-400 text-fuchsia-200 text-[10px] font-bold cursor-pointer"
                          >
                            🎆 31/12 23:05 (Aumento)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpToLocalDate(nyStartYear, 1, 1, 0, 0)}
                            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-[10px] font-bold cursor-pointer"
                          >
                            🎇 01/01 00:00 (Auge Mega)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpToLocalDate(nyStartYear, 1, 1, 1, 5)}
                            className="px-2 py-0.5 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-bold cursor-pointer"
                          >
                            ✨ 01/01 01:05 (Fim)
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpToLocalDate(nyEndYear, 12, 24, 22, 0)}
                            className="px-2 py-0.5 rounded bg-slate-950 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-400 text-emerald-300 text-[10px] font-bold cursor-pointer"
                          >
                            🎄 24/12 22:00 (Natal)
                          </button>
                        </div>

                        {/* Manual Launcher for ALL FireworkTypeId Patterns & Calibers */}
                        <div className="p-2 rounded-xl bg-slate-950/75 border border-slate-800/90 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="text-[10px] font-bold text-amber-300">
                              🎆 Seletor Completo ({FIREWORK_CATALOG.length} tipos & padrões visuais):
                            </span>
                            <div className="flex flex-wrap items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setFireworkCategoryFilter('all')}
                                className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                  fireworkCategoryFilter === 'all'
                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                                }`}
                              >
                                Todos ({FIREWORK_CATALOG.length})
                              </button>
                              {categories.map((cat) => {
                                const count = FIREWORK_CATALOG.filter((f) => f.category === cat.id).length;
                                const active = fireworkCategoryFilter === cat.id;
                                return (
                                  <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => {
                                      setFireworkCategoryFilter(cat.id);
                                      const firstInCat = FIREWORK_CATALOG.find((f) => f.category === cat.id);
                                      if (firstInCat && selectedItemMeta.category !== cat.id) {
                                        setSelectedFireworkType(firstInCat.id);
                                      }
                                    }}
                                    className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                      active
                                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                                    }`}
                                  >
                                    {cat.shortLabel} ({count})
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* 1-Click Quick Visual Pattern Chips */}
                          <div className="flex flex-wrap items-center gap-1">
                            {quickVisualPatterns.map((qp) => {
                              const isSel = selectedFireworkType === qp.id;
                              return (
                                <button
                                  key={qp.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedFireworkType(qp.id);
                                    onLaunchManualFirework?.(qp.id, selectedFireworkCaliber);
                                  }}
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                                    isSel
                                      ? 'bg-fuchsia-500/30 border-fuchsia-400 text-fuchsia-100'
                                      : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/80 text-slate-200'
                                  }`}
                                  title={`Selecionar e disparar ${qp.label}`}
                                >
                                  {qp.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={fireworkSearchQuery}
                              onChange={(e) => setFireworkSearchQuery(e.target.value)}
                              placeholder="Filtrar padrão (ex: coração, estrela, cascata...)"
                              className="w-44 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                              aria-label="Filtrar fogos de artifício"
                            />

                            <select
                              value={selectedFireworkType}
                              onChange={(e) => setSelectedFireworkType(e.target.value as FireworkTypeId)}
                              className="flex-1 min-w-[200px] px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100 focus:outline-none focus:border-amber-400"
                              aria-label="Escolher tipo de fogo de artifício"
                            >
                              {categories.map((cat) => {
                                const items = filteredCatalog.filter((f) => f.category === cat.id);
                                if (items.length === 0) return null;
                                return (
                                  <optgroup key={cat.id} label={cat.label}>
                                    {items.map((fw) => (
                                      <option key={fw.id} value={fw.id}>
                                        {fw.name} {fw.isNoisy ? '(💥 Estampido)' : '(🔇 Visual/Silencioso)'}
                                      </option>
                                    ))}
                                  </optgroup>
                                );
                              })}
                              {filteredCatalog.length === 0 && (
                                <option value={selectedFireworkType}>
                                  {selectedItemMeta.name} (nenhum outro item no filtro)
                                </option>
                              )}
                            </select>

                            <select
                              value={selectedFireworkCaliber}
                              onChange={(e) => setSelectedFireworkCaliber(e.target.value as FireworkCaliber)}
                              className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-amber-200 font-bold focus:outline-none focus:border-amber-400"
                              aria-label="Escolher calibre dos fogos"
                            >
                              <option value="normal">Calibre Normal</option>
                              <option value="super">Calibre Super</option>
                              <option value="hiper">Calibre Hiper</option>
                              <option value="mega">Calibre Mega</option>
                              <option value="super_hiper_mega">Super Hiper Mega</option>
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                onLaunchManualFirework?.(selectedFireworkType, selectedFireworkCaliber)
                              }
                              className="px-3 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-extrabold text-[11px] cursor-pointer shadow-sm"
                            >
                              🎆 Soltar Agora
                            </button>
                          </div>

                          <div className="text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                            <span>
                              <strong className="text-slate-200">{selectedItemMeta.name}:</strong>{' '}
                              {selectedItemMeta.description}
                            </span>
                            <span className="text-slate-500 font-mono">
                              [{selectedItemMeta.categoryLabel}]
                            </span>
                          </div>
                        </div>

                        <div className="text-[10px] text-emerald-300/90 flex items-center gap-1 font-medium">
                          <span>✓ Fogos barulhentos (estampido, bombas e rojões) 100% liberados sem restrições sonoras.</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Illumination, Traffic & Modo Pessoa Status Bar for Cidade De Carros / Cidade De Pessoas / Fazenda */}
              {viewMode === 'landscape' &&
                (sceneTheme === 'city_cars' || sceneTheme === 'city_people' || sceneTheme === 'farm') &&
                (() => {
                  const streetlightsOn = solarResults.solarAltitudeDeg <= -3.0;
                  const buildingsLit = solarResults.solarAltitudeDeg <= -4.5;
                  const signalLabel = (c: SignalColor) =>
                    c === 'green' ? 'VERDE' : c === 'yellow' ? 'AMARELO' : 'VERMELHO';
                  const signalStyle = (c: SignalColor) =>
                    c === 'green'
                      ? 'text-emerald-300'
                      : c === 'yellow'
                        ? 'text-amber-300'
                        : 'text-rose-400';

                  const scenarioHeader =
                    sceneTheme === 'city_cars'
                      ? 'Cidade De Carros & Tráfego'
                      : sceneTheme === 'city_people'
                        ? 'Cidade De Pessoas & Pedestres'
                        : 'Fazenda & Campo';

                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/90 border border-amber-500/30 text-[11px] font-mono">
                      <div className="flex flex-wrap items-center gap-2 text-slate-300">
                        {sceneTheme === 'farm' ? (
                          <Tractor className="w-3.5 h-3.5 text-lime-400 shrink-0" />
                        ) : sceneTheme === 'city_people' ? (
                          <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Car className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                        <span className="font-bold text-amber-300">{scenarioHeader}</span>
                        <span className="text-slate-500">·</span>
                        <span>
                          Alt. Solar: <strong className="text-white">{solarResults.solarAltitudeDeg.toFixed(2)}°</strong>
                        </span>
                        {sceneTheme !== 'farm' ? (
                          <>
                            <span className="text-slate-500">·</span>
                            <span>
                              Semáforos L/O:{' '}
                              <strong className={signalStyle(trafficSignal.ew)}>{signalLabel(trafficSignal.ew)}</strong>{' '}
                              | N/S:{' '}
                              <strong className={signalStyle(trafficSignal.ns)}>{signalLabel(trafficSignal.ns)}</strong>
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-slate-500">·</span>
                            <span className="text-lime-300">Catavento, Trator, Celeiro & Pasto Ativos</span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-bold ${
                            streetlightsOn
                              ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          <Lightbulb className="w-3 h-3" />
                          Postes (≤ -3,0°): {streetlightsOn ? 'LIGADOS' : 'DESLIGADOS'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-bold ${
                            buildingsLit
                              ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          <Building2 className="w-3 h-3" />
                          {sceneTheme === 'farm' ? 'Casas/Celeiro' : 'Prédios'} (≤ -4,5°): {buildingsLit ? 'LIGADOS' : 'DESLIGADOS'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeCameraPreset(cameraPreset === 'person' ? 'free360' : 'person')}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border font-bold cursor-pointer transition-colors ${
                            cameraPreset === 'person'
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                          }`}
                        >
                          <Footprints className="w-3 h-3" />
                          {cameraPreset === 'person' ? 'Modo Pessoa ATIVO' : 'Entrar Modo Pessoa (WASD)'}
                        </button>
                      </div>
                    </div>
                  );
                })()}

              {/* STONEHENGE 3D: SOLSTÍCIO DE INVERNO & VERÃO, RITUAIS COMPLEXOS POR PAÍS, TILT/YAW/ROLL & JSON */}
              {viewMode === 'landscape' && sceneTheme === 'stonehenge' && stonehengeReport && (
                <div className="bg-slate-900/95 border border-amber-500/40 rounded-xl p-3 space-y-3 text-xs">
                  {/* Cabeçalho e Status 36h */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Compass className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="font-bold text-amber-300 text-xs sm:text-sm">
                        Stonehenge 3D — {stonehengeReport.eventLabelPt}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                          stonehengeReport.isFestivalOpen
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        }`}
                      >
                        {stonehengeReport.isFestivalOpen
                          ? 'ABERTO (18:00 D-1 → 06:00 D+1)'
                          : 'FECHADO (Abre 18:00 D-1)'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-200 border border-sky-500/30 font-mono text-[10px]">
                        {stonehengeReport.culture.countryLabel} · {stonehengeReport.culture.traditionalEventName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateParams({
                            latitude: 51.1789,
                            longitude: -1.8262,
                            autoHistoricalTimezone: true,
                          })
                        }
                        className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold cursor-pointer transition-colors"
                        title="Ir para as coordenadas reais de Stonehenge (Salisbury, Reino Unido)"
                      >
                        📍 Ir p/ Salisbury (UK)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeCameraPreset(cameraPreset === 'person' ? 'free360' : 'person')
                        }
                        className={`px-2 py-1 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                          cameraPreset === 'person'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                        }`}
                      >
                        <Footprints className="w-3 h-3" />
                        {cameraPreset === 'person' ? 'Pessoa ATIVO (5,1 km/h)' : 'Modo Pessoa (WASD)'}
                      </button>
                    </div>
                  </div>

                  {/* Controles de Solstício (Verão & Inverno), Alinhamento & Inclinação 3D */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-300">
                          Solstícios de Verão & Inverno + Orientação 3D
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {stonehengeReport.eventLocalDateFormatted}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            ['summer_solstice', '☀️ Solstício de Verão'],
                            ['winter_solstice', '❄️ Solstício de Inverno'],
                          ] as Array<[StonehengeEventType, string]>
                        ).map(([evId, label]) => (
                          <button
                            key={evId}
                            type="button"
                            onClick={() => onChangeStonehengeConfig?.({ eventType: evId })}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border cursor-pointer transition-colors ${
                              stonehengeConfig.eventType === evId
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-[10px] text-slate-500 font-mono mr-1">Equinócios:</span>
                        {(
                          [
                            ['spring_equinox', 'Equinócio Primavera'],
                            ['autumn_equinox', 'Equinócio Outono'],
                          ] as Array<[StonehengeEventType, string]>
                        ).map(([evId, label]) => (
                          <button
                            key={evId}
                            type="button"
                            onClick={() => onChangeStonehengeConfig?.({ eventType: evId })}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                              stonehengeConfig.eventType === evId
                                ? 'bg-amber-500/80 text-slate-950 border-amber-400 font-bold'
                                : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-[10px] text-slate-400 font-mono mr-1">Alinhar eixo ao:</span>
                        {(
                          [
                            ['sunrise', 'Nascer do Sol'],
                            ['sunset', 'Pôr do Sol'],
                            ['current_sun', 'Sol Atual'],
                          ] as Array<[StonehengeAlignmentTarget, string]>
                        ).map(([alId, label]) => (
                          <button
                            key={alId}
                            type="button"
                            onClick={() => onChangeStonehengeConfig?.({ targetAlignment: alId })}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer transition-colors ${
                              stonehengeConfig.targetAlignment === alId
                                ? 'bg-sky-500 text-slate-950 border-sky-400'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] font-mono">
                        <label className="space-y-0.5">
                          <span className="text-slate-400 block">
                            Tilt/Pitch: <strong className="text-amber-300">{stonehengeConfig.tiltDeg}°</strong>
                          </span>
                          <input
                            type="range"
                            min={-25}
                            max={25}
                            step={0.5}
                            value={stonehengeConfig.tiltDeg}
                            onChange={(e) =>
                              onChangeStonehengeConfig?.({ tiltDeg: Number(e.target.value) })
                            }
                            className="w-full accent-amber-400 cursor-pointer"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-slate-400 block">
                            Yaw Base: <strong className="text-sky-300">{stonehengeConfig.yawDeg}°</strong>
                          </span>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            step={1}
                            value={stonehengeConfig.yawDeg}
                            onChange={(e) =>
                              onChangeStonehengeConfig?.({ yawDeg: Number(e.target.value) })
                            }
                            className="w-full accent-sky-400 cursor-pointer"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">
                              Roll: <strong className="text-emerald-300">{stonehengeConfig.rollDeg}°</strong>
                            </span>
                            {(stonehengeConfig.tiltDeg !== 0 ||
                              stonehengeConfig.yawDeg !== 0 ||
                              stonehengeConfig.rollDeg !== 0) && (
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeStonehengeConfig?.({ tiltDeg: 0, yawDeg: 0, rollDeg: 0 })
                                }
                                className="text-[9px] text-rose-300 underline cursor-pointer"
                              >
                                Zerar
                              </button>
                            )}
                          </div>
                          <input
                            type="range"
                            min={-25}
                            max={25}
                            step={0.5}
                            value={stonehengeConfig.rollDeg}
                            onChange={(e) =>
                              onChangeStonehengeConfig?.({ rollDeg: Number(e.target.value) })
                            }
                            className="w-full accent-emerald-400 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Programação 36h (18:00 D-1 às 06:00 D+1) & Saltos de Horário */}
                    <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-emerald-300">
                          {stonehengeReport.activePhaseTitle}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Acordados: <strong className="text-white">{Math.round(stonehengeReport.awakeRatio * 100)}%</strong> · Câmeras:{' '}
                          <strong className="text-amber-300">{Math.round(stonehengeReport.recordingRatio * 100)}%</strong>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">
                        {stonehengeReport.activePhaseDescription}
                      </p>
                      <div className="text-[10px] font-mono text-cyan-200/90">
                        Atrações ativas: {stonehengeReport.culture.attractions.join(' · ')}
                      </div>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {stonehengeReport.milestones.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              onUpdateParams({ referenceDate: new Date(m.utcMs) })
                            }
                            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 hover:border-amber-400/60 text-[10px] font-mono cursor-pointer transition-colors"
                            title={`Saltar para ${m.shortTimeStr}`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1 text-[10px]">
                        <div className="bg-slate-900/90 border border-slate-800 rounded p-1.5">
                          <span className="text-amber-300 font-bold block">Vestimenta Local</span>
                          <span className="text-slate-300">{stonehengeReport.culture.attireStyle}</span>
                        </div>
                        <div className="bg-slate-900/90 border border-slate-800 rounded p-1.5">
                          <span className="text-sky-300 font-bold block">Música & Instrumentos</span>
                          <span className="text-slate-300">{stonehengeReport.culture.musicalInstruments}</span>
                        </div>
                        <div className="bg-slate-900/90 border border-slate-800 rounded p-1.5">
                          <span className="text-emerald-300 font-bold block">Culinária & Oferendas</span>
                          <span className="text-slate-300">{stonehengeReport.culture.culinaryAndOfferings}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Roteiro Cultural Completo do País (5 Etapas: Vigília Noturna -> Despertar -> Nascer/Meio-Dia/Pôr -> Encerramento) */}
                  <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-amber-200">
                        {stonehengeReport.culture.ritualTitle} — Roteiro Cultural ({stonehengeReport.culture.regionName})
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Vigília: {stonehengeReport.windowStartLocalFormatted} → {stonehengeReport.windowEndLocalFormatted}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                      {stonehengeReport.culture.ritualTimeline.map((item, idx) => (
                        <div
                          key={`${item.windowLabel}_${idx}`}
                          className="bg-slate-900/80 border border-slate-800 rounded p-2 space-y-1"
                        >
                          <div className="text-[10px] font-mono font-bold text-amber-400">
                            {item.windowLabel}
                          </div>
                          <div className="text-[11px] font-bold text-slate-100 leading-tight">
                            {item.title}
                          </div>
                          <p className="text-[10px] text-slate-400 leading-snug">
                            {item.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Explicação Técnica + Bloco JSON Limpo */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 space-y-1">
                      <div className="text-[10px] font-bold text-amber-300 uppercase font-mono">
                        Ângulo Solar & Efeito da Inclinação na Raiz 3D
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {stonehengeReport.orientationExplanation}
                      </p>
                      <div className="flex flex-wrap gap-3 text-[10px] font-mono text-slate-400 pt-1">
                        <span>Nascer: <strong className="text-amber-200">{stonehengeReport.sunriseLocalStr} ({stonehengeReport.sunriseAzimuthDeg}°)</strong></span>
                        <span>Meio-Dia Solar: <strong className="text-emerald-300">{stonehengeReport.solarNoonLocalStr} (Alt {stonehengeReport.solarNoonElevationDeg}°)</strong></span>
                        <span>Pôr: <strong className="text-orange-300">{stonehengeReport.sunsetLocalStr} ({stonehengeReport.sunsetAzimuthDeg}°)</strong></span>
                      </div>
                    </div>

                    <div className="bg-slate-950/95 border border-slate-800 rounded-lg p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-sky-300 uppercase font-mono">
                          Saída JSON — Posicionamento & Orientação Stonehenge
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyTextToClipboard(stonehengeReport.orientationJsonString, () => {
                              setStonehengeJsonCopied(true);
                              window.setTimeout(() => setStonehengeJsonCopied(false), 2200);
                            })
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border flex items-center gap-1 cursor-pointer transition-colors ${
                            stonehengeJsonCopied
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-sky-400/60'
                          }`}
                        >
                          {stonehengeJsonCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {stonehengeJsonCopied ? 'Copiado!' : 'Copiar JSON'}
                        </button>
                      </div>
                      <pre className="text-[10px] font-mono text-emerald-200 bg-slate-900/90 p-2 rounded border border-slate-800 overflow-x-auto leading-tight">
                        {stonehengeReport.orientationJsonString}
                      </pre>
                    </div>
                  </div>
                </div>
              )}

              {/* HORA SOLAR: RELÓGIO SOLAR 24H POR SOMBRA REAL + RELÓGIO SOLAR EQUATORIAL UNIVERSAL */}
              {viewMode === 'landscape' && sceneTheme === 'solar_time' && (() => {
                const isFloor = solarClockVersion === 'floor_horizontal';
                const isEquatorial = solarClockVersion === 'equatorial_universal';
                const isDigitalSolar = solarClockVersion === 'digital_civil_solar';
                const isWall = !isFloor && !isEquatorial && !isDigitalSolar;
                const effectiveDigitalSizeM = Math.max(0.1, Math.min(10.0, digitalSolarSizeMeters));
                const gnomonH = isFloor ? 5.0 : isEquatorial ? 2.08 : isDigitalSolar ? effectiveDigitalSizeM : 2.5;
                const { x: sx, y: sy, z: sz } = solarResults.lightVector3D;

                const autoAzDeg = solarParams.latitude < 0 ? 0 : 180;
                const effectiveWallAzDeg =
                  solarWallAzimuthDeg !== null && solarWallAzimuthDeg !== undefined
                    ? ((solarWallAzimuthDeg % 360) + 360) % 360
                    : autoAzDeg;
                const wallCompassLabel = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][
                  Math.round(effectiveWallAzDeg / 45) % 8
                ];

                const absLat = Math.min(90, Math.abs(solarParams.latitude));
                const isSouthHemi = solarParams.latitude < 0;
                const isEquator = Math.abs(solarParams.latitude) < 0.05;
                const eqDiscSlopeDeg = 90 - absLat;

                let localSunY = sy;
                let eqActiveFace: 'norte' | 'sul' | 'equinox' = 'equinox';

                if (isWall) {
                  const tiltDeg =
                    solarClockVersion === 'wall_vertical_90'
                      ? 90
                      : solarClockVersion === 'wall_tilted_675'
                        ? 67.5
                        : 45;
                  const tiltRad = (tiltDeg * Math.PI) / 180;
                  const rotY = Math.PI - (effectiveWallAzDeg * Math.PI) / 180;
                  const zAfterY = -sx * Math.sin(-rotY) + sz * Math.cos(-rotY);
                  localSunY = sy * Math.cos(-tiltRad) - zAfterY * Math.sin(-tiltRad);
                } else if (isEquatorial) {
                  const eqRotY = isSouthHemi ? 0 : Math.PI;
                  const eqTiltRad = (eqDiscSlopeDeg * Math.PI) / 180;
                  const zAfterY = -sx * Math.sin(-eqRotY) + sz * Math.cos(-eqRotY);
                  const upperNormDot = sy * Math.cos(-eqTiltRad) - zAfterY * Math.sin(-eqTiltRad);
                  localSunY = Math.abs(upperNormDot);
                  if (Math.abs(solarResults.declinationDeg) < 0.25 || localSunY <= 0.008) {
                    eqActiveFace = 'equinox';
                  } else {
                    const northSideLit = isSouthHemi ? upperNormDot < 0 : upperNormDot > 0;
                    eqActiveFace = northSideLit ? 'norte' : 'sul';
                  }
                }

                const altDeg = solarResults.solarAltitudeDeg;
                const shadowActive = altDeg > -0.5 && localSunY > 0.008;
                const behindWall = isWall && altDeg > 0 && localSunY <= 0.008;
                const cosIncidence = Math.sqrt(Math.max(0, 1 - localSunY * localSunY));
                const shadowLenMeters = shadowActive ? gnomonH * (cosIncidence / localSunY) : null;
                const shadowRatio = shadowLenMeters !== null ? shadowLenMeters / gnomonH : null;

                const effFloorAzDeg = ((solarFloorAzimuthDeg % 360) + 360) % 360;
                const floorCompassLabel = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][
                  Math.round(effFloorAzDeg / 45) % 8
                ];

                const handleAutoCalibrateEquatorialGps = () => {
                  if (!navigator.geolocation) {
                    setEqCalibMsg(
                      `Calibrado com meridiano ativo: Lat ${solarParams.latitude.toFixed(2)}°, Lon ${solarParams.longitude.toFixed(2)}°`
                    );
                    return;
                  }
                  setEqCalibMsg('Obtendo Latitude/Longitude exatas...');
                  navigator.geolocation.getCurrentPosition(
                    (pos) => {
                      const lat = Number(pos.coords.latitude.toFixed(4));
                      const lon = Number(pos.coords.longitude.toFixed(4));
                      onUpdateParams({ latitude: lat, longitude: lon, autoHistoricalTimezone: true });
                      setEqCalibMsg(`GPS calibrado: Lat ${lat.toFixed(2)}° · Lon ${lon.toFixed(2)}°`);
                    },
                    () => {
                      setEqCalibMsg(
                        `Calibrado para localização ativa: Lat ${solarParams.latitude.toFixed(2)}° · Lon ${solarParams.longitude.toFixed(2)}°`
                      );
                    },
                    { enableHighAccuracy: true, timeout: 6000 }
                  );
                };

                return (
                <div className="p-3 rounded-xl bg-slate-900/95 border border-amber-500/45 space-y-2.5 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="font-bold text-amber-300">
                        {isEquatorial
                          ? 'Relógio Solar Equatorial Universal (0°–90° · Dupla Face Norte/Sul)'
                          : isDigitalSolar
                            ? 'Hora Civil Digital Solar (Sombra Real Sem Tela · Base 10%)'
                            : 'Cenário Hora Solar · Relógio Solar 24 Horas (Escala 1:1 Real · Disco Solar 0,533°)'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 text-[10px]">
                        {isFloor ? (
                          <>
                            Chão: Topo (12:00) → <strong className="text-amber-300">{effFloorAzDeg.toFixed(1).replace(/\.0$/, '')}° ({floorCompassLabel})</strong> · H ={' '}
                            <strong className="text-emerald-300">5,00 m</strong>
                          </>
                        ) : isEquatorial ? (
                          <>
                            Suportes: <strong className="text-amber-300">{absLat.toFixed(2)}°</strong> · Disco:{' '}
                            <strong className="text-sky-300">{eqDiscSlopeDeg.toFixed(2)}°</strong> · Solar Local:{' '}
                            <strong className="text-emerald-300">10,00 m</strong>
                          </>
                        ) : isDigitalSolar ? (
                          <>
                            Mostrador:{' '}
                            <strong className="text-amber-300">
                              {effectiveDigitalSizeM < 1
                                ? `${(effectiveDigitalSizeM * 100).toFixed(0)} cm`
                                : `${effectiveDigitalSizeM.toFixed(2).replace('.', ',')} m`}
                            </strong>{' '}
                            · Base (10%):{' '}
                            <strong className="text-emerald-300">
                              {effectiveDigitalSizeM * 0.1 < 1
                                ? `${(effectiveDigitalSizeM * 10).toFixed(1).replace(/\.0$/, '')} cm`
                                : `${(effectiveDigitalSizeM * 0.1).toFixed(2).replace('.', ',')} m`}
                            </strong>{' '}
                            · Operadores: <strong className="text-sky-300">1,75 m</strong>
                          </>
                        ) : (
                          <>
                            Parede: Topo = <strong className="text-sky-300">00:00</strong> · Base ={' '}
                            <strong className="text-amber-300">12:00</strong> · H ={' '}
                            <strong className="text-emerald-300">2,50 m</strong>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded border font-bold ${
                          shadowActive
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            : behindWall
                              ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                        title="Comprimento físico exato L = H / tan(α) projetado pelo gnômon"
                      >
                        Sombra Real:{' '}
                        <strong>
                          {shadowActive && shadowLenMeters !== null && shadowRatio !== null
                            ? shadowLenMeters > 120
                              ? `> 120 m (Rasante)`
                              : `${shadowLenMeters.toFixed(2)} m (${shadowRatio.toFixed(2)}× H)`
                            : isEquatorial && altDeg > -0.5
                              ? 'EQUINÓCIO (Raio paralelo ao disco)'
                              : behindWall
                                ? 'ATRÁS DA PAREDE (Face na sombra própria)'
                                : 'OCULTA (Noite)'}
                        </strong>
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-amber-500/30 text-amber-300">
                        Hora Solar (LST): <strong>{solarResults.lstLocalFormatted}</strong>
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-sky-500/30 text-sky-300">
                        Hora Civil: <strong>{solarResults.localCivilTimeFormatted.split(' ')[1] || solarResults.localCivilTimeFormatted}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Version Switcher: Chão 24h vs Parede 90° vs Parede 67,5° vs Parede 45° vs Equatorial Universal */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-400 font-bold text-[10px] mr-1">Versão do Relógio:</span>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSolarClockVersion?.('floor_horizontal');
                          if (cameraPreset !== 'zenith' && cameraPreset !== 'drone' && cameraPreset !== 'person') {
                            onChangeCameraPreset('free360');
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs cursor-pointer transition-colors ${
                          solarClockVersion === 'floor_horizontal'
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-950 text-amber-200 border-amber-500/35 hover:bg-slate-800'
                        }`}
                        title="Relógio Solar de Chão horizontal com as 24 horas invertido (12:00 em cima, 00:00 embaixo), leitura pela sombra do gnômon"
                      >
                        Chão 24h (12:00 ↑ · 00:00 ↓)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSolarClockVersion?.('wall_vertical_90');
                          onChangeCameraPreset('free360');
                        }}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs cursor-pointer transition-colors ${
                          solarClockVersion === 'wall_vertical_90'
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-slate-950 text-sky-200 border-sky-500/35 hover:bg-slate-800'
                        }`}
                        title="Versão de Parede 100% Em Pé (90°) com escolha livre de 0° a 360°, leitura pela sombra do gnômon"
                      >
                        Parede 100% Em Pé (90°)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSolarClockVersion?.('wall_tilted_675');
                          onChangeCameraPreset('free360');
                        }}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs cursor-pointer transition-colors ${
                          solarClockVersion === 'wall_tilted_675'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-950 text-emerald-200 border-emerald-500/35 hover:bg-slate-800'
                        }`}
                        title="Versão de Parede Inclinada a 67,5° com escolha livre de 0° a 360°, leitura pela sombra do gnômon"
                      >
                        Parede Inclinada (67,5°)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSolarClockVersion?.('wall_tilted_45');
                          onChangeCameraPreset('free360');
                        }}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs cursor-pointer transition-colors ${
                          solarClockVersion === 'wall_tilted_45'
                            ? 'bg-violet-500 text-slate-950 border-violet-400'
                            : 'bg-slate-950 text-violet-200 border-violet-500/35 hover:bg-slate-800'
                        }`}
                        title="Versão de Parede Inclinada a 45° com escolha livre de 0° a 360°, leitura pela sombra do gnômon"
                      >
                        Parede Inclinada (45°)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSolarClockVersion?.('equatorial_universal');
                          onChangeCameraPreset('free360');
                        }}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs cursor-pointer transition-colors ${
                          solarClockVersion === 'equatorial_universal'
                            ? 'bg-rose-500 text-white border-rose-400 shadow-lg shadow-rose-500/20'
                            : 'bg-slate-950 text-rose-200 border-rose-500/40 hover:bg-slate-800'
                        }`}
                        title="Relógio Solar Equatorial Universal com suportes graduados 0°–90° pela |Latitude|, giro 180° por hemisfério, disco vertical 90° no Equador e alternância automática das faces Norte e Sul"
                      >
                        🌐 Equatorial Universal (0°–90°)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSolarClockVersion?.('digital_civil_solar');
                          onChangeCameraPreset('free360');
                        }}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-xs cursor-pointer transition-colors ${
                          solarClockVersion === 'digital_civil_solar'
                            ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-lg shadow-cyan-500/20'
                            : 'bg-slate-950 text-cyan-200 border-cyan-500/40 hover:bg-slate-800'
                        }`}
                        title="Relógio solar sem tela eletrônica com sombra física perfurada HH:MM no chão (ciclo 2,5m / exato 5m), base circular de 10% do tamanho do mostrador, tamanho livre de 10 cm a 10 m e operadores humanos de 1,75 m"
                      >
                        ⏱️ Hora Civil Digital Solar (10cm–10m)
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {isFloor ? (
                        <button
                          type="button"
                          onClick={() => onChangeCameraPreset(cameraPreset === 'zenith' ? 'free360' : 'zenith')}
                          className={`px-2.5 py-1 rounded-lg border font-bold text-[10px] cursor-pointer transition-colors ${
                            cameraPreset === 'zenith'
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-950 text-amber-300 border-amber-500/40 hover:bg-slate-800'
                          }`}
                        >
                          🔝 {cameraPreset === 'zenith' ? 'Voltar Órbita' : 'Ver de Cima (12:00 ↑ / 00:00 ↓)'}
                        </button>
                      ) : isEquatorial ? (
                        <span
                          className={`px-2.5 py-1 rounded-lg border font-bold text-[10px] ${
                            eqActiveFace === 'norte'
                              ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                              : eqActiveFace === 'sul'
                                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                                : 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                          }`}
                        >
                          {eqActiveFace === 'norte'
                            ? `Face Ativa: NORTE (δ = ${solarResults.declinationDeg.toFixed(2)}° > 0)`
                            : eqActiveFace === 'sul'
                              ? `Face Ativa: SUL (δ = ${solarResults.declinationDeg.toFixed(2)}° < 0)`
                              : `Transição Equinocial (δ = ${solarResults.declinationDeg.toFixed(2)}°)`}
                        </span>
                      ) : isDigitalSolar ? (
                        <span className="px-2.5 py-1 rounded-lg border font-bold text-[10px] bg-cyan-500/15 border-cyan-400/50 text-cyan-200">
                          {digitalSolarMeridianMode === 'local_solar'
                            ? 'Direção: Meridiano da Hora Local'
                            : digitalSolarMeridianMode === 'custom_meridian'
                              ? `Direção: Meridiano Exato (${Math.abs(digitalSolarTargetMeridianDeg).toFixed(2).replace('.', ',')}°${digitalSolarTargetMeridianDeg >= 0 ? 'E' : 'W'})`
                              : digitalSolarMeridianMode === 'civil_meridian'
                                ? `Modo 2: Meridiano do Fuso (${Math.abs(15 * (solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset)).toFixed(0)}°${(solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset) >= 0 ? 'E' : 'W'})`
                                : 'Modo 3: Hora Civil Oficial (+EoT)'}
                        </span>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-lg border font-bold text-[10px] ${
                            solarWallAzimuthDeg !== null
                              ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                              : solarParams.latitude < 0
                                ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                                : 'bg-orange-500/20 border-orange-400/50 text-orange-200'
                          }`}
                        >
                          {solarWallAzimuthDeg !== null
                            ? `Manual 360°: Virada p/ ${effectiveWallAzDeg.toFixed(1).replace(/\.0$/, '')}° (${wallCompassLabel})`
                            : solarParams.latitude < 0
                              ? 'Auto Hemisfério Sul: NORTE (0°)'
                              : 'Auto Hemisfério Norte: SUL (180°)'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onChangeCameraPreset(cameraPreset === 'person' ? 'free360' : 'person')}
                        className={`px-2.5 py-1 rounded-lg border font-bold text-[10px] cursor-pointer transition-colors ${
                          cameraPreset === 'person'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                        }`}
                      >
                        {cameraPreset === 'person' ? 'Modo Pessoa ATIVO' : 'Caminhar na Praça'}
                      </button>
                    </div>
                  </div>

                  {/* Controles específicos: Chão 24h vs Equatorial Universal vs Parede */}
                  {isFloor ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                        <span className="text-amber-300 font-bold text-[10px] whitespace-nowrap">
                          Orientação do Chão 24h (0°–360°):
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeSolarFloorAzimuthDeg?.(0)}
                          className={`px-2 py-0.5 rounded-lg border font-bold text-[10px] cursor-pointer transition-colors ${
                            Math.abs(effFloorAzDeg) < 0.01 || Math.abs(effFloorAzDeg - 360) < 0.01
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-950 text-amber-300 border-amber-500/40 hover:bg-slate-800'
                          }`}
                          title="Alinhar topo do mostrador (12:00) para 0° Norte (-Z) e base (00:00) para 180° Sul (+Z)"
                        >
                          Padrão 0° (12:00 ↑ N)
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          step={0.5}
                          value={effFloorAzDeg}
                          onChange={(e) => onChangeSolarFloorAzimuthDeg?.(parseFloat(e.target.value))}
                          className="flex-1 min-w-[120px] max-w-[240px] accent-amber-400 cursor-pointer"
                          title="Gire o mostrador do Relógio de Chão 24h em qualquer ângulo de 0° a 360° sob a sombra solar real"
                        />
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={360}
                            step={0.5}
                            value={Number(effFloorAzDeg.toFixed(1))}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              if (!Number.isNaN(parsed)) {
                                onChangeSolarFloorAzimuthDeg?.(Math.max(0, Math.min(360, parsed)));
                              }
                            }}
                            className="w-16 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-amber-300 font-bold text-[11px] text-center focus:outline-none focus:border-amber-400"
                            aria-label="Orientação do relógio de chão 24h em graus (0 a 360)"
                          />
                          <span className="text-slate-400 font-bold text-[10px]">
                            ° ({floorCompassLabel})
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {[
                          { deg: 0, label: '0° N' },
                          { deg: 45, label: '45° NE' },
                          { deg: 90, label: '90° L' },
                          { deg: 135, label: '135° SE' },
                          { deg: 180, label: '180° S' },
                          { deg: 225, label: '225° SO' },
                          { deg: 270, label: '270° O' },
                          { deg: 315, label: '315° NO' },
                          { deg: 360, label: '360° N' },
                        ].map((item) => {
                          const isSelected = Math.abs(effFloorAzDeg - item.deg) < 0.01;
                          return (
                            <button
                              key={item.deg}
                              type="button"
                              onClick={() => onChangeSolarFloorAzimuthDeg?.(item.deg)}
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-amber-500/40 hover:text-amber-200'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : isEquatorial ? (() => {
                    const eqOffsetH =
                      solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;
                    const eqCivilCenterLon = 15 * eqOffsetH;
                    let eqDeltaLonDeg = ((eqCivilCenterLon - solarParams.longitude + 540) % 360) - 180;
                    if (Math.abs(eqDeltaLonDeg - 180) < 0.001) eqDeltaLonDeg = -180;
                    const eqActiveShiftDeg = equatorialMeridianMode === 'civil_meridian' ? eqDeltaLonDeg : 0;
                    const eqTotalMin =
                      (((solarResults.lstLocalMinutes + eqActiveShiftDeg * 4) % 1440) + 1440) % 1440;
                    const eqTotalSec = Math.round(eqTotalMin * 60) % 86400;
                    const eqReadHMS = `${Math.floor(eqTotalSec / 3600).toString().padStart(2, '0')}:${Math.floor((eqTotalSec % 3600) / 60).toString().padStart(2, '0')}:${(eqTotalSec % 60).toString().padStart(2, '0')}`;
                    const eqTzAbbrev =
                      solarResults.historicalTimezoneInfo?.timezoneAbbrev ||
                      `UTC${eqOffsetH >= 0 ? '+' : ''}${eqOffsetH}`;
                    const fmtEqLon = (d: number) =>
                      `${Math.abs(d).toFixed(2).replace('.', ',')}°${d >= 0 ? 'E' : 'W'}`;

                    return (
                    <div className="space-y-2 pt-1.5 border-t border-slate-800/80">
                      {/* Seletor de Meridiano do Equatorial Universal: Hora Solar Local Fixa vs Fuso Horário Civil */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onChangeEquatorialMeridianMode?.('local_solar')}
                          className={`text-left p-2 rounded-lg border cursor-pointer transition-all ${
                            equatorialMeridianMode === 'local_solar'
                              ? 'bg-amber-500/15 border-amber-400 text-amber-100 shadow-md shadow-amber-500/10'
                              : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-amber-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[11px] text-amber-300">
                              Hora Solar Local Fixa (Sem Inclinação Lateral)
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                              0,00°
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Mostrador alinhado reto no meridiano geográfico local ({fmtEqLon(solarParams.longitude)}). Leitura solar local: <strong className="text-white">{solarResults.lstLocalFormatted}</strong>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onChangeEquatorialMeridianMode?.('civil_meridian')}
                          className={`text-left p-2 rounded-lg border cursor-pointer transition-all ${
                            equatorialMeridianMode === 'civil_meridian'
                              ? 'bg-sky-500/15 border-sky-400 text-sky-100 shadow-md shadow-sky-500/10'
                              : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-sky-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[11px] text-sky-300">
                              Meridiano do Fuso Horário Civil ({eqTzAbbrev} · Inclina p/ o Lado)
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                              {eqDeltaLonDeg >= 0 ? '+' : ''}{eqDeltaLonDeg.toFixed(2).replace('.', ',')}°
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Inclina o disco lateralmente para o meridiano oficial do fuso local ({fmtEqLon(eqCivilCenterLon)}). Hora solar no fuso: <strong className="text-white">{eqReadHMS}</strong>
                          </div>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[10px]">
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                          <div className="text-slate-400">Meridiano Seguido &amp; Inclinação</div>
                          <div className="text-xs font-bold text-white mt-0.5">
                            {equatorialMeridianMode === 'civil_meridian'
                              ? `Fuso ${eqTzAbbrev} (${eqDeltaLonDeg >= 0 ? '+' : ''}${eqDeltaLonDeg.toFixed(2).replace('.', ',')}° ${eqDeltaLonDeg >= 0 ? 'Leste' : 'Oeste'})`
                              : `Solar Local Fixa (${fmtEqLon(solarParams.longitude)})`}
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-amber-500/35">
                          <div className="text-slate-400">Suportes Laterais (0°–90°)</div>
                          <div className="text-xs font-bold text-amber-300 mt-0.5">
                            |Lat| = {absLat.toFixed(2)}° (Disco {eqDiscSlopeDeg.toFixed(2)}°)
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-sky-500/35">
                          <div className="text-slate-400">Giro da Base &amp; Gnômon Polar</div>
                          <div className="text-xs font-bold text-sky-300 mt-0.5">
                            {isEquator
                              ? 'Equador (0°): Disco 90° Vertical'
                              : isSouthHemi
                                ? 'Hem. Sul (Base 0°): Polo Sul Celeste'
                                : 'Hem. Norte (Base 180°): Polo Norte Celeste'}
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-rose-500/35">
                          <div className="text-slate-400">Leitura no Equatorial &amp; Face</div>
                          <div className="text-xs font-bold text-rose-300 mt-0.5">
                            {eqReadHMS} · {eqActiveFace === 'norte' ? 'Face Norte' : eqActiveFace === 'sul' ? 'Face Sul' : 'Equinócio'}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleAutoCalibrateEquatorialGps}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-bold text-[10px] cursor-pointer flex items-center gap-1"
                            title="Detectar automaticamente Latitude/Longitude via GPS do usuário e calibrar o Equatorial Universal"
                          >
                            <Navigation className="w-3 h-3" />
                            Obter GPS &amp; Calibrar Meridiano
                          </button>
                          {eqCalibMsg && (
                            <span className="text-[10px] text-emerald-300 px-2 py-0.5 rounded bg-slate-950 border border-emerald-500/30">
                              {eqCalibMsg}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[10px] text-slate-400 mr-1">Testar Latitudes:</span>
                          {[
                            { label: 'Equador 0° (Disco 90°)', lat: 0, lon: -51.07, tz: 'America/Belem' },
                            { label: 'Sul -23,55°', lat: -23.5505, lon: -46.6333, tz: 'America/Sao_Paulo' },
                            { label: 'Madrid +40,4° (Fuso +18,7°)', lat: 40.4168, lon: -3.7038, tz: 'Europe/Madrid' },
                            { label: 'Polo +89,9° (Disco 0°)', lat: 89.9, lon: 0, tz: 'UTC' },
                          ].map((p) => (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() =>
                                onUpdateParams({
                                  latitude: p.lat,
                                  longitude: p.lon,
                                  timeZoneId: p.tz,
                                  timezoneSystemMode: 'noaa_official',
                                  autoHistoricalTimezone: true,
                                })
                              }
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                                Math.abs(solarParams.latitude - p.lat) < 0.2
                                  ? 'bg-rose-500 text-white border-rose-400'
                                  : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-rose-400/50'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Relógio Civil Digital Incandescente 1,00 m (XX:XX:XX XX/XX/XXXX) + Seletor Direto de Fuso UTC / NOAA / UTC+0 / Local */}
                      {(() => {
                        const cd = solarResults.localCivilTimeDate;
                        const incanHMS =
                          `${cd.getUTCHours().toString().padStart(2, '0')}:` +
                          `${cd.getUTCMinutes().toString().padStart(2, '0')}:` +
                          `${cd.getUTCSeconds().toString().padStart(2, '0')}`;
                        const incanDMY =
                          `${cd.getUTCDate().toString().padStart(2, '0')}/` +
                          `${(cd.getUTCMonth() + 1).toString().padStart(2, '0')}/` +
                          `${cd.getUTCFullYear().toString().padStart(4, '0')}`;
                        const activeMode = solarParams.timezoneSystemMode || 'noaa_official';
                        const fmtUtcVal = (h: number) => {
                          const sign = h >= 0 ? '+' : '-';
                          const abs = Math.abs(h);
                          const whole = Math.floor(abs);
                          const mins = Math.round((abs - whole) * 60);
                          return mins === 0
                            ? `UTC${sign}${whole}`
                            : `UTC${sign}${whole}:${mins.toString().padStart(2, '0')}`;
                        };
                        const handleApplyUserLocalCivilTimezone = () => {
                          const deviceTz =
                            typeof Intl !== 'undefined'
                              ? Intl.DateTimeFormat().resolvedOptions().timeZone
                              : undefined;
                          const deviceOffset = -new Date().getTimezoneOffset() / 60;
                          if (deviceTz) {
                            onUpdateParams({
                              timezoneSystemMode: 'noaa_official',
                              timeZoneId: deviceTz,
                              civilTimezoneOffset: deviceOffset,
                              autoHistoricalTimezone: true,
                            });
                            setEqCalibMsg(
                              `Fuso civil local aplicado: ${deviceTz} (${fmtUtcVal(deviceOffset)})`
                            );
                          } else {
                            onUpdateParams({
                              timezoneSystemMode: 'manual_custom',
                              civilTimezoneOffset: deviceOffset,
                              timeZoneId: 'Custom',
                              autoHistoricalTimezone: false,
                            });
                            setEqCalibMsg(`Fuso civil local aplicado: ${fmtUtcVal(deviceOffset)}`);
                          }
                          if (typeof navigator !== 'undefined' && navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                              (pos) => {
                                const lat = Number(pos.coords.latitude.toFixed(4));
                                const lon = Number(pos.coords.longitude.toFixed(4));
                                const noaaGuess = classifyNoaaTimezone(lat, lon);
                                onUpdateParams({
                                  latitude: lat,
                                  longitude: lon,
                                  timezoneSystemMode: 'noaa_official',
                                  timeZoneId: deviceTz || noaaGuess.timeZoneId,
                                  autoHistoricalTimezone: true,
                                });
                                setEqCalibMsg(
                                  `Local da pessoa aplicado: ${noaaGuess.locationName} (${deviceTz || noaaGuess.timeZoneId})`
                                );
                              },
                              () => {
                                // Mantém o fuso IANA/UTC do dispositivo já aplicado acima
                              },
                              { enableHighAccuracy: false, timeout: 4500 }
                            );
                          }
                        };

                        return (
                          <div className="p-2.5 rounded-lg bg-slate-950/90 border border-amber-500/40 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                                <div>
                                  <div className="text-[11px] font-bold text-amber-300">
                                    Relógio Civil Digital Incandescente (1,00 m) · {incanHMS} · {incanDMY}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {isSouthHemi
                                      ? 'Hem. Sul: à Esquerda virado p/ Sul (+Z) · Solar Local 10 m à Direita'
                                      : 'Hem. Norte: à Esquerda virado p/ Norte (-Z) · Trocado c/ Solar Local 10 m à Direita'}
                                  </div>
                                </div>
                              </div>
                              <div className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-200 font-bold text-[10px]">
                                {eqTzAbbrev} · {fmtUtcVal(eqOffsetH)}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateParams({
                                    timezoneSystemMode: 'utc_standard',
                                    civilTimezoneOffset: 0,
                                    timeZoneId: 'UTC',
                                    autoHistoricalTimezone: false,
                                  })
                                }
                                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                  activeMode === 'utc_standard' || (activeMode === 'manual_custom' && Math.abs(eqOffsetH) < 0.01)
                                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                                    : 'bg-slate-900 text-amber-200 border-amber-500/40 hover:bg-slate-800'
                                }`}
                              >
                                UTC+0
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const noaa = classifyNoaaTimezone(solarParams.latitude, solarParams.longitude);
                                  onUpdateParams({
                                    timezoneSystemMode: 'noaa_official',
                                    timeZoneId: noaa.timeZoneId,
                                    autoHistoricalTimezone: true,
                                  });
                                  setEqCalibMsg(`NOAA Oficial: ${noaa.locationName} (${noaa.timeZoneId})`);
                                }}
                                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                  activeMode === 'noaa_official'
                                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                                    : 'bg-slate-900 text-sky-200 border-sky-500/40 hover:bg-slate-800'
                                }`}
                              >
                                Sistema NOAA Oficial
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateParams({
                                    timezoneSystemMode: 'noaa_nautical',
                                    autoHistoricalTimezone: false,
                                  })
                                }
                                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                  activeMode === 'noaa_nautical'
                                    ? 'bg-indigo-500 text-white border-indigo-400'
                                    : 'bg-slate-900 text-indigo-200 border-indigo-500/40 hover:bg-slate-800'
                                }`}
                              >
                                NOAA Náutico (15°)
                              </button>

                              <button
                                type="button"
                                onClick={handleApplyUserLocalCivilTimezone}
                                className="px-2 py-1 rounded border bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/60 text-emerald-200 font-bold text-[10px] cursor-pointer flex items-center gap-1"
                                title="Detecta o fuso horário civil do local onde você está e aplica no relógio"
                              >
                                <MapPin className="w-3 h-3" />
                                Fuso Civil do Meu Local (Aplicar)
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setTimezoneModalTab('systems');
                                  setIsTimezoneModalOpen(true);
                                }}
                                className="px-2 py-1 rounded border bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer flex items-center gap-1"
                              >
                                <Globe className="w-3 h-3 text-sky-400" />
                                Escolher Fuso NOAA / Lista
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/70">
                              <span className="text-[10px] text-slate-400 font-bold">Trocar Fuso UTC:</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = Math.max(-12, Math.round((eqOffsetH - 1) * 4) / 4);
                                  onUpdateParams({
                                    timezoneSystemMode: 'manual_custom',
                                    civilTimezoneOffset: next,
                                    timeZoneId: 'Custom',
                                    autoHistoricalTimezone: false,
                                  });
                                }}
                                className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400 text-[10px] font-bold cursor-pointer"
                              >
                                -1h
                              </button>
                              <input
                                type="number"
                                min={-12}
                                max={14}
                                step={0.5}
                                value={Number(eqOffsetH.toFixed(2))}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  if (!Number.isNaN(val)) {
                                    const clamped = Math.max(-12, Math.min(14, val));
                                    onUpdateParams({
                                      timezoneSystemMode: clamped === 0 ? 'utc_standard' : 'manual_custom',
                                      civilTimezoneOffset: clamped,
                                      timeZoneId: clamped === 0 ? 'UTC' : 'Custom',
                                      autoHistoricalTimezone: false,
                                    });
                                  }
                                }}
                                className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold text-[10px] text-center focus:outline-none focus:border-amber-400"
                                aria-label="Fuso UTC personalizado (-12 a +14)"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = Math.min(14, Math.round((eqOffsetH + 1) * 4) / 4);
                                  onUpdateParams({
                                    timezoneSystemMode: 'manual_custom',
                                    civilTimezoneOffset: next,
                                    timeZoneId: 'Custom',
                                    autoHistoricalTimezone: false,
                                  });
                                }}
                                className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400 text-[10px] font-bold cursor-pointer"
                              >
                                +1h
                              </button>
                              {[-8, -5, -4, -3, -2, 0, 1, 2, 3, 5.5, 9].map((h) => (
                                <button
                                  key={h}
                                  type="button"
                                  onClick={() =>
                                    onUpdateParams({
                                      timezoneSystemMode: h === 0 ? 'utc_standard' : 'manual_custom',
                                      civilTimezoneOffset: h,
                                      timeZoneId: h === 0 ? 'UTC' : 'Custom',
                                      autoHistoricalTimezone: false,
                                    })
                                  }
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                    Math.abs(eqOffsetH - h) < 0.01 &&
                                    (activeMode === 'manual_custom' || activeMode === 'utc_standard')
                                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-amber-400/50'
                                  }`}
                                >
                                  {fmtUtcVal(h)}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Cor Branca no Topo (Equinócio ao Meio-Dia Solar) + 100 Pessoas & Fogos (12x1, 6x1, 3x1, 2x1, Tudo) */}
                      {(() => {
                        const isWhiteTopNoon =
                          Math.abs(solarResults.declinationDeg) <= 0.45 &&
                          Math.abs(solarResults.lstLocalMinutes - 720) <= 22 &&
                          solarResults.solarAltitudeDeg > -0.5;
                        const curSeason = solarResults.seasonInfo.seasonName;
                        const isSpring = curSeason === 'Primavera';
                        const isAutumn = curSeason === 'Outono';
                        const crowdVisibleNow =
                          eqCrowdEnabled && (isSpring || isAutumn || isWhiteTopNoon);

                        const buildSolarNoonForDate = (year: number, monthIdx: number, day: number, targetLstHour = 12) => {
                          const utcMs = Date.UTC(year, monthIdx, day, 0, 0, 0) + (targetLstHour - solarParams.longitude / 15) * 3600000;
                          return new Date(utcMs);
                        };

                        return (
                          <div className="p-2.5 rounded-lg bg-slate-950/90 border border-slate-700/80 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                                <div>
                                  <div className="text-[11px] font-bold text-white flex flex-wrap items-center gap-1.5">
                                    <span>Cor Branca no Topo · Povo (100 Pessoas) &amp; Fogos (4×1, 12×1, 12×3, 6×1, 3×1, 2×1, etc.)</span>
                                    {isWhiteTopNoon && (
                                      <span className="px-1.5 py-0.5 rounded bg-white text-slate-950 font-extrabold text-[9px]">
                                        ⚪ COR BRANCA EM CIMA ATIVA (MEIO-DIA SOLAR)
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {!eqCrowdEnabled
                                      ? 'Multidão e fogos INABILITADOS pelo usuário.'
                                      : isAutumn
                                        ? 'Outono Local: 100 pessoas paradas (70 na praça + 30 até 10 m fora) · 75 tristes (75%) · 25 felizes (25%) · 6 soltam fogos (25% das felizes).'
                                        : isSpring
                                          ? 'Início/Primavera Local: 100 pessoas comemorando (70 na praça + 30 até 10 m fora) · 25 soltam fogos (25%).'
                                          : isWhiteTopNoon
                                            ? 'Meio-Dia Solar do Equinócio: 100 pessoas reunidas comemorando · 25 soltam fogos.'
                                            : 'Aguardando Primavera, Outono ou Meio-Dia Solar com Sol passando reto em cima (δ ≈ 0°).'}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={onToggleEqCrowdEnabled}
                                className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors shrink-0 ${
                                  eqCrowdEnabled
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                                }`}
                              >
                                {eqCrowdEnabled ? '✅ Habilitado (100 Pessoas + Fogos)' : '⛔ Inabilitado'}
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span
                                className={`px-2 py-0.5 rounded border font-bold ${
                                  crowdVisibleNow
                                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-400'
                                }`}
                              >
                                Status: {crowdVisibleNow ? '100 Pessoas Visíveis (Praça + 10m fora)' : 'Praça Vazia'}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateParams({
                                    referenceDate: buildSolarNoonForDate(2026, 2, 20, 12),
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 border border-white/45 text-white font-bold cursor-pointer"
                              >
                                ⚪ Cor Branca (12:00 Sol Equinócio)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateParams({
                                    referenceDate: buildSolarNoonForDate(
                                      2026,
                                      solarParams.latitude < 0 ? 8 : 2,
                                      solarParams.latitude < 0 ? 23 : 21,
                                      17.85
                                    ),
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-bold cursor-pointer"
                              >
                                🌸 Início da Primavera Local
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateParams({
                                    referenceDate: buildSolarNoonForDate(
                                      2026,
                                      solarParams.latitude < 0 ? 2 : 8,
                                      solarParams.latitude < 0 ? 21 : 23,
                                      17.85
                                    ),
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-orange-500/20 hover:bg-orange-500/35 border border-orange-400/50 text-orange-200 font-bold cursor-pointer"
                              >
                                🍂 Outono (75% Triste / 25% Feliz)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateParams({
                                    latitude: 0,
                                    axialTilt: 23.44,
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-teal-500/20 hover:bg-teal-500/35 border border-teal-400/50 text-teal-200 font-bold cursor-pointer"
                              >
                                🌴 Lat 0° (Estação Equatorial)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateParams({
                                    latitude: 0,
                                    axialTilt: 50,
                                    referenceDate: new Date(Date.UTC(2026, 5, 21, 12, 0, 0)),
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 font-bold cursor-pointer"
                              >
                                ❄️ Inverno Equatorial (Eixo 50° / Sol ±45°+)
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    );
                  })() : isDigitalSolar ? (() => {
                    const offsetH =
                      solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;
                    const civilCenterLon = 15 * offsetH;
                    let deltaLonDeg = ((civilCenterLon - solarParams.longitude + 540) % 360) - 180;
                    if (Math.abs(deltaLonDeg - 180) < 0.001) deltaLonDeg = -180;
                    let deltaCustomLonDeg =
                      ((digitalSolarTargetMeridianDeg - solarParams.longitude + 540) % 360) - 180;
                    if (Math.abs(deltaCustomLonDeg - 180) < 0.001) deltaCustomLonDeg = -180;
                    const eotMin = solarResults.equationOfTimeMinutes;
                    const eotDeg = eotMin * 0.25;
                    const activeShiftDeg =
                      digitalSolarMeridianMode === 'local_solar'
                        ? 0
                        : digitalSolarMeridianMode === 'civil_meridian'
                          ? deltaLonDeg
                          : digitalSolarMeridianMode === 'custom_meridian'
                            ? deltaCustomLonDeg
                            : deltaLonDeg - eotDeg;
                    const fmtMeridian = (deg: number) =>
                      `${Math.abs(deg).toFixed(2).replace('.', ',')}°${deg >= 0 ? 'E' : 'W'}`;

                    const activeEffMin =
                      (((solarResults.lstLocalMinutes + activeShiftDeg * 4) % 1440) + 1440) % 1440;
                    const prev5Min = Math.floor(activeEffMin / 5) * 5;
                    const next5Min = (prev5Min + 5) % 1440;
                    const remMin = activeEffMin - prev5Min;
                    const fmtHM = (m: number) => {
                      const mn = ((Math.round(m) % 1440) + 1440) % 1440;
                      return `${Math.floor(mn / 60).toString().padStart(2, '0')}:${(mn % 60).toString().padStart(2, '0')}`;
                    };
                    const fmtHMS = (m: number) => {
                      const sTot = Math.round(((m % 1440) + 1440) % 1440 * 60) % 86400;
                      const hh = Math.floor(sTot / 3600);
                      const mm = Math.floor((sTot % 3600) / 60);
                      const ss = sTot % 60;
                      return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')}`;
                    };
                    const exactNow = remMin <= 0.14 || remMin >= 4.86;
                    const tzAbbrev = solarResults.historicalTimezoneInfo?.timezoneAbbrev || `UTC${offsetH >= 0 ? '+' : ''}${offsetH}`;

                    const shiftMinutes = (deltaM: number) => {
                      const nextDate = new Date(solarParams.referenceDate.getTime() + deltaM * 60000);
                      onUpdateParams({ referenceDate: nextDate });
                    };

                    return (
                    <div className="space-y-2.5 pt-1.5 border-t border-slate-800/80">
                      {/* Seletor Contínuo de Tamanho (10 cm a 10 m) e Base Circular de 10% */}
                      <div className="p-2 rounded-lg bg-slate-950/90 border border-amber-500/35 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-amber-300 font-bold text-[10px] uppercase tracking-wide">
                            Tamanho do Mostrador (10 cm a 10 m) · Base no Chão = 10% (Sem Tela)
                          </span>
                          <div className="flex flex-wrap items-center gap-2 text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-200">
                              Mostrador:{' '}
                              <strong>
                                {effectiveDigitalSizeM < 1
                                  ? `${(effectiveDigitalSizeM * 100).toFixed(0)} cm`
                                  : `${effectiveDigitalSizeM.toFixed(2).replace('.', ',')} m`}
                              </strong>
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-emerald-500/40 text-emerald-300">
                              Base Circular (10%):{' '}
                              <strong>
                                Ø{' '}
                                {effectiveDigitalSizeM * 0.1 < 1
                                  ? `${(effectiveDigitalSizeM * 10).toFixed(1).replace(/\.0$/, '')} cm`
                                  : `${(effectiveDigitalSizeM * 0.1).toFixed(2).replace('.', ',')} m`}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="range"
                            min={0.1}
                            max={10.0}
                            step={0.01}
                            value={effectiveDigitalSizeM}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              if (!Number.isNaN(v)) {
                                onChangeDigitalSolarSizeMeters?.(Math.max(0.1, Math.min(10.0, v)));
                              }
                            }}
                            className="flex-1 min-w-[140px] accent-amber-400 cursor-pointer"
                            aria-label="Tamanho do mostrador solar entre 10 cm e 10 m"
                          />
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0.1}
                              max={10.0}
                              step={0.05}
                              value={Number(effectiveDigitalSizeM.toFixed(2))}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isNaN(v)) {
                                  onChangeDigitalSolarSizeMeters?.(Math.max(0.1, Math.min(10.0, v)));
                                }
                              }}
                              className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold text-[11px] text-center focus:outline-none focus:border-amber-400"
                              aria-label="Tamanho em metros (0.10 a 10.00)"
                            />
                            <span className="text-[10px] text-slate-400 font-bold">m</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {[
                              { label: '10 cm', val: 0.1 },
                              { label: '25 cm', val: 0.25 },
                              { label: '50 cm', val: 0.5 },
                              { label: '1 m', val: 1.0 },
                              { label: '2,5 m', val: 2.5 },
                              { label: '5 m', val: 5.0 },
                              { label: '10 m', val: 10.0 },
                            ].map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => onChangeDigitalSolarSizeMeters?.(preset.val)}
                                className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                  Math.abs(effectiveDigitalSizeM - preset.val) < 0.015
                                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/50'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Seletor de 3 Modos de Referência de Meridiano (Dispara animação <=10s com operadores 1,75m) */}
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <span className="text-cyan-300 font-bold text-[10px] uppercase tracking-wide">
                            Seletor de Meridiano &amp; Reposicionamento Físico (Operadores 1,75 m · ≤ 10 s)
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Leitura 100% pela sombra real sem tela · A troca aciona as travas e gira a base de 10% nos trilhos
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => onChangeDigitalSolarMeridianMode?.('local_solar')}
                            className={`text-left p-2 rounded-lg border cursor-pointer transition-all ${
                              digitalSolarMeridianMode === 'local_solar'
                                ? 'bg-amber-500/15 border-amber-400 text-amber-100 shadow-md shadow-amber-500/10'
                                : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-amber-500/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-[11px] text-amber-300">
                                Modo 1 – Hora Solar Local
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                                0,0°
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-1">
                              Aponta para Norte/Sul verdadeiro ({Math.abs(solarParams.longitude).toFixed(2)}°{solarParams.longitude >= 0 ? 'E' : 'W'}). Meio-dia exato às 12:00 LST.
                            </div>
                            <div className="text-xs font-bold text-white mt-1">
                              Projeção: {solarResults.lstLocalFormatted}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onChangeDigitalSolarMeridianMode?.('civil_meridian')}
                            className={`text-left p-2 rounded-lg border cursor-pointer transition-all ${
                              digitalSolarMeridianMode === 'civil_meridian'
                                ? 'bg-sky-500/15 border-sky-400 text-sky-100 shadow-md shadow-sky-500/10'
                                : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-sky-500/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-[11px] text-sky-300">
                                Modo 2 – Meridiano do Fuso Civil
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                                {deltaLonDeg >= 0 ? '+' : ''}{deltaLonDeg.toFixed(1)}°
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-1">
                              Gira p/ meridiano central do fuso {tzAbbrev} ({Math.abs(civilCenterLon).toFixed(0)}°{civilCenterLon >= 0 ? 'E' : 'W'}).
                            </div>
                            <div className="text-xs font-bold text-white mt-1">
                              Solar no Fuso: {fmtHMS(solarResults.lstLocalMinutes + deltaLonDeg * 4)}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onChangeDigitalSolarMeridianMode?.('civil_official')}
                            className={`text-left p-2 rounded-lg border cursor-pointer transition-all ${
                              digitalSolarMeridianMode === 'civil_official'
                                ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100 shadow-md shadow-cyan-500/10'
                                : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-cyan-500/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-[11px] text-cyan-300">
                                Modo 3 – Hora Civil Oficial (+EoT)
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                                {(deltaLonDeg - eotDeg) >= 0 ? '+' : ''}{(deltaLonDeg - eotDeg).toFixed(1)}°
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-1">
                              Compensa longitude + Equação do Tempo ({eotMin >= 0 ? '+' : ''}{eotMin.toFixed(1)}m) p/ hora civil exata.
                            </div>
                            <div className="text-xs font-bold text-white mt-1">
                              Civil Exata: {solarResults.localCivilTimeFormatted.split(' ')[1] || solarResults.localCivilTimeFormatted}
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Ciclo Óptico 2,5m / 5m + Simulação de Horário */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] text-slate-400">
                              Ciclo Óptico no Chão (2,5m / Múltiplos Exatos de 5m)
                            </div>
                            <div className="text-xs font-bold text-amber-300 mt-0.5">
                              {exactNow
                                ? `✔ Nitidez Absoluta: ${fmtHM(remMin >= 4.86 ? next5Min : prev5Min)} (Múltiplo de 5 min)`
                                : remMin < 2.5
                                  ? `Foco ${fmtHM(prev5Min)} · Transição 2,5m em ${(2.5 - remMin).toFixed(1)} min`
                                  : `Transição 2,5m → ${fmtHM(next5Min)} (Exato em ${(5.0 - remMin).toFixed(1)} min)`}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => shiftMinutes(-5)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
                            >
                              -5m
                            </button>
                            <button
                              type="button"
                              onClick={() => shiftMinutes(-2.5)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-sky-300 cursor-pointer"
                            >
                              -2,5m
                            </button>
                            <button
                              type="button"
                              onClick={() => shiftMinutes(2.5)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-sky-300 cursor-pointer"
                            >
                              +2,5m
                            </button>
                            <button
                              type="button"
                              onClick={() => shiftMinutes(5)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-amber-300 cursor-pointer"
                            >
                              +5m
                            </button>
                            <button
                              type="button"
                              onClick={() => onJumpToEvent('noon')}
                              className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[10px] font-bold text-amber-200 cursor-pointer"
                            >
                              12:00 Sol
                            </button>
                            <button
                              type="button"
                              onClick={() => onGoLiveNow?.()}
                              className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[10px] font-bold text-emerald-200 cursor-pointer"
                            >
                              Ao Vivo
                            </button>
                          </div>
                        </div>

                        {/* Direção Exclusiva do Relógio: Meridiano Exato Escolhido ou Hora Local (Sem Latitude) */}
                        <div
                          className={`p-2 rounded-lg bg-slate-950/90 border space-y-1.5 ${
                            digitalSolarMeridianMode === 'custom_meridian'
                              ? 'border-amber-400/80 shadow-md shadow-amber-500/10'
                              : 'border-slate-800'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">
                              Direção do Relógio · Meridiano Exato &amp; Hora Local
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                              Desvio na Base: {activeShiftDeg >= 0 ? '+' : ''}
                              {activeShiftDeg.toFixed(2).replace('.', ',')}° · {fmtHMS(activeEffMin)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onChangeDigitalSolarMeridianMode?.('local_solar')}
                              className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                digitalSolarMeridianMode === 'local_solar'
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                  : 'bg-emerald-500/15 hover:bg-emerald-500/30 border-emerald-500/40 text-emerald-200'
                              }`}
                              title="Aponta o relógio exatamente para o meridiano da Hora Local atual"
                            >
                              Hora Local ({fmtMeridian(solarParams.longitude)})
                            </button>
                            {[
                              { label: '0° UTC', lon: 0 },
                              { label: '45°W (BRT)', lon: -45 },
                              { label: '60°W (AMT)', lon: -60 },
                              { label: '75°W (EST)', lon: -75 },
                              { label: '15°E (CET)', lon: 15 },
                              { label: '135°E (JST)', lon: 135 },
                            ].map((mPreset) => {
                              const isSelected =
                                digitalSolarMeridianMode === 'custom_meridian' &&
                                Math.abs(digitalSolarTargetMeridianDeg - mPreset.lon) < 0.05;
                              return (
                                <button
                                  key={mPreset.label}
                                  type="button"
                                  onClick={() => {
                                    onChangeDigitalSolarTargetMeridianDeg?.(mPreset.lon);
                                    onChangeDigitalSolarMeridianMode?.('custom_meridian');
                                  }}
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                    isSelected
                                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/50'
                                  }`}
                                >
                                  {mPreset.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[10px]">
                            <label className="text-slate-300 font-bold whitespace-nowrap">
                              Meridiano Exato:
                            </label>
                            <input
                              type="range"
                              min={-180}
                              max={180}
                              step={0.25}
                              value={
                                digitalSolarMeridianMode === 'local_solar'
                                  ? solarParams.longitude
                                  : digitalSolarTargetMeridianDeg
                              }
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isNaN(v)) {
                                  onChangeDigitalSolarTargetMeridianDeg?.(
                                    Math.max(-180, Math.min(180, v))
                                  );
                                  onChangeDigitalSolarMeridianMode?.('custom_meridian');
                                }
                              }}
                              className="flex-1 min-w-[120px] accent-amber-400 cursor-pointer"
                              aria-label="Meridiano exato do relógio entre -180 e +180 graus"
                            />
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={-180}
                                max={180}
                                step={0.05}
                                value={Number(
                                  (digitalSolarMeridianMode === 'local_solar'
                                    ? solarParams.longitude
                                    : digitalSolarTargetMeridianDeg
                                  ).toFixed(2)
                                )}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  if (!Number.isNaN(v)) {
                                    onChangeDigitalSolarTargetMeridianDeg?.(
                                      Math.max(-180, Math.min(180, v))
                                    );
                                    onChangeDigitalSolarMeridianMode?.('custom_meridian');
                                  }
                                }}
                                className="w-20 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold text-center focus:outline-none focus:border-amber-400"
                                aria-label="Meridiano exato manual em graus (-180 a +180)"
                              />
                              <span className="text-amber-200 font-bold min-w-[54px]">
                                {fmtMeridian(
                                  digitalSolarMeridianMode === 'local_solar'
                                    ? solarParams.longitude
                                    : digitalSolarTargetMeridianDeg
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    );
                  })() : (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                        <span className="text-sky-300 font-bold text-[10px] whitespace-nowrap">
                          Azimute da Parede (0°–360°):
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeSolarWallAzimuthDeg?.(null)}
                          className={`px-2 py-0.5 rounded-lg border font-bold text-[10px] cursor-pointer transition-colors ${
                            solarWallAzimuthDeg === null
                              ? 'bg-sky-500 text-slate-950 border-sky-400'
                              : 'bg-slate-950 text-sky-300 border-sky-500/40 hover:bg-slate-800'
                          }`}
                          title="Orientar automaticamente pelo Hemisfério (0° Norte no Sul / 180° Sul no Norte)"
                        >
                          Auto Hemisfério
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          step={0.5}
                          value={effectiveWallAzDeg}
                          onChange={(e) => onChangeSolarWallAzimuthDeg?.(parseFloat(e.target.value))}
                          className="flex-1 min-w-[120px] max-w-[240px] accent-amber-400 cursor-pointer"
                          title="Escolha qualquer ângulo de 0° a 360° para a face do relógio de parede"
                        />
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={360}
                            step={0.5}
                            value={Number(effectiveWallAzDeg.toFixed(1))}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              if (!Number.isNaN(parsed)) {
                                const clamped = Math.max(0, Math.min(360, parsed));
                                onChangeSolarWallAzimuthDeg?.(clamped);
                              }
                            }}
                            className="w-16 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-amber-300 font-bold text-[11px] text-center focus:outline-none focus:border-amber-400"
                            aria-label="Ângulo da parede em graus (0 a 360)"
                          />
                          <span className="text-slate-400 font-bold text-[10px]">
                            ° ({wallCompassLabel})
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {[
                          { deg: 0, label: '0° N' },
                          { deg: 45, label: '45° NE' },
                          { deg: 90, label: '90° L' },
                          { deg: 135, label: '135° SE' },
                          { deg: 180, label: '180° S' },
                          { deg: 225, label: '225° SO' },
                          { deg: 270, label: '270° O' },
                          { deg: 315, label: '315° NO' },
                          { deg: 360, label: '360° N' },
                        ].map((item) => {
                          const isSelected =
                            solarWallAzimuthDeg !== null &&
                            Math.abs(effectiveWallAzDeg - item.deg) < 0.01;
                          return (
                            <button
                              key={item.deg}
                              type="button"
                              onClick={() => onChangeSolarWallAzimuthDeg?.(item.deg)}
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-amber-500/40 hover:text-amber-200'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                );
              })()}

              {/* Sub-row 2: Câmera Exatamente no Chão a 30 Metros (8 Direções + Órbita 360° Livre) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 font-mono mr-1">
                    <OrbitIcon className="w-3.5 h-3.5 text-emerald-400" /> Chão a 30 Metros:
                  </span>
                  <button
                    onClick={() => onChangeCameraPreset('ground')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 ${
                      cameraPreset === 'ground' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Centro no chão olhando para o Zênite/Céu"
                  >
                    👁️ Céu
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('ground_north')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'ground_north' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Exatamente no chão a 30 metros de distância, virado para ver tudo em direção ao Norte (0°)"
                  >
                    ⬆️ N (30m)
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('ground_northeast')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'ground_northeast' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Exatamente no chão a 30 metros de distância, virado para ver tudo em direção ao Nordeste (45°)"
                  >
                    ↗️ NE (30m)
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('ground_east')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'ground_east' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Exatamente no chão a 30 metros de distância, virado para ver tudo em direção ao Leste (90°)"
                  >
                    ➡️ L (30m)
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('ground_southeast')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'ground_southeast' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Exatamente no chão a 30 metros de distância, virado para ver tudo em direção ao Sudeste (135°)"
                  >
                    ↘️ SE (30m)
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('ground_south')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'ground_south' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Exatamente no chão a 30 metros de distância, virado para ver tudo em direção ao Sul (180°)"
                  >
                    ⬇️ S (30m)
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('ground_southwest')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'ground_southwest' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Exatamente no chão a 30 metros de distância, virado para ver tudo em direção ao Sudoeste (225°)"
                  >
                    ↙️ SO (30m)
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('ground_west')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'ground_west' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Exatamente no chão a 30 metros de distância, virado para ver tudo em direção ao Oeste (270°)"
                  >
                    ⬅️ O (30m)
                  </button>
                  <button
                    onClick={() => onChangeCameraPreset('ground_northwest')}
                    className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                      cameraPreset === 'ground_northwest' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                    title="Exatamente no chão a 30 metros de distância, virado para ver tudo em direção ao Noroeste (315°)"
                  >
                    ↖️ NO (30m)
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-500/20 text-[11px] font-mono text-emerald-300">
                    <span>📍 Raio: <strong>30m</strong></span>
                    <span className="text-emerald-700">|</span>
                    <span>Solo: <strong>0.35m</strong></span>
                    <span className="text-emerald-700">|</span>
                    <span className="text-emerald-200">Visão Panorâmica Completa</span>
                  </div>
                  <button
                    type="button"
                    onClick={onTogglePhotoMode}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md pointer-events-auto"
                    title="Tirar foto do local (oculta todos os detalhes da tela com horário solar e civil no canto inferior esquerdo)"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Tirar Foto Do Local
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPhotoModal?.()}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md pointer-events-auto"
                    title="Abrir Estúdio de Foto com Cronograma UTC+0 e Sequência de até 20 fotos"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Foto Programada (até 20)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBigBenInteriorView?.(bigBenInteriorView === 'none' ? 'belfry' : 'none')
                    }
                    className={`px-3 py-1.5 rounded-lg font-bold font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md pointer-events-auto border ${
                      bigBenInteriorView !== 'none'
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300'
                        : 'bg-indigo-950/90 hover:bg-indigo-900 text-amber-200 border-amber-400/50'
                    }`}
                    title="Entrar no Big Ben para ver a Sala dos Sinos (Westminster & Martelo Principal) e a Sala do Relógio com todo o mecanismo"
                  >
                    🔔 Interno Big Ben
                  </button>
                </div>
              </div>
            </div>

            {/* ROW 4: TIME PLAYBACK & SCRUBBER */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={onTogglePlay}
                  className={`p-2.5 rounded-xl font-semibold transition-colors flex items-center gap-2 text-xs ${
                    isPlaying
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  }`}
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-slate-950" /> : <Play className="w-4 h-4 fill-slate-950" />}
                  {isPlaying ? 'Pausar Relógio' : 'Simular Tempo'}
                </button>

                {/* Speed Multipliers */}
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  {[1, 10, 60, 360, 1440].map((speed) => (
                    <button
                      key={speed}
                      onClick={() => onUpdateParams({ gameTimeSpeed: speed })}
                      className={`px-2.5 py-1 text-xs font-mono rounded-lg transition-colors ${
                        solarParams.gameTimeSpeed === speed
                          ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Scrubber Slider & Quick Jumps */}
              <div className="flex-1 min-w-[280px] flex items-center gap-3">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="range"
                  min="0"
                  max="1439"
                  value={solarResults.tstUtcMinutes}
                  onChange={(e) => {
                    const mins = parseFloat(e.target.value);
                    const newDate = new Date(solarParams.referenceDate);
                    newDate.setUTCHours(Math.floor(mins / 60), Math.floor(mins % 60), 0, 0);
                    onUpdateParams({ referenceDate: newDate });
                  }}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <span className="text-xs font-mono tabular-nums text-amber-400 shrink-0 w-16 text-right">
                  {solarResults.tstUtcFormatted}
                </span>
              </div>

              {/* Quick Jumps */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => onJumpToEvent('sunrise')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-950 hover:bg-slate-800 border border-slate-800 text-amber-300 rounded-lg transition-colors"
                >
                  🌅 Nascer
                </button>
                <button
                  onClick={() => onJumpToEvent('noon')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-950 hover:bg-slate-800 border border-slate-800 text-sky-300 rounded-lg transition-colors"
                >
                  ☀️ Meio-Dia
                </button>
                <button
                  onClick={() => onJumpToEvent('sunset')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-950 hover:bg-slate-800 border border-slate-800 text-rose-300 rounded-lg transition-colors"
                >
                  🌇 Pôr
                </button>
                <button
                  onClick={() => (onGoLiveNow ? onGoLiveNow() : onJumpToEvent('now'))}
                  className="px-2.5 py-1 text-[11px] font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-300 rounded-lg transition-colors"
                  title="Sincronizar Ao Vivo (agora + local exato + fuso do sistema)"
                >
                  🔴 Ao Vivo
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bar Visibility Configuration Modal Window ("Configuração") */}
      {isBarConfigModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 pointer-events-auto"
          onClick={() => setIsBarConfigModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl bg-slate-900 border border-sky-500/40 shadow-2xl p-5 space-y-4 text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    Configuração — Barra Superior de Telemetria
                  </h2>
                  <p className="text-xs text-slate-400">
                    Escolha exatamente quais informações devem aparecer ou ficar ocultas na barra superior em tempo real.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBarConfigModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Fechar Configuração"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Master Toggle + Presets */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={topBarConfig.showBar}
                  onChange={(e) =>
                    setTopBarConfig((prev) => ({ ...prev, showBar: e.target.checked }))
                  }
                  className="w-4 h-4 accent-sky-400 cursor-pointer"
                />
                <span className="text-xs font-bold text-white">
                  Exibir Barra Superior de Dados ({Object.values(topBarConfig.items).filter(Boolean).length}/{TOP_BAR_ITEM_DEFINITIONS.length} itens ativos)
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() =>
                    setTopBarConfig({
                      showBar: true,
                      items: { ...DEFAULT_TOP_BAR_ITEMS },
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-bold cursor-pointer transition-colors"
                >
                  Mostrar Todos
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTopBarConfig({
                      showBar: true,
                      items: {
                        coords: true,
                        twilight: false,
                        altitude: true,
                        zenith: false,
                        azimuth: true,
                        tilt: false,
                        declination: false,
                        eot: false,
                        horizon: false,
                        venusBelt: false,
                        stars: false,
                        season: true,
                        nextTransition: false,
                        weather: true,
                        uvIndex: true,
                        lstSolar: true,
                        civilTime: true,
                        timezoneBadge: true,
                      },
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 font-bold cursor-pointer transition-colors"
                >
                  Essencial
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTopBarConfig({
                      showBar: true,
                      items: {
                        coords: true,
                        twilight: true,
                        altitude: true,
                        zenith: false,
                        azimuth: false,
                        tilt: false,
                        declination: false,
                        eot: false,
                        horizon: false,
                        venusBelt: false,
                        stars: false,
                        season: false,
                        nextTransition: false,
                        weather: false,
                        uvIndex: true,
                        lstSolar: true,
                        civilTime: true,
                        timezoneBadge: false,
                      },
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold cursor-pointer transition-colors"
                >
                  Só Sol & Relógios
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTopBarConfig({
                      showBar: true,
                      items: Object.keys(DEFAULT_TOP_BAR_ITEMS).reduce(
                        (acc, k) => ({ ...acc, [k]: false }),
                        {} as Record<TopBarItemKey, boolean>
                      ),
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold cursor-pointer transition-colors"
                >
                  Ocultar Todos Itens
                </button>
              </div>
            </div>

            {/* Grouped Toggles */}
            {(
              [
                { id: 'solar', title: '☀️ Posição Solar & Fenômenos Atmosféricos' },
                { id: 'weather_env', title: '🌦️ Estação, Clima & Índice UV' },
                { id: 'clocks', title: '🕒 Relógios & Fuso Horário' },
              ] as const
            ).map((grp) => (
              <div key={grp.id} className="space-y-2">
                <div className="text-xs font-bold text-slate-300 font-mono">{grp.title}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TOP_BAR_ITEM_DEFINITIONS.filter((d) => d.group === grp.id).map((def) => {
                    const checked = topBarConfig.items[def.key];
                    return (
                      <label
                        key={def.key}
                        className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer transition-all select-none ${
                          checked
                            ? 'bg-slate-950 border-sky-500/40 text-white'
                            : 'bg-slate-950/40 border-slate-800 text-slate-400 opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setTopBarConfig((prev) => ({
                                ...prev,
                                items: {
                                  ...prev.items,
                                  [def.key]: e.target.checked,
                                },
                              }))
                            }
                            className="w-4 h-4 accent-sky-400 shrink-0 cursor-pointer"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{def.label}</div>
                            <div className="text-[10px] text-slate-400 truncate">{def.desc}</div>
                          </div>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border shrink-0 ${
                            checked
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                              : 'bg-slate-900 text-slate-500 border-slate-700'
                          }`}
                        >
                          {checked ? 'VISÍVEL' : 'OCULTO'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsBarConfigModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
              >
                Concluir & Aplicar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Timezone Change & System Modal */}
      <TimezoneChangeModal
        isOpen={isTimezoneModalOpen}
        onClose={() => setIsTimezoneModalOpen(false)}
        solarParams={solarParams}
        solarResults={solarResults}
        onUpdateParams={onUpdateParams}
        locationName={solarParams.timeZoneId || 'Local Selecionado'}
        initialTab={timezoneModalTab}
        onOpenMapToDrawTerritory={handleOpenMapToDrawTerritory}
      />

      {/* Quick Holiday & Timezone Configuration Modal */}
      <QuickHolidayTimezoneModal
        isOpen={isQuickHolidayModalOpen}
        onClose={() => setIsQuickHolidayModalOpen(false)}
        solarParams={solarParams}
        solarResults={solarResults}
        onUpdateParams={onUpdateParams}
        seasonalCalendarConfig={seasonalCalendarConfig}
        onChangeSeasonalCalendarConfig={setSeasonalCalendarConfig}
        initialTab={quickHolidayInitialTab}
      />

      {/* Custom Own Timezone Modal (opened on double-click on Fuso Próprio or Edit button) */}
      <CustomTimezoneModal
        isOpen={isCustomTimezoneModalOpen}
        onClose={() => setIsCustomTimezoneModalOpen(false)}
        initialProfile={solarParams.customOwnTimezone}
        referenceDate={solarParams.referenceDate}
        latitude={solarParams.latitude}
        longitude={solarParams.longitude}
        currentPlaceName={
          realCityData?.cityName ||
          classifyNoaaTimezone(solarParams.latitude, solarParams.longitude).locationName ||
          solarParams.timeZoneId ||
          'Local Atual'
        }
        currentOffsetHours={
          solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset
        }
        currentAbbrev={solarResults.historicalTimezoneInfo?.timezoneAbbrev || 'UTC'}
        onApplyProfile={(profile, jumpToDate, jumpCoords) =>
          onUpdateParams({
            timezoneSystemMode: 'custom_own',
            customOwnTimezone: profile,
            ...(jumpToDate ? { referenceDate: jumpToDate } : {}),
            ...(jumpCoords ? { latitude: jumpCoords.lat, longitude: jumpCoords.lon } : {}),
          })
        }
        onOpenMapToDrawTerritory={handleOpenMapToDrawTerritory}
      />

      {/* Interactive Global World Map Modal inside Cidade Real */}
      <RealCityGlobalMap
        isOpen={isRealCityGlobalMapOpen}
        onClose={() => setIsRealCityGlobalMapOpen(false)}
        mapsApiKey={mapsApiKey}
        solarParams={solarParams}
        solarResults={solarResults}
        realCityData={realCityData}
        realCityTelemetry={realCityTelemetry}
        planeFlightPlan={planeFlightPlan}
        planeFlightDurationSec={planeFlightDurationSec}
        planeMaxAltitudeM={planeMaxAltitudeM}
        onChangePlaneFlightDurationSec={onChangePlaneFlightDurationSec}
        onChangePlaneMaxAltitudeM={onChangePlaneMaxAltitudeM}
        onStartGlobalPlaneFlight={onStartGlobalPlaneFlight}
        onLoadRealCity={onLoadRealCity}
        onSyncCoordinatesOnly={(lat, lng) =>
          onUpdateParams({ latitude: lat, longitude: lng }, { preserveTimezone: true })
        }
      />

      {/* Video Recorder Configuration Modal */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 z-50 pointer-events-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/50 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-5 text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Gravador de Vídeo da Simulação</h3>
                  <p className="text-xs text-slate-400">
                    Tela Cheia · 16:9 · 1080p (1920×1080) · 60 FPS · MP4
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setVidError(null);
                  onCloseVideoModal?.();
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs font-mono">
              {/* 1. Duração / Velocidade & Direção da Câmera */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-300 font-sans font-bold">Velocidade / Duração da Simulação</label>
                  <select
                    value={vidSpeed}
                    onChange={(e) => setVidSpeed(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-amber-400 outline-none"
                  >
                    <option value="60">60x (1 min/sec)</option>
                    <option value="300">300x (5 min/sec)</option>
                    <option value="1200">1200x (20 min/sec)</option>
                    <option value="3600">3600x (1 hora/sec)</option>
                    <option value="86400">86400x (24h/sec)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-300 font-sans font-bold">Direção & Altura (Chão ou Ar)</label>
                  <select
                    value={vidCamera}
                    onChange={(e) => setVidCamera(e.target.value as CameraPreset)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-amber-400 outline-none"
                  >
                    <optgroup label="🌐 Geral & Aérea (Ar)">
                      <option value="free360">Visão Livre 360° (Ar)</option>
                      <option value="drone">Visão Drone Aéreo (Ar)</option>
                      <option value="zenith">Zênite / Vertical (Ar)</option>
                    </optgroup>
                    <optgroup label="🧭 Direções no Ar (Elevadas)">
                      <option value="north">Norte - Elevada (Ar)</option>
                      <option value="northeast">Nordeste - Elevada (Ar)</option>
                      <option value="east">Leste - Elevada (Ar)</option>
                      <option value="southeast">Sudeste - Elevada (Ar)</option>
                      <option value="south">Sul - Elevada (Ar)</option>
                      <option value="southwest">Sudoeste - Elevada (Ar)</option>
                      <option value="west">Oeste - Elevada (Ar)</option>
                      <option value="northwest">Noroeste - Elevada (Ar)</option>
                    </optgroup>
                    <optgroup label="🚶 Direções no Chão (Rés do Solo)">
                      <option value="person">Nível da Rua - Pessoa (Chão)</option>
                      <option value="ground">Centro da Praça (Chão)</option>
                      <option value="ground_north">Norte (Chão)</option>
                      <option value="ground_northeast">Nordeste (Chão)</option>
                      <option value="ground_east">Leste (Chão)</option>
                      <option value="ground_southeast">Sudeste (Chão)</option>
                      <option value="ground_south">Sul (Chão)</option>
                      <option value="ground_southwest">Sudoeste (Chão)</option>
                      <option value="ground_west">Oeste (Chão)</option>
                      <option value="ground_northwest">Noroeste (Chão)</option>
                    </optgroup>
                  </select>
                </div>
              </div>

              {/* Local / Cidade da Gravação (Opcional) */}
              <div className="space-y-1">
                <label className="text-[11px] text-slate-300 font-sans font-bold">Local / Cidade da Gravação</label>
                <select
                  value={vidLocationId}
                  onChange={(e) => setVidLocationId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-emerald-400 outline-none"
                >
                  <option value="current">📍 Local Atual da Cena</option>
                  {PHOTO_CITY_PRESETS.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Escolha Opcional em Baixo da Duração: 1 Vídeo ou 4 Vídeos Comparação */}
              <div className="space-y-2 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                <div className="text-[11px] text-slate-300 font-sans font-bold">
                  Formato de Comparação (Opcional)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVidLayoutMode('single')}
                    className={`px-3 py-2 rounded-lg text-[11px] font-sans font-bold border transition-colors cursor-pointer ${
                      vidLayoutMode === 'single'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    🎬 Só 1 Vídeo (100% Tela Cheia)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVidLayoutMode('comparison4')}
                    className={`px-3 py-2 rounded-lg text-[11px] font-sans font-bold border transition-colors cursor-pointer ${
                      vidLayoutMode === 'comparison4'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    ⊞ 4 Vídeos (48% cada + Hora 10% Meio)
                  </button>
                </div>
              </div>

              {/* 3. Datas & Horas UTC+0 abaixo da duração */}
              {vidLayoutMode === 'single' ? (
                <div className="space-y-3 bg-slate-950/80 p-3 rounded-xl border border-amber-500/30">
                  <div className="text-amber-300 font-bold text-[11px]">📺 Vídeo Único (UTC+0)</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400">Início UTC+0 (DD/MM/YYYY)</label>
                      <input
                        type="text"
                        value={vidStartDate}
                        onChange={(e) => setVidStartDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:border-amber-400 outline-none"
                        placeholder="01/01/2027"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Início UTC+0 (HH:MM:SS)</label>
                      <input
                        type="text"
                        value={vidStartTime}
                        onChange={(e) => setVidStartTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:border-amber-400 outline-none"
                        placeholder="06:00:00"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400">Fim UTC+0 (DD/MM/YYYY)</label>
                      <input
                        type="text"
                        value={vidEndDate}
                        onChange={(e) => setVidEndDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:border-amber-400 outline-none"
                        placeholder="01/01/2027"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Fim UTC+0 (HH:MM:SS)</label>
                      <input
                        type="text"
                        value={vidEndTime}
                        onChange={(e) => setVidEndTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:border-amber-400 outline-none"
                        placeholder="18:00:00"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 bg-slate-950/80 p-3 rounded-xl border border-amber-500/30 max-h-[300px] overflow-y-auto pr-1">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                    <span className="text-amber-400 font-bold text-[11px] uppercase tracking-wider">
                      🎬 4 Vídeos (48% Escala Cada · Hora 10% no Meio)
                    </span>
                    <span className="text-[10px] text-slate-400 font-sans">Estação + Hora Civil Local</span>
                  </div>

                  {/* Vídeo 1 */}
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="text-amber-300 font-bold text-[11px]">📺 Vídeo 1 (Superior Esquerdo · 48%)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Início UTC+0 (DD/MM/YYYY)</label>
                        <input
                          type="text"
                          value={vidStartDate}
                          onChange={(e) => setVidStartDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-amber-400 outline-none"
                          placeholder="01/01/2027"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Início UTC+0 (HH:MM:SS)</label>
                        <input
                          type="text"
                          value={vidStartTime}
                          onChange={(e) => setVidStartTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-amber-400 outline-none"
                          placeholder="06:00:00"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Fim UTC+0 (DD/MM/YYYY)</label>
                        <input
                          type="text"
                          value={vidEndDate}
                          onChange={(e) => setVidEndDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-amber-400 outline-none"
                          placeholder="01/01/2027"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Fim UTC+0 (HH:MM:SS)</label>
                        <input
                          type="text"
                          value={vidEndTime}
                          onChange={(e) => setVidEndTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-amber-400 outline-none"
                          placeholder="18:00:00"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Vídeo 2 */}
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="text-sky-300 font-bold text-[11px]">📺 Vídeo 2 (Superior Direito · 48%)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Início UTC+0 (DD/MM/YYYY)</label>
                        <input
                          type="text"
                          value={vid2StartDate}
                          onChange={(e) => setVid2StartDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-sky-400 outline-none"
                          placeholder="20/03/2027"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Início UTC+0 (HH:MM:SS)</label>
                        <input
                          type="text"
                          value={vid2StartTime}
                          onChange={(e) => setVid2StartTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-sky-400 outline-none"
                          placeholder="06:00:00"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Fim UTC+0 (DD/MM/YYYY)</label>
                        <input
                          type="text"
                          value={vid2EndDate}
                          onChange={(e) => setVid2EndDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-sky-400 outline-none"
                          placeholder="20/03/2027"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Fim UTC+0 (HH:MM:SS)</label>
                        <input
                          type="text"
                          value={vid2EndTime}
                          onChange={(e) => setVid2EndTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-sky-400 outline-none"
                          placeholder="18:00:00"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Vídeo 3 */}
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="text-emerald-300 font-bold text-[11px]">📺 Vídeo 3 (Inferior Esquerdo · 48%)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Início UTC+0 (DD/MM/YYYY)</label>
                        <input
                          type="text"
                          value={vid3StartDate}
                          onChange={(e) => setVid3StartDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-emerald-400 outline-none"
                          placeholder="21/06/2027"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Início UTC+0 (HH:MM:SS)</label>
                        <input
                          type="text"
                          value={vid3StartTime}
                          onChange={(e) => setVid3StartTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-emerald-400 outline-none"
                          placeholder="06:00:00"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Fim UTC+0 (DD/MM/YYYY)</label>
                        <input
                          type="text"
                          value={vid3EndDate}
                          onChange={(e) => setVid3EndDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-emerald-400 outline-none"
                          placeholder="21/06/2027"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Fim UTC+0 (HH:MM:SS)</label>
                        <input
                          type="text"
                          value={vid3EndTime}
                          onChange={(e) => setVid3EndTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-emerald-400 outline-none"
                          placeholder="18:00:00"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Vídeo 4 */}
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="text-rose-300 font-bold text-[11px]">📺 Vídeo 4 (Inferior Direito · 48%)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Início UTC+0 (DD/MM/YYYY)</label>
                        <input
                          type="text"
                          value={vid4StartDate}
                          onChange={(e) => setVid4StartDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-rose-400 outline-none"
                          placeholder="22/09/2027"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Início UTC+0 (HH:MM:SS)</label>
                        <input
                          type="text"
                          value={vid4StartTime}
                          onChange={(e) => setVid4StartTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-rose-400 outline-none"
                          placeholder="06:00:00"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Fim UTC+0 (DD/MM/YYYY)</label>
                        <input
                          type="text"
                          value={vid4EndDate}
                          onChange={(e) => setVid4EndDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-rose-400 outline-none"
                          placeholder="22/09/2027"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Fim UTC+0 (HH:MM:SS)</label>
                        <input
                          type="text"
                          value={vid4EndTime}
                          onChange={(e) => setVid4EndTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs focus:border-rose-400 outline-none"
                          placeholder="18:00:00"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {vidError && (
              <div className="px-3 py-2 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs font-sans">
                {vidError}
              </div>
            )}

            <div className="px-3 py-2 rounded-xl bg-slate-950/90 border border-amber-500/30 text-[11px] text-slate-300 font-mono flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <span>📺 Tela Cheia 16:9</span>
                <span className="text-amber-400 font-sans font-bold">· Espera Obrigatória de 5s</span>
              </span>
              <span className="text-amber-300 font-bold">1920×1080 (1080p) · 60 FPS · MP4</span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  setVidError(null);
                  onCloseVideoModal?.();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-sans text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const parseDateStr = (dStr: string, tStr: string) => {
                    const p = dStr.split('/');
                    const day = parseInt(p[0], 10) || 1;
                    const month = parseInt(p[1], 10) || 1;
                    const year = parseInt(p[2], 10) || 2027;
                    const tp = tStr.split(':');
                    const h = parseInt(tp[0], 10) || 0;
                    const m = parseInt(tp[1], 10) || 0;
                    const s = parseInt(tp[2], 10) || 0;
                    return Date.UTC(year, month - 1, day, h, m, s);
                  };
                  const startMs = parseDateStr(vidStartDate, vidStartTime);
                  const endMs = parseDateStr(vidEndDate, vidEndTime);
                  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
                    setVidError('No Vídeo 1, a data/hora de fim (UTC+0) deve ser posterior ao início.');
                    return;
                  }

                  if (vidLayoutMode === 'comparison4') {
                    const s2Start = parseDateStr(vid2StartDate, vid2StartTime);
                    const s2End = parseDateStr(vid2EndDate, vid2EndTime);
                    const s3Start = parseDateStr(vid3StartDate, vid3StartTime);
                    const s3End = parseDateStr(vid3EndDate, vid3EndTime);
                    const s4Start = parseDateStr(vid4StartDate, vid4StartTime);
                    const s4End = parseDateStr(vid4EndDate, vid4EndTime);

                    if (
                      !Number.isFinite(s2Start) || !Number.isFinite(s2End) || s2End <= s2Start ||
                      !Number.isFinite(s3Start) || !Number.isFinite(s3End) || s3End <= s3Start ||
                      !Number.isFinite(s4Start) || !Number.isFinite(s4End) || s4End <= s4Start
                    ) {
                      setVidError('Nos 4 vídeos, cada data/hora de fim (UTC+0) deve ser posterior ao seu início.');
                      return;
                    }

                    const slots: [
                      VideoComparisonSlotConfig,
                      VideoComparisonSlotConfig,
                      VideoComparisonSlotConfig,
                      VideoComparisonSlotConfig
                    ] = [
                      {
                        id: 'slot1',
                        title: `Dia 1 (${vidStartDate})`,
                        startDateStr: vidStartDate,
                        startTimeStr: vidStartTime,
                        endDateStr: vidEndDate,
                        endTimeStr: vidEndTime,
                        startMs,
                        endMs,
                      },
                      {
                        id: 'slot2',
                        title: `Dia 2 (${vid2StartDate})`,
                        startDateStr: vid2StartDate,
                        startTimeStr: vid2StartTime,
                        endDateStr: vid2EndDate,
                        endTimeStr: vid2EndTime,
                        startMs: s2Start,
                        endMs: s2End,
                      },
                      {
                        id: 'slot3',
                        title: `Dia 3 (${vid3StartDate})`,
                        startDateStr: vid3StartDate,
                        startTimeStr: vid3StartTime,
                        endDateStr: vid3EndDate,
                        endTimeStr: vid3EndTime,
                        startMs: s3Start,
                        endMs: s3End,
                      },
                      {
                        id: 'slot4',
                        title: `Dia 4 (${vid4StartDate})`,
                        startDateStr: vid4StartDate,
                        startTimeStr: vid4StartTime,
                        endDateStr: vid4EndDate,
                        endTimeStr: vid4EndTime,
                        startMs: s4Start,
                        endMs: s4End,
                      },
                    ];

                    const vidLocationOverride =
                      vidLocationId !== 'current'
                        ? PHOTO_CITY_PRESETS.find((c) => c.id === vidLocationId) || null
                        : null;

                    setVidError(null);
                    onStartVideoRecording?.({
                      mode: 'comparison4',
                      startMs,
                      endMs,
                      speed: vidSpeed,
                      camera: vidCamera,
                      locationOverride: vidLocationOverride,
                      slots,
                    });
                    return;
                  }

                  const vidLocationOverride =
                    vidLocationId !== 'current'
                      ? PHOTO_CITY_PRESETS.find((c) => c.id === vidLocationId) || null
                      : null;

                  setVidError(null);
                  onStartVideoRecording?.({
                    mode: 'single',
                    startMs,
                    endMs,
                    speed: vidSpeed,
                    camera: vidCamera,
                    locationOverride: vidLocationOverride,
                  });
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-sans text-xs font-bold shadow-lg flex items-center gap-2 cursor-pointer"
              >
                <Video className="w-4 h-4" />
                <span>
                  {vidLayoutMode === 'comparison4'
                    ? 'Gravar 4 Vídeos 1080p60 (Espera 5s)'
                    : 'Gravar Tela Cheia 1080p60 (Espera 5s)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Scheduler Modal (UTC+0 & Sequence up to 20 Photos) */}
      <PhotoSchedulerModal
        isOpen={isPhotoModalOpen}
        onClose={() => onClosePhotoModal?.()}
        currentReferenceDate={solarParams.referenceDate}
        currentCameraPreset={cameraPreset}
        onGetCurrentCameraPose={onGetCurrentCameraPose}
        onStartPhotoSequence={(cfg) => onStartPhotoSequence?.(cfg)}
        savedPhotosCount={photosGallery.length}
        onOpenGallery={onOpenGallery}
      />

      {/* Captured Photos Gallery Modal */}
      <PhotoGalleryModal
        isOpen={isGalleryOpen}
        onClose={onCloseGallery}
        photos={photosGallery}
        onDeletePhoto={onDeletePhoto}
        onClearAll={onClearGallery}
        onOpenScheduler={() => onOpenPhotoModal?.()}
      />

      {/* Fullscreen Modal: Horário de Cada Fase Escolhido */}
      {isChosenPhaseFullscreen && (
        <div className="pointer-events-auto fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-md overflow-y-auto p-4 sm:p-6">
          <div className="max-w-5xl mx-auto space-y-4">
            {/* Cabeçalho fixo no topo com a Data XX/XX/XXXX lá em cima */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/40">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                    Horário de Cada Fase Escolhido (Tela Cheia)
                    {chosenDayPhaseReport && (
                      <span className="px-2.5 py-0.5 rounded font-mono text-xs bg-sky-500/20 text-sky-300 border border-sky-500/40">
                        {chosenDayPhaseReport.chosenDateFormatted}
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Tabela vertical completa com variações sazonais, mudanças de horário, inclinação axial, declinação do momento e EoT média.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-slate-900 border border-sky-500/40 rounded-lg px-3 py-1.5">
                  <span className="text-xs text-slate-300 font-mono">Data (XX/XX/XXXX):</span>
                  <input
                    type="text"
                    value={chosenPhaseDateInput}
                    onChange={(e) => setChosenPhaseDateInput(e.target.value)}
                    placeholder="DD/MM/AAAA"
                    maxLength={10}
                    className="w-28 bg-transparent text-sm font-mono font-bold text-amber-300 text-center focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => shiftChosenPhaseDateDays(-1)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono cursor-pointer"
                >
                  -1D
                </button>
                <button
                  type="button"
                  onClick={() => setChosenPhaseDateInput(currentCivilDateDDMMYYYY)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-mono font-bold cursor-pointer"
                >
                  Dia Atual
                </button>
                <button
                  type="button"
                  onClick={() => shiftChosenPhaseDateDays(1)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono cursor-pointer"
                >
                  +1D
                </button>
                <button
                  type="button"
                  onClick={() => setIsChosenPhaseFullscreen(false)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-slate-950 border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Minimize2 className="w-4 h-4" />
                  <span>Sair da Tela Cheia</span>
                </button>
              </div>
            </div>

            {!parsedChosenPhaseDate ? (
              <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-sm text-rose-200 font-mono">
                Formato de data inválido. Digite no padrão <strong>DD/MM/AAAA</strong> (ex: {currentCivilDateDDMMYYYY}).
              </div>
            ) : chosenDayPhaseReport && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div className="text-[11px] text-slate-400 font-sans">Inclinação da Terra (ε)</div>
                    <div className="text-base font-bold text-amber-300 mt-0.5">
                      {chosenDayPhaseReport.axialTiltDeg.toFixed(2).replace('.', ',')}°
                    </div>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div className="text-[11px] text-slate-400 font-sans">Declinação do Momento (δ)</div>
                    <div className="text-base font-bold text-emerald-300 mt-0.5">
                      {formatSignedDegXX_XXX(
                        chosenMomentLive?.declinationDeg ?? chosenDayPhaseReport.momentDeclinationDeg
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Às {chosenMomentLive?.timeFormatted ?? chosenDayPhaseReport.momentTimeFormatted} local
                    </div>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div className="text-[11px] text-slate-400 font-sans">Equação do Tempo (Média do Dia)</div>
                    <div className="text-base font-bold text-sky-300 mt-0.5">
                      {chosenDayPhaseReport.meanEotFormatted}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      ({chosenDayPhaseReport.meanEotMinutes >= 0 ? '+' : ''}
                      {chosenDayPhaseReport.meanEotMinutes.toFixed(2).replace('.', ',')} min)
                    </div>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div className="text-[11px] text-slate-400 font-sans">Localização (+ N/L · - S/O)</div>
                    <div className="text-xs font-bold text-purple-300 mt-0.5 space-y-0.5">
                      <div>Lat: {formatSignedCoordXX_XXX(chosenDayPhaseReport.latitude, 'Norte', 'Sul')}</div>
                      <div>Lon: {formatSignedCoordXX_XXX(chosenDayPhaseReport.longitude, 'Leste', 'Oeste')}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono">
                  <div className="text-slate-300">
                    <span className="text-slate-400">Fuso Ativo na Data:</span>{' '}
                    <strong className="text-sky-300">{chosenDayPhaseReport.timezoneAbbrev}</strong>{' '}
                    <span className="text-amber-300">
                      ({formatSecondsShortUtc(Math.round(chosenDayPhaseReport.activeOffsetHours * 3600))})
                    </span>{' '}
                    · <span className="text-slate-400">{chosenDayPhaseReport.timezoneSystemDescription}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {chosenDayPhaseReport.isDstOrSeasonalActive && (
                      <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-[11px]">
                        Variação Sazonal / DST Ativa
                      </span>
                    )}
                    {chosenDayPhaseReport.hasTimezoneTransitionOnDay && (
                      <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-500/50 font-bold text-[11px]">
                        ⚡ Mudança de Horário neste Dia:{' '}
                        {formatSecondsShortUtc(Math.round(chosenDayPhaseReport.startOffsetHours * 3600))} →{' '}
                        {formatSecondsShortUtc(Math.round(chosenDayPhaseReport.endOffsetHours * 3600))}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-900/90">
                  <table className="w-full text-left text-sm font-mono border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 bg-slate-950 text-xs">
                        <th className="py-3 px-4 font-bold">Fenômeno / Fase</th>
                        <th className="py-3 px-4 font-bold">Horário Civil Local (XX:XX:XX)</th>
                        <th className="py-3 px-4 font-bold">Hora Solar Local (XX:XX:XX)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {chosenDayPhaseReport.dayReport.phenomena.map((ev) => (
                        <tr key={`fs-chosen-vert-phase-${ev.id}`} className="hover:bg-slate-800/50 transition-colors">
                          <td className="py-3 px-4 font-sans font-semibold text-slate-100">
                            {ev.name}
                          </td>
                          <td className="py-3 px-4 text-sky-300 font-bold">
                            {ev.civilLocalFormatted}
                          </td>
                          <td className="py-3 px-4 text-emerald-300 font-bold">
                            {ev.solarLocalFormatted}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400 pb-4">
                  <span>Duração do Dia: <strong className="text-emerald-300">{chosenDayPhaseReport.dayReport.daylightDurationFormatted}</strong></span>
                  <span>
                    Altitude Solar Mín: <strong className="text-sky-300">{chosenDayPhaseReport.dayReport.minAltitudeDeg.toFixed(2).replace('.', ',')}°</strong> · Máx:{' '}
                    <strong className="text-amber-300">{chosenDayPhaseReport.dayReport.maxAltitudeDeg.toFixed(2).replace('.', ',')}°</strong>
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de Tela Cheia: MODO LOCAL - SIMULAÇÃO ATMOSFÉRICA E ASTRONÔMICA EXATA */}
      {isLocalSimFullscreen && (
        <div className="fixed inset-0 z-[95] bg-slate-950/95 backdrop-blur-md overflow-y-auto p-4 sm:p-6">
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-sky-500/40 rounded-2xl p-4 shadow-xl">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-sky-300 font-mono">
                  [MODO LOCAL - SIMULAÇÃO ATMOSFÉRICA E ASTRONÔMICA EXATA]
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {localCityProfile.cityName} ({localCityProfile.countryLabel}) · {localCityProfile.climateZoneLabel}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLocalCityPrompt}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    localCityPromptCopied
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border-sky-400/50'
                  }`}
                >
                  {localCityPromptCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {localCityPromptCopied ? 'Copiado!' : 'Copiar Relatório Completo'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsLocalSimFullscreen(false)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-slate-950 border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Minimize2 className="w-4 h-4" />
                  Fechar
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-sky-300">1. COORDENADAS E TEMPO</div>
                <div className="space-y-1 text-slate-200">
                  <div>Latitude: <strong className="text-amber-300">{localExactSimulation.latitudeStr}</strong></div>
                  <div>Longitude: <strong className="text-amber-300">{localExactSimulation.longitudeStr}</strong></div>
                  <div>Data: <strong className="text-white">{localExactSimulation.dateStr}</strong></div>
                  <div>
                    Hora Local Exata: <strong className="text-emerald-300">{localExactSimulation.timeStr}</strong>{' '}
                    <span className="text-slate-400">({localExactSimulation.timezoneLabel})</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-amber-300">2. CÁLCULO ASTRONÔMICO (OBRIGATÓRIO)</div>
                <div className="space-y-1.5 text-slate-200 leading-relaxed">
                  <div>
                    Declinação Solar: <strong className="text-emerald-300">{localExactSimulation.declinationStr}</strong> · Inclinação Axial:{' '}
                    <strong className="text-amber-200">{localExactSimulation.axialTiltStr}</strong>
                  </div>
                  <div>
                    Elevação do Sol (Altitude): <strong className="text-sky-300">{localExactSimulation.solarAltitudeStr}</strong> · Azimute:{' '}
                    <strong className="text-sky-300">{localExactSimulation.solarAzimuthStr}</strong>
                  </div>
                  <div className="text-slate-300">
                    <strong className="text-purple-300">Lua & Iluminação:</strong> {localExactSimulation.moonSummary}
                  </div>
                  <div className="text-slate-300">
                    <strong className="text-indigo-300">Constelações & Via Láctea:</strong> {localExactSimulation.constellationsAndMilkyWay}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-cyan-300">3. CONDIÇÕES CLIMÁTICAS E ATMOSFÉRICAS</div>
                <div className="space-y-1.5 text-slate-200 leading-relaxed">
                  <div>Clima Atual: <strong className="text-white">{localExactSimulation.weatherConditionStr}</strong></div>
                  <div className="text-slate-300">{localExactSimulation.humidityAndTempStr}</div>
                  <div className="text-slate-300">
                    <strong className="text-cyan-200">Qualidade do Ar / Aerossóis:</strong> {localExactSimulation.airQualityAerosolsStr}
                  </div>
                  <div className="text-slate-300">
                    <strong className="text-cyan-200">Cobertura de Nuvens:</strong> {localExactSimulation.cloudCoverageStr}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-emerald-300">4. RESULTADO ESPERADO (SAÍDA)</div>
                <div className="space-y-1.5 text-slate-200 leading-relaxed">
                  <div>
                    <strong className="text-amber-300">Temperatura de Cor & Luz:</strong> {localExactSimulation.lightKelvinAndRatioDesc}
                  </div>
                  <div className="text-slate-300">
                    <strong className="text-sky-300">Gradiente do Céu:</strong> {localExactSimulation.skyGradientDesc}
                  </div>
                  <div className="text-slate-300">
                    <strong className="text-emerald-300">Comportamento das Sombras:</strong> {localExactSimulation.shadowBehaviorDesc}
                  </div>
                  <div className="text-slate-300">
                    <strong className="text-pink-300">Filtragem nas Nuvens & Atmosfera:</strong> {localExactSimulation.cloudFilteringDesc}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-slate-300 font-mono uppercase">
                Saída Técnica Completa (Pronta para Cópia)
              </div>
              <pre className="whitespace-pre-wrap text-xs font-mono text-sky-100/90 bg-slate-950 p-3.5 rounded-lg border border-slate-800 leading-relaxed">
                {localExactSimulation.formattedFullPrompt}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
