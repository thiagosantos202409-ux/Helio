import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  SolarInputParameters,
  SolarCalculationResult,
  LandscapeSceneType,
  SolarClockVersion,
  DigitalSolarMeridianMode,
  EquatorialMeridianMode,
  WorldVisualStyle,
  RealCityData,
  RealCityVehicleMode,
  RealCityTelemetry,
  RealCityTrafficOverride,
  RealCityTrafficScheduleProfile,
  DroneCameraTelemetry,
  PLANE_MIN_CEILING_M,
  PLANE_MAX_CEILING_M,
  PLANE_DEFAULT_CEILING_M,
  PLANE_MIN_FLIGHT_DURATION_SEC,
  PLANE_MAX_FLIGHT_DURATION_SEC,
  PLANE_DEFAULT_FLIGHT_DURATION_SEC,
  PlaneTravelSpeedMode,
  PlaneFlightPlan,
  TimezoneSystemMode,
  SolarUpdateOptions,
  CameraQualityEra,
  SavedPhoto,
  WeatherConditionId,
  LiveWeatherTelemetry,
  MoonStateTelemetry,
  GeoFeatureMode,
  ResolvedGeoLocationInfo,
  CustomTerrainAssetManifest,
  TerrainAssetLoadState,
  BigBenInteriorView,
  BigBenInteractionMode,
  BigBenNewYearConfigMode,
  BigBenInteriorTelemetry,
  BigBenBellTimbre,
  VideoRecordingConfig,
  ComparisonSlotState,
  CustomCameraPose,
  PhotoSequenceConfig,
  StonehengeTerrainConfig,
  EnterableBuildingTarget,
  ActiveBuildingInteriorTelemetry,
  NearbyEnterablePrompt,
  RealCityBuildingClickAction,
  RealCityTvContentMode,
  RealCityTvCameraPreset,
  CustomTvReportData,
} from './types/solar';
import { evaluateStonehengeSimulation } from './services/stonehengeService';
import { calculateSolarPosition } from './engine/solarEngine';
import { calculateMoonState } from './engine/astronomyEngine';
import {
  fetchRealWeatherForLocation,
  synthesizeClimateWeather,
  computeIntegratedClimateReport,
} from './services/weatherService';
import {
  resolveAutomaticGeoFeature,
  fetchAutomaticGeoFeatureFromWeb,
} from './services/geoLocationService';
import { evaluateBigBenRenovationState, BigBenBellId } from './services/bigBenChimeService';
import {
  AlternativeLeapCalendarConfig,
  DEFAULT_ALTERNATIVE_LEAP_CALENDAR_CONFIG,
  setActiveAlternativeLeapCalendarConfig,
  findScheduledLeapEventForUtcMs,
  findScheduledLeapHourForUtcMs,
} from './services/leapSecondService';
import {
  startFullHd60FpsMp4Recording,
  VideoRecorderController,
  VideoTelemetrySlot,
} from './services/videoRecorderService';
import {
  buildPhotoFilename,
  getCameraChoiceLabel,
  MAX_PHOTO_SEQUENCE,
  renderPhotoDataUrl,
  triggerPhotoDownload,
} from './services/photoCaptureService';
import { SolarWorld3D, CameraPreset, PersonMoveInput, SolarWorld3DHandle } from './components/SolarWorld3D';
import { TrafficSignalState } from './components/CitySceneBuilder';
import { SolarDashboard } from './components/SolarDashboard';

import { getGoogleMapsApiKey } from './services/googleMapsService';
import { classifyNoaaTimezone, resolveNoaaTimezoneForLocation } from './services/timezoneService';
import {
  fetchRealCityData,
  generateAdaptedCityData,
  haversineDistanceKm,
  computeBearingDeg,
} from './services/realCityService';
import {
  FireworkCaliber,
  FireworkManualCommand,
  FireworkTypeId,
  FireworksCountdownStatus,
  FireworksCountdownTargetMode,
  FireworksFrequencyPreset,
} from './services/seasonalFestivalsService';
import { getHistoricalTimezoneOffset } from './engine/solarEngine';
import { getNatoZoneDetails, getIanaForSystemMode } from './data/timezoneSystems';
import { COMPUTER_TIMEZONES } from './data/ianaComputerTimezones';
import { NOAA_LOCATIONS } from './data/noaaLocations';
import {
  loadStoredCustomTimezoneProfile,
  resolveCustomOwnProfileForLocation,
  resolveCustomOwnTimezoneOffset,
  saveCustomTimezoneProfile,
} from './services/customTimezoneService';

function detectSystemTimeZoneId(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved) {
      new Intl.DateTimeFormat('en-US', { timeZone: resolved }).format(new Date());
      return resolved;
    }
  } catch {
    // Fallback below
  }
  return 'UTC';
}

function getInitialCoordsForTimeZone(tzId: string, offsetHours: number): { lat: number; lon: number } {
  const exactTz = COMPUTER_TIMEZONES.find(
    (z) => (z.id === tzId || z.canonicalId === tzId) && z.latitude !== null && z.longitude !== null
  );
  if (exactTz && exactTz.latitude !== null && exactTz.longitude !== null) {
    return { lat: exactTz.latitude, lon: exactTz.longitude };
  }
  const noaaMatch = NOAA_LOCATIONS.find((l) => l.timeZoneId === tzId);
  if (noaaMatch) {
    return { lat: noaaMatch.latitude, lon: noaaMatch.longitude };
  }
  return { lat: 0, lon: Number((offsetHours * 15).toFixed(4)) };
}

function resolveSystemLiveTimezone(now: Date): { systemTzId: string; offsetHours: number } {
  const systemTzId = detectSystemTimeZoneId();
  const resolved = getHistoricalTimezoneOffset(systemTzId, now);
  const offsetHours =
    systemTzId === 'UTC' && now.getTimezoneOffset() !== 0
      ? Number((-now.getTimezoneOffset() / 60).toFixed(2))
      : resolved.offsetHours;
  return { systemTzId, offsetHours };
}

function createInitialLiveSolarParams(): SolarInputParameters {
  const now = new Date();
  const { systemTzId, offsetHours } = resolveSystemLiveTimezone(now);
  const coords = getInitialCoordsForTimeZone(systemTzId, offsetHours);

  return {
    referenceDate: now,
    latitude: coords.lat,
    longitude: coords.lon,
    civilTimezoneOffset: offsetHours,
    timeZoneId: systemTzId,
    timezoneSystemMode: 'noaa_official',
    autoHistoricalTimezone: true,
    customOwnTimezone: loadStoredCustomTimezoneProfile(),
    axialTilt: 23.44,
    gameTimeSpeed: 1,
  };
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);
  const [mapsApiKey, setMapsApiKey] = useState<string>('');

  const [solarParams, setSolarParams] = useState<SolarInputParameters>(() =>
    createInitialLiveSolarParams()
  );

  const manualLocationOverrideRef = useRef<boolean>(false);
  const manualTimeOverrideRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'landscape' | 'globe'>('landscape');
  const [sceneTheme, setSceneTheme] = useState<LandscapeSceneType>('default');
  const [solarClockVersion, setSolarClockVersion] = useState<SolarClockVersion>('floor_horizontal');
  const [digitalSolarMeridianMode, setDigitalSolarMeridianMode] =
    useState<DigitalSolarMeridianMode>('local_solar');
  const [equatorialMeridianMode, setEquatorialMeridianMode] =
    useState<EquatorialMeridianMode>('local_solar');
  const [eqCrowdEnabled, setEqCrowdEnabled] = useState<boolean>(true);
  const [digitalSolarTargetMeridianDeg, setDigitalSolarTargetMeridianDeg] = useState<number>(-45);
  const [digitalSolarSizeMeters, setDigitalSolarSizeMeters] = useState<number>(10.0);
  const [solarWallAzimuthDeg, setSolarWallAzimuthDeg] = useState<number | null>(null);
  const [solarFloorAzimuthDeg, setSolarFloorAzimuthDeg] = useState<number>(0);
  const [visualStyle, setVisualStyle] = useState<WorldVisualStyle>('real_life');
  const [cameraQualityEra, setCameraQualityEra] = useState<CameraQualityEra>('standard');
  const [weatherMode, setWeatherMode] = useState<WeatherConditionId>('real');
  const [climateTrendOffsetC, setClimateTrendOffsetC] = useState<number>(0);
  const [multipleGestationBoost, setMultipleGestationBoost] = useState<number>(0);
  const [coastalCrowdWear, setCoastalCrowdWear] = useState<'auto' | 'on' | 'off'>('auto');
  const [geoFeatureMode, setGeoFeatureMode] = useState<GeoFeatureMode>('auto');
  const [osmAutoGeoInfo, setOsmAutoGeoInfo] = useState<ResolvedGeoLocationInfo | null>(null);
  const [stonehengeConfig, setStonehengeConfig] = useState<StonehengeTerrainConfig>({
    eventType: 'summer_solstice',
    targetAlignment: 'sunrise',
    tiltDeg: 0,
    yawDeg: 0,
    rollDeg: 0,
  });
  const [isPhotoMode, setIsPhotoMode] = useState<boolean>(false);
  const [photosGallery, setPhotosGallery] = useState<SavedPhoto[]>([]);
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);
  const world3DRef = useRef<SolarWorld3DHandle | null>(null);

  const handleCapturePhoto = () => {
    const dataUrl = world3DRef.current?.capturePhoto();
    if (dataUrl) {
      const newPhoto: SavedPhoto = {
        id: Math.random().toString(36).substring(2, 9),
        dataUrl,
        dateStr: new Date().toLocaleString('pt-BR'),
        locationName: realCityData?.cityName || solarParams.timeZoneId || 'Local Solar',
      };
      setPhotosGallery((prev) => [newPhoto, ...prev]);
      setIsPhotoMode(true);
    }
  };

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('free360');
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [trafficSignal, setTrafficSignal] = useState<TrafficSignalState>({ ew: 'green', ns: 'red' });
  const personMoveRef = useRef<PersonMoveInput>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    ascend: false,
    descend: false,
  });

  // Cidade Real state (OSM adapted city + Climb/Drone/Plane/Car controls + Multi-modal Traffic)
  const [realCityData, setRealCityData] = useState<RealCityData | null>(null);
  const [realCityLoading, setRealCityLoading] = useState<boolean>(false);
  const [realCityVehicleMode, setRealCityVehicleMode] = useState<RealCityVehicleMode>('walk');
  const [realCityTrafficProfile, setRealCityTrafficProfile] =
    useState<RealCityTrafficScheduleProfile>('padrao');
  const [realCityTrafficOverride, setRealCityTrafficOverride] =
    useState<RealCityTrafficOverride>('auto');
  const [planeMaxAltitudeM, setPlaneMaxAltitudeM] = useState<number>(PLANE_DEFAULT_CEILING_M);
  const [planeTravelSpeedMode, setPlaneTravelSpeedMode] = useState<PlaneTravelSpeedMode>('city');
  const [planeFlightDurationSec, setPlaneFlightDurationSec] = useState<number>(PLANE_DEFAULT_FLIGHT_DURATION_SEC);
  const [planeFlightPlan, setPlaneFlightPlan] = useState<PlaneFlightPlan | null>(null);
  const prefetchedCityPromiseRef = useRef<Promise<RealCityData> | null>(null);
  const prefetchedCityKeyRef = useRef<string>('');
  const flightIdSeqRef = useRef<number>(1);
  const realCityVehicleModeRef = useRef<RealCityVehicleMode>('walk');
  realCityVehicleModeRef.current = realCityVehicleMode;
  const preFlightTimezoneModeRef = useRef<TimezoneSystemMode | null>(null);
  const solarParamsRef = useRef<SolarInputParameters>(solarParams);
  solarParamsRef.current = solarParams;
  const [realCityTelemetry, setRealCityTelemetry] = useState<RealCityTelemetry>({
    vehicleMode: 'walk',
    altitudeM: 0,
    speedKmh: 0,
    onBuildingName: null,
    nearestBuildingName: null,
    nearestBuildingHeight: null,
    nearestBuildingDist: null,
  });
  const [droneTelemetry, setDroneTelemetry] = useState<DroneCameraTelemetry>({
    altitudeM: 14,
    speedKmh: 0,
    headingDeg: 0,
    pitchDeg: -18,
  });
  const realCityActionRef = useRef<{ action: 'climb_nearest' | 'descend' | null }>({ action: null });
  const [fireworksAudioEnabled, setFireworksAudioEnabled] = useState<boolean>(true);
  const [fireworksVolume, setFireworksVolume] = useState<number>(0.85);
  const [ambientAudioEnabled, setAmbientAudioEnabled] = useState<boolean>(true);
  const [ambientVolume, setAmbientVolume] = useState<number>(0.7);
  const [fireworksFrequency, setFireworksFrequency] = useState<FireworksFrequencyPreset>('media');
  const [autoNewYearShowEnabled, setAutoNewYearShowEnabled] = useState<boolean>(true);
  const [fireworkManualCommand, setFireworkManualCommand] = useState<FireworkManualCommand | null>(null);
  const fireworkSeqRef = useRef<number>(1);
  const [fireworksCountdownDurationSec, setFireworksCountdownDurationSec] = useState<number>(10);
  const [fireworksCountdownTargetMode, setFireworksCountdownTargetMode] =
    useState<FireworksCountdownTargetMode>('festival');
  const [fireworksCountdownStatus, setFireworksCountdownStatus] =
    useState<FireworksCountdownStatus>('idle');
  const [fireworksCountdownRemainingMs, setFireworksCountdownRemainingMs] = useState<number>(10000);
  const fireworksCountdownDeadlineRef = useRef<number>(0);
  const [customTerrainManifest, setCustomTerrainManifest] = useState<CustomTerrainAssetManifest | null>(null);
  const [terrainLoadState, setTerrainLoadState] = useState<TerrainAssetLoadState>({
    loading: false,
    progressPct: 100,
    activeLabel: 'Pronto',
    loadedAssets: [],
  });
  const [bigBenInteriorView, setBigBenInteriorView] = useState<BigBenInteriorView>('none');
  const [bigBenWalkMode, setBigBenWalkMode] = useState<boolean>(true);
  const [bigBenInteractionMode, setBigBenInteractionMode] =
    useState<BigBenInteractionMode>('intocavel');
  const [bigBenNewYearConfigMode, setBigBenNewYearConfigMode] =
    useState<BigBenNewYearConfigMode>('auto');
  const [bigBenDioramaMode, setBigBenDioramaMode] = useState<boolean>(false);
  const [bigBenDioramaFactor, setBigBenDioramaFactor] = useState<number>(1.0);
  const [bigBenTvViewSeq, setBigBenTvViewSeq] = useState<number>(0);
  const [bigBenQuadTvViewSeq, setBigBenQuadTvViewSeq] = useState<number>(0);
  const [bigBenPostTransitionErrorMin, setBigBenPostTransitionErrorMin] = useState<number>(0);
  const [bigBenBellTimbre, setBigBenBellTimbre] = useState<BigBenBellTimbre>('classico_1859');
  const [bigBenBellVolume, setBigBenBellVolume] = useState<number>(1.0);
  const [bigBenQuarterIntensity, setBigBenQuarterIntensity] = useState<number>(1.0);
  const [bigBenGreatBellIntensity, setBigBenGreatBellIntensity] = useState<number>(1.25);
  const [bigBenQuarterPropagationDistance, setBigBenQuarterPropagationDistance] = useState<number>(3000);
  const [bigBenGreatBellPropagationDistance, setBigBenGreatBellPropagationDistance] = useState<number>(10000);
  const [bigBenAudioPanelOpen, setBigBenAudioPanelOpen] = useState<boolean>(true);
  const [bigBenReverbAmount, setBigBenReverbAmount] = useState<number>(0.42);
  const [bigBenReverbDecaySec, setBigBenReverbDecaySec] = useState<number>(3.4);
  const [bigBenEchoAmount, setBigBenEchoAmount] = useState<number>(0.28);
  const [bigBenEchoDelayMs, setBigBenEchoDelayMs] = useState<number>(320);
  const [bigBenEchoFeedback, setBigBenEchoFeedback] = useState<number>(0.34);
  const [bigBenGreatBellReverbBoost, setBigBenGreatBellReverbBoost] = useState<number>(1.45);
  const [alternativeLeapCalendar, setAlternativeLeapCalendar] = useState<AlternativeLeapCalendarConfig>(
    DEFAULT_ALTERNATIVE_LEAP_CALENDAR_CONFIG
  );
  const alternativeLeapCalendarRef = useRef<AlternativeLeapCalendarConfig>(alternativeLeapCalendar);
  alternativeLeapCalendarRef.current = alternativeLeapCalendar;
  useEffect(() => {
    setActiveAlternativeLeapCalendarConfig(alternativeLeapCalendar);
  }, [alternativeLeapCalendar]);
  const [bigBenAudioPreviewBellId, setBigBenAudioPreviewBellId] = useState<BigBenBellId>(4);
  const [bigBenCameraDistanceMeters, setBigBenCameraDistanceMeters] = useState<number>(0);
  const [forceMaxBells, setForceMaxBells] = useState<boolean>(true);
  const [bigBenAudioPreviewSeq, setBigBenAudioPreviewSeq] = useState<number>(0);
  const [bigBenTouchFeedback, setBigBenTouchFeedback] = useState<string | null>(null);
  const bigBenFeedbackTimerRef = useRef<number | null>(null);
  const [bigBenCameraResetSeq, setBigBenCameraResetSeq] = useState<number>(0);
  const [bigBenTelemetry, setBigBenTelemetry] = useState<BigBenInteriorTelemetry | null>(null);
  const [enteredBuildingTarget, setEnteredBuildingTarget] = useState<EnterableBuildingTarget | null>(null);
  const [buildingInteriorTelemetry, setBuildingInteriorTelemetry] = useState<ActiveBuildingInteriorTelemetry | null>(null);
  const [nearbyEnterable, setNearbyEnterable] = useState<NearbyEnterablePrompt | null>(null);
  const [realCityBuildingClickAction, setRealCityBuildingClickAction] = useState<RealCityBuildingClickAction>('enter');
  const [realCityTvViewSeq, setRealCityTvViewSeq] = useState<number>(0);
  const [realCityTvContentMode, setRealCityTvContentMode] = useState<RealCityTvContentMode>('weather');
  const [realCityTvCameraIndex, setRealCityTvCameraIndex] = useState<number>(-1);
  const [realCityTvCameras, setRealCityTvCameras] = useState<RealCityTvCameraPreset[]>([]);
  const [realCityTvCameraSurround, setRealCityTvCameraSurround] = useState<boolean>(true);
  const [realCityTvCustomReport, setRealCityTvCustomReport] = useState<CustomTvReportData>({
    enabled: false,
    headline: 'Plantão Especial na Cidade Real',
    reporterName: 'Repórter Local',
    tickerText: 'Câmeras espalhadas ao redor de toda a cidade acompanham o clima e o trânsito ao vivo.',
    imageDataUrl: null,
    imageCaption: 'Entrada ao vivo com cobertura panorâmica 360° pela Cidade Real.',
    locationTag: 'Centro · Norte 0°',
  });
  const buildingActionRef = useRef<{
    action: 'enter_nearest' | 'exit' | 'jump_floor' | 'emergency_stairs' | null;
    floorIndex?: number;
    target?: EnterableBuildingTarget | null;
  }>({ action: null });
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [videoCountdownSec, setVideoCountdownSec] = useState<number | null>(null);
  const videoCountdownTimerRef = useRef<number | null>(null);
  const appRootRef = useRef<HTMLDivElement | null>(null);
  const videoRecorderRef = useRef<VideoRecorderController | null>(null);
  const isStoppingVideoRef = useRef<boolean>(false);
  const videoEndTargetMsRef = useRef<number>(0);
  const videoStartTargetMsRef = useRef<number>(0);

  const [videoRecordingConfig, setVideoRecordingConfig] = useState<VideoRecordingConfig | null>(null);
  const videoRecordingConfigRef = useRef<VideoRecordingConfig | null>(null);
  videoRecordingConfigRef.current = videoRecordingConfig;

  // Scheduled Photo & Sequence (up to 20 photos, UTC+0 & Camera Position)
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isCapturingPhotoSequence, setIsCapturingPhotoSequence] = useState(false);
  const [photoCountdownSec, setPhotoCountdownSec] = useState<number | null>(null);
  const [photoCaptureProgress, setPhotoCaptureProgress] = useState<{
    current: number;
    total: number;
    title: string;
    utcLabel: string;
    cameraLabel: string;
  } | null>(null);
  const [customCaptureCameraPose, setCustomCaptureCameraPose] = useState<CustomCameraPose | null>(null);
  const [photoComparisonSlots, setPhotoComparisonSlots] = useState<ComparisonSlotState[] | null>(null);
  const photoCancelRef = useRef<boolean>(false);

  const comparisonSlots = useMemo<ComparisonSlotState[] | null>(() => {
    if (!isRecordingVideo || videoRecordingConfig?.mode !== 'comparison4' || !videoRecordingConfig.slots) {
      return null;
    }
    const masterStart = videoRecordingConfig.startMs;
    const masterEnd = videoRecordingConfig.endMs;
    const span = Math.max(1, masterEnd - masterStart);
    const curMs = solarParams.referenceDate.getTime();
    const progress = Math.max(0, Math.min(1, (curMs - masterStart) / span));

    return videoRecordingConfig.slots.map((slotCfg, idx) => {
      const slotSpan = Math.max(1, slotCfg.endMs - slotCfg.startMs);
      const slotMs = slotCfg.startMs + progress * slotSpan;
      const slotDate = new Date(slotMs);
      const slotRes = calculateSolarPosition({
        ...solarParams,
        referenceDate: slotDate,
      });
      return {
        slotIndex: idx,
        title: slotCfg.title,
        date: slotDate,
        solarResults: slotRes,
        seasonName: slotRes.seasonInfo.seasonName,
        localCivilFormatted: slotRes.localCivilTimeFormatted,
        solarAltitudeDeg: slotRes.solarAltitudeDeg,
      };
    });
  }, [isRecordingVideo, videoRecordingConfig, solarParams]);

  const comparisonSlotsRef = useRef<ComparisonSlotState[] | null>(null);
  comparisonSlotsRef.current = comparisonSlots;

  const handleStopVideoRecording = useCallback(async () => {
    if (videoCountdownTimerRef.current !== null) {
      window.clearInterval(videoCountdownTimerRef.current);
      videoCountdownTimerRef.current = null;
    }
    setVideoCountdownSec(null);

    if (isStoppingVideoRef.current) return;
    isStoppingVideoRef.current = true;

    try {
      if (videoRecorderRef.current) {
        await videoRecorderRef.current.stop();
        videoRecorderRef.current = null;
        showBigBenFeedback('✅ Gravação MP4 1080p60 concluída! Baixando vídeo...');
      }
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
    } finally {
      setIsRecordingVideo(false);
      setVideoRecordingConfig(null);
      setIsPlaying(false);
      isStoppingVideoRef.current = false;
    }
  }, []);

  const handleStartVideoRecording = async (config: VideoRecordingConfig) => {
    setIsVideoModalOpen(false);
    manualTimeOverrideRef.current = true;
    videoStartTargetMsRef.current = config.startMs;
    videoEndTargetMsRef.current = config.endMs;
    isStoppingVideoRef.current = false;
    setVideoRecordingConfig(config);
    videoRecordingConfigRef.current = config;

    const loc = config.locationOverride ?? null;
    if (loc) {
      manualLocationOverrideRef.current = true;
      const startTz = getHistoricalTimezoneOffset(loc.timeZoneId, new Date(config.startMs));
      setSolarParams((prev) => ({
        ...prev,
        latitude: loc.lat,
        longitude: loc.lng,
        timeZoneId: loc.timeZoneId,
        civilTimezoneOffset: startTz.offsetHours,
        autoHistoricalTimezone: true,
        referenceDate: new Date(config.startMs),
        gameTimeSpeed: config.speed,
      }));
      if (sceneTheme === 'city_real') {
        const dist = realCityData
          ? Math.hypot(realCityData.latitude - loc.lat, realCityData.longitude - loc.lng)
          : 999;
        if (dist > 0.05) {
          void handleLoadRealCity(loc.lat, loc.lng, loc.name, loc.country, false);
        }
      }
    } else {
      setSolarParams((prev) => ({
        ...prev,
        referenceDate: new Date(config.startMs),
        gameTimeSpeed: config.speed,
      }));
    }

    setCameraPreset(config.camera);
    setIsRecordingVideo(true);
    setIsPlaying(false); // Mantém a simulação pausada durante a contagem de 5 segundos

    // Ativa Tela Cheia (16:9 1080p60)
    try {
      if (appRootRef.current && appRootRef.current.requestFullscreen) {
        await appRootRef.current.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignora restrição de permissão em sandbox/iframe; o enquadramento CSS 16:9 se mantém
    }

    // Espera obrigatória de 5 segundos em tela cheia para estabilização de resolução, canvas e shaders
    setVideoCountdownSec(5);
    showBigBenFeedback('⏳ Tela cheia ativada: aguardando 5 segundos obrigatórios para iniciar sem erros...');

    let remaining = 5;
    if (videoCountdownTimerRef.current !== null) {
      window.clearInterval(videoCountdownTimerRef.current);
    }

    videoCountdownTimerRef.current = window.setInterval(async () => {
      remaining -= 1;
      if (remaining > 0) {
        setVideoCountdownSec(remaining);
      } else {
        if (videoCountdownTimerRef.current !== null) {
          window.clearInterval(videoCountdownTimerRef.current);
          videoCountdownTimerRef.current = null;
        }
        setVideoCountdownSec(null);

        // Aguarda estabilização final de frame após a remoção da tela de contagem
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );

        try {
          const controller = await startFullHd60FpsMp4Recording(
            () => world3DRef.current?.getCanvasElement() ?? document.querySelector('canvas'),
            () => {
              const res = solarResultsRef.current;
              const lcd = res.localCivilTimeDate;
              const formatDateDDMM = (d: Date) =>
                `${String(d.getUTCDate()).padStart(2, '0')}/${String(
                  d.getUTCMonth() + 1
                ).padStart(2, '0')}/${d.getUTCFullYear()}`;
              const dateLabel = formatDateDDMM(lcd);

              const utcDate = solarParamsRef.current.referenceDate;
              const centerUtcTimeFormatted = `${String(utcDate.getUTCHours()).padStart(2, '0')}:${String(
                utcDate.getUTCMinutes()
              ).padStart(2, '0')}:${String(utcDate.getUTCSeconds()).padStart(2, '0')}`;

              const cfg = videoRecordingConfigRef.current;
              const activeSlots = comparisonSlotsRef.current;
              let slotsPayload: VideoTelemetrySlot[] | undefined;

              if (cfg?.mode === 'comparison4' && activeSlots && activeSlots.length === 4) {
                slotsPayload = activeSlots.map((s) => ({
                  slotIndex: s.slotIndex,
                  title: s.title,
                  seasonName: s.seasonName,
                  dateLabel: formatDateDDMM(s.solarResults.localCivilTimeDate),
                  localCivilTimeFormatted: s.localCivilFormatted,
                  solarAltitudeDeg: s.solarAltitudeDeg,
                }));
              }

              return {
                mode: cfg?.mode ?? 'single',
                centerUtcTimeFormatted,
                localCivilTimeFormatted: res.localCivilTimeFormatted,
                dateLabel,
                solarAltitudeDeg: res.solarAltitudeDeg,
                seasonName: res.seasonInfo.seasonName,
                slots: slotsPayload,
              };
            },
            () => {
              void handleStopVideoRecording();
            }
          );
          videoRecorderRef.current = controller;
          setIsPlaying(true); // Inicia a passagem do tempo exatamente junto com o primeiro frame do vídeo gravado
          showBigBenFeedback('🔴 Gravando MP4 1080p @ 60 FPS em Tela Cheia (16:9)...');
        } catch (err) {
          console.error('Failed to start MP4 1080p60 recorder:', err);
          setIsRecordingVideo(false);
          setIsPlaying(false);
          if (typeof document !== 'undefined' && document.fullscreenElement) {
            await document.exitFullscreen().catch(() => {});
          }
          showBigBenFeedback('⚠️ Erro ao iniciar gravação de vídeo MP4 no navegador.');
        }
      }
    }, 1000);
  };

  useEffect(() => {
    if (!isRecordingVideo || videoCountdownSec !== null) return;
    const curMs = solarParams.referenceDate.getTime();
    if (
      curMs >= videoEndTargetMsRef.current &&
      curMs > videoStartTargetMsRef.current
    ) {
      void handleStopVideoRecording();
    }
  }, [solarParams.referenceDate, isRecordingVideo, videoCountdownSec, handleStopVideoRecording]);

  const handleCancelPhotoSequence = useCallback(async () => {
    photoCancelRef.current = true;
    setPhotoCountdownSec(null);
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
  }, []);

  const handleStartPhotoSequence = async (config: PhotoSequenceConfig) => {
    const shots = config.shots.slice(0, MAX_PHOTO_SEQUENCE);
    if (shots.length === 0) return;

    const prevCameraPreset = cameraPreset;
    const prevRefDate = new Date(solarParamsRef.current.referenceDate.getTime());
    const prevWasPlaying = isPlaying;
    const loc = config.locationOverride ?? null;

    const buildEffectiveParams = (targetDate: Date): SolarInputParameters => {
      if (loc) {
        const tzInfo = getHistoricalTimezoneOffset(loc.timeZoneId, targetDate);
        return {
          ...solarParamsRef.current,
          latitude: loc.lat,
          longitude: loc.lng,
          timeZoneId: loc.timeZoneId,
          civilTimezoneOffset: tzInfo.offsetHours,
          autoHistoricalTimezone: true,
          referenceDate: targetDate,
        };
      }
      return {
        ...solarParamsRef.current,
        referenceDate: targetDate,
      };
    };

    setIsPhotoModalOpen(false);
    photoCancelRef.current = false;
    manualTimeOverrideRef.current = true;
    setIsPlaying(false);
    setIsCapturingPhotoSequence(true);

    const firstShot = shots[0];
    if (firstShot.camera === 'custom') {
      setCustomCaptureCameraPose(firstShot.customPose ?? null);
    } else {
      setCustomCaptureCameraPose(null);
      setCameraPreset(firstShot.camera);
    }

    const firstParams = buildEffectiveParams(new Date(firstShot.utcMs));
    if (loc) {
      manualLocationOverrideRef.current = true;
      setSolarParams((prev) => ({
        ...prev,
        latitude: loc.lat,
        longitude: loc.lng,
        timeZoneId: loc.timeZoneId,
        civilTimezoneOffset: firstParams.civilTimezoneOffset,
        autoHistoricalTimezone: true,
        referenceDate: new Date(firstShot.utcMs),
      }));
    } else {
      setSolarParams((prev) => ({
        ...prev,
        referenceDate: new Date(firstShot.utcMs),
      }));
    }

    let cityLoadPromise: Promise<void> | null = null;
    if (loc && sceneTheme === 'city_real') {
      const dist = realCityData
        ? Math.hypot(realCityData.latitude - loc.lat, realCityData.longitude - loc.lng)
        : 999;
      if (dist > 0.05) {
        cityLoadPromise = handleLoadRealCity(loc.lat, loc.lng, loc.name, loc.country, false);
      }
    }

    const buildCompSlots = (cfg: PhotoSequenceConfig): ComparisonSlotState[] | null => {
      if (cfg.layoutMode !== 'comparison4' || !cfg.comparisonSlots) return null;
      return cfg.comparisonSlots.map((slotCfg, idx) => {
        const slotDate = new Date(slotCfg.startMs);
        const slotRes = calculateSolarPosition(buildEffectiveParams(slotDate));
        return {
          slotIndex: idx,
          title: slotCfg.title,
          date: slotDate,
          solarResults: slotRes,
          seasonName: slotRes.seasonInfo.seasonName,
          localCivilFormatted: slotRes.localCivilTimeFormatted,
          solarAltitudeDeg: slotRes.solarAltitudeDeg,
        };
      });
    };

    const initialCompSlots = buildCompSlots(config);
    setPhotoComparisonSlots(initialCompSlots);

    // Ativa Tela Cheia (16:9 1080p)
    try {
      if (appRootRef.current && appRootRef.current.requestFullscreen) {
        await appRootRef.current.requestFullscreen().catch(() => {});
      }
    } catch {
      // Fallback CSS 16:9 segue ativo normalmente
    }

    const waitMs = (ms: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
      });

    const settleFrames = async (delayMs: number) => {
      await waitMs(delayMs);
      for (let f = 0; f < 4; f++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
    };

    const capturedBatch: SavedPhoto[] = [];

    try {
      // Contagem opcional antes da captura (5s padrão, 3s, ou 0s)
      if (config.waitSeconds > 0) {
        showBigBenFeedback(
          `⏳ Tela cheia 16:9 ativada: aguardando ${config.waitSeconds}s para capturar foto(s)...`
        );
        for (let sec = config.waitSeconds; sec >= 1; sec--) {
          if (photoCancelRef.current) break;
          setPhotoCountdownSec(sec);
          await waitMs(1000);
        }
        setPhotoCountdownSec(null);
      }

      if (cityLoadPromise && !photoCancelRef.current) {
        await cityLoadPromise.catch(() => {});
      }

      if (!photoCancelRef.current) {
        for (let i = 0; i < shots.length; i++) {
          if (photoCancelRef.current) break;
          const shot = shots[i];
          const cameraLabel = getCameraChoiceLabel(shot.camera, shot.customPose);
          const utcFullFormatted = `${shot.utcDateStr} ${shot.utcTimeStr}`;

          setPhotoCaptureProgress({
            current: i + 1,
            total: shots.length,
            title: shot.title,
            utcLabel: utcFullFormatted,
            cameraLabel,
          });

          if (shot.camera === 'custom') {
            setCustomCaptureCameraPose(shot.customPose ?? null);
          } else {
            setCustomCaptureCameraPose(null);
            setCameraPreset(shot.camera);
          }
          const shotDate = new Date(shot.utcMs);
          const shotParams = buildEffectiveParams(shotDate);
          setSolarParams((prev) => ({
            ...prev,
            ...(loc
              ? {
                  latitude: loc.lat,
                  longitude: loc.lng,
                  timeZoneId: loc.timeZoneId,
                  civilTimezoneOffset: shotParams.civilTimezoneOffset,
                  autoHistoricalTimezone: true,
                }
              : {}),
            referenceDate: shotDate,
          }));

          const activeCompSlots = buildCompSlots(config);
          if (activeCompSlots) {
            setPhotoComparisonSlots(activeCompSlots);
          }

          await settleFrames(420);
          if (photoCancelRef.current) break;

          const webglCanvas =
            world3DRef.current?.renderCaptureFrame() ??
            world3DRef.current?.getCanvasElement() ??
            document.querySelector('canvas');

          if (webglCanvas) {
            const shotRes = calculateSolarPosition(shotParams);
            const formatDateDDMM = (d: Date) =>
              `${String(d.getUTCDate()).padStart(2, '0')}/${String(
                d.getUTCMonth() + 1
              ).padStart(2, '0')}/${d.getUTCFullYear()}`;
            const localDateLabel = formatDateDDMM(shotRes.localCivilTimeDate);
            const locationName =
              loc?.name || realCityData?.cityName || solarParamsRef.current.timeZoneId || 'Local Solar';

            let slotsPayload: VideoTelemetrySlot[] | undefined;
            if (config.layoutMode === 'comparison4' && activeCompSlots && activeCompSlots.length === 4) {
              slotsPayload = activeCompSlots.map((s) => ({
                slotIndex: s.slotIndex,
                title: s.title,
                seasonName: s.seasonName,
                dateLabel: formatDateDDMM(s.solarResults.localCivilTimeDate),
                localCivilTimeFormatted: s.localCivilFormatted,
                solarAltitudeDeg: s.solarAltitudeDeg,
              }));
            }

            const dataUrl = renderPhotoDataUrl(
              webglCanvas,
              {
                mode: config.layoutMode,
                centerUtcTimeFormatted: shot.utcTimeStr,
                utcFullFormatted,
                cameraLabel,
                photoBadgeLabel:
                  shots.length > 1
                    ? `📷 FOTO ${String(i + 1).padStart(2, '0')}/${String(shots.length).padStart(2, '0')}`
                    : `📷 ${shot.title || 'FOTO UTC+0'}`,
                includeOverlay: config.includeTelemetryOverlay,
                localCivilTimeFormatted: shotRes.localCivilTimeFormatted,
                dateLabel: localDateLabel,
                solarAltitudeDeg: shotRes.solarAltitudeDeg,
                seasonName: shotRes.seasonInfo.seasonName,
                locationLabel: locationName,
                slots: slotsPayload,
              },
              config.format
            );

            const saved: SavedPhoto = {
              id: `photo_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
              dataUrl,
              dateStr: localDateLabel,
              locationName,
              title: shot.title || `Foto ${i + 1}`,
              utcDateTimeStr: utcFullFormatted,
              civilTimeStr: shotRes.localCivilTimeFormatted,
              solarAltitudeDeg: shotRes.solarAltitudeDeg,
              seasonName: shotRes.seasonInfo.seasonName,
              cameraLabel,
              sequenceIndex: i + 1,
              sequenceTotal: shots.length,
              format: config.format,
            };

            capturedBatch.push(saved);

            if (config.autoDownload) {
              const filename = buildPhotoFilename(
                i + 1,
                shots.length,
                shot.utcDateStr,
                shot.utcTimeStr,
                config.format
              );
              triggerPhotoDownload(dataUrl, filename);
              if (i < shots.length - 1) {
                await waitMs(220);
              }
            }
          }
        }
      }
    } finally {
      if (capturedBatch.length > 0) {
        setPhotosGallery((prev) => [...capturedBatch, ...prev]);
      }
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      setPhotoCountdownSec(null);
      setPhotoCaptureProgress(null);
      setCustomCaptureCameraPose(null);
      setPhotoComparisonSlots(null);
      setIsCapturingPhotoSequence(false);
      setCameraPreset(prevCameraPreset);
      setSolarParams((prev) => ({
        ...prev,
        referenceDate: prevRefDate,
      }));
      setIsPlaying(prevWasPlaying);

      if (capturedBatch.length > 0) {
        setIsGalleryOpen(true);
        showBigBenFeedback(
          `📸 ${capturedBatch.length} foto${capturedBatch.length > 1 ? 's' : ''} 1080p capturada${capturedBatch.length > 1 ? 's' : ''} (UTC+0)!`
        );
      } else if (photoCancelRef.current) {
        showBigBenFeedback('⏹ Captura de fotos cancelada.');
      }
    }
  };

  // Hook useEffect que monitora o cronograma de reforma do Big Ben
  useEffect(() => {
    if (forceMaxBells) {
      if (bigBenBellVolume < 1.0) {
        setBigBenBellVolume(1.0);
      }
      return;
    }
    const curDate = solarParams.referenceDate;
    const reno = evaluateBigBenRenovationState(curDate);
    const isRestricted = reno.renovationActive && reno.bellsMode === 'disconnected';
    if (isRestricted && bigBenBellVolume > 0) {
      setBigBenBellVolume(0);
    }
  }, [solarParams.referenceDate, forceMaxBells, bigBenBellVolume]);

  const handleCorrectBigBenError = () => {
    setBigBenPostTransitionErrorMin(0);
    showBigBenFeedback('🪙 Pesos de moeda ajustados no pêndulo — erro corrigido para 0,0s!');
  };

  const handlePreviewBigBenTimbre = (overrideTimbre?: BigBenBellTimbre) => {
    const t = overrideTimbre ?? bigBenBellTimbre;
    setBigBenAudioPreviewBellId(4);
    setBigBenAudioPreviewSeq((s) => s + 1);
    showBigBenFeedback(
      t === 'classico_100_realista' || t === 'classico_1859'
        ? '🔔 Badalada de Teste: Big Ben clássico 100% Realista (Bronze 1859 Whitechapel)'
        : '🔔 Badalada de Teste: Sino de igreja moderno (Afinação Simpson Harmônica)'
    );
  };

  const handlePreviewBigBenBell = (bellId: BigBenBellId = 4) => {
    setBigBenAudioPreviewBellId(bellId);
    setBigBenAudioPreviewSeq((s) => s + 1);
    showBigBenFeedback(
      bellId === 4
        ? `👑 Badalada do Grande Sino Big Ben (E2 · Intensidade ${(bigBenGreatBellIntensity * 100).toFixed(0)}% · Alcance ${(bigBenGreatBellPropagationDistance / 1000).toFixed(1)} km)`
        : `🎼 Badalada Quarto Westminster (Sino ${bellId + 1} · Intensidade ${(bigBenQuarterIntensity * 100).toFixed(0)}% · Alcance ${(bigBenQuarterPropagationDistance / 1000).toFixed(1)} km)`
    );
  };

  const handleJumpLondonEyeNewYear = () => {
    manualTimeOverrideRef.current = true;
    const yr = solarParams.referenceDate.getUTCFullYear();
    const targetUtc = new Date(Date.UTC(yr, 11, 31, 23, 59, 20));
    setSolarParams((prev) => ({
      ...prev,
      referenceDate: targetUtc,
      timeZoneId: 'Europe/London',
      civilTimezoneOffset: 0,
      gameTimeSpeed: 1,
    }));
    setSceneTheme('city_real');
    setViewMode('landscape');
    setAutoNewYearShowEnabled(true);
    setBigBenInteriorView('clock_room');
    setBigBenTvViewSeq((s) => s + 1);
    if (!isPlaying) setIsPlaying(true);
    void handleLoadRealCity(51.5007, -0.1246, 'Londres (London Eye & Big Ben)', 'Reino Unido', true);
    showBigBenFeedback('🎆 Salto para 31/12 23:59:20 — Show de Virada London Eye & Big Ben ativado!');
  };

  const executeFireworksCountdownTrigger = useCallback(
    (mode: FireworksCountdownTargetMode) => {
      setSceneTheme('city_real');
      setViewMode('landscape');
      setAutoNewYearShowEnabled(true);
      if (!isPlaying) setIsPlaying(true);

      if (mode === 'festival') {
        setFireworksFrequency('festival');
        setFireworkManualCommand({
          seq: fireworkSeqRef.current++,
          typeId: 'torta_display',
          caliber: 'super_hiper_mega',
        });
        showBigBenFeedback('⏱️ Contagem zerada! Modo Festival iniciado em todos os prédios!');
      } else if (mode === 'london_nye_00') {
        manualTimeOverrideRef.current = true;
        const yr = solarParamsRef.current.referenceDate.getUTCFullYear();
        const nyStartYr =
          solarParamsRef.current.referenceDate.getUTCMonth() === 0 &&
          solarParamsRef.current.referenceDate.getUTCDate() === 1 &&
          solarParamsRef.current.referenceDate.getUTCHours() < 12
            ? yr
            : yr + 1;
        const targetUtc = new Date(Date.UTC(nyStartYr, 0, 1, 0, 0, 0));
        setSolarParams((prev) => ({
          ...prev,
          referenceDate: targetUtc,
          timeZoneId: 'Europe/London',
          civilTimezoneOffset: 0,
          gameTimeSpeed: 1,
        }));
        if (
          Math.hypot(
            solarParamsRef.current.latitude - 51.5007,
            solarParamsRef.current.longitude + 0.1246
          ) > 0.1
        ) {
          void handleLoadRealCity(
            51.5007,
            -0.1246,
            'Londres (London Eye & Big Ben)',
            'Reino Unido',
            true
          );
        }
        showBigBenFeedback('⏱️ 00:00:00! Show da Virada London Eye & Bases & Big Ben iniciado!');
      } else {
        setFireworksFrequency('alta');
        setFireworkManualCommand({
          seq: fireworkSeqRef.current++,
          typeId: 'crisantemo',
          caliber: 'super_hiper_mega',
        });
        showBigBenFeedback('⏱️ Contagem zerada! Exibição sincronizada em Frequência Alta iniciada!');
      }
    },
    [isPlaying]
  );

  const handleStartFireworksCountdown = (overrideSec?: number) => {
    const sec = Math.max(1, Math.min(3600, Math.round(overrideSec ?? fireworksCountdownDurationSec)));
    const ms =
      fireworksCountdownStatus === 'paused' && overrideSec === undefined && fireworksCountdownRemainingMs > 0
        ? fireworksCountdownRemainingMs
        : sec * 1000;
    fireworksCountdownDeadlineRef.current = performance.now() + ms;
    setFireworksCountdownRemainingMs(ms);
    setFireworksCountdownStatus('running');
  };

  const handlePauseFireworksCountdown = () => {
    if (fireworksCountdownStatus === 'running') {
      const rem = Math.max(0, fireworksCountdownDeadlineRef.current - performance.now());
      setFireworksCountdownRemainingMs(rem);
      setFireworksCountdownStatus('paused');
    }
  };

  const handleResetFireworksCountdown = (newDurationSec?: number) => {
    const sec = Math.max(1, Math.min(3600, Math.round(newDurationSec ?? fireworksCountdownDurationSec)));
    if (newDurationSec !== undefined) {
      setFireworksCountdownDurationSec(sec);
    }
    setFireworksCountdownStatus('idle');
    setFireworksCountdownRemainingMs(sec * 1000);
  };

  useEffect(() => {
    if (fireworksCountdownStatus !== 'running') return;
    const id = window.setInterval(() => {
      const rem = fireworksCountdownDeadlineRef.current - performance.now();
      if (rem <= 0) {
        window.clearInterval(id);
        setFireworksCountdownRemainingMs(0);
        setFireworksCountdownStatus('triggered');
        executeFireworksCountdownTrigger(fireworksCountdownTargetMode);
      } else {
        setFireworksCountdownRemainingMs(rem);
      }
    }, 35);
    return () => window.clearInterval(id);
  }, [fireworksCountdownStatus, fireworksCountdownTargetMode, executeFireworksCountdownTrigger]);

  const showBigBenFeedback = (msg: string) => {
    setBigBenTouchFeedback(msg);
    if (bigBenFeedbackTimerRef.current !== null) {
      window.clearTimeout(bigBenFeedbackTimerRef.current);
    }
    bigBenFeedbackTimerRef.current = window.setTimeout(() => {
      setBigBenTouchFeedback(null);
    }, 3200);
  };

  const handleBigBenAdjustTimeMs = (deltaMs: number, feedback?: string) => {
    manualTimeOverrideRef.current = true;
    setSolarParams((prev) => ({
      ...prev,
      referenceDate: new Date(prev.referenceDate.getTime() + deltaMs),
    }));
    if (feedback) {
      showBigBenFeedback(feedback);
    }
  };

  const handleChangeBigBenInteriorView = (nextView: BigBenInteriorView) => {
    setBigBenInteriorView(nextView);
    if (nextView !== 'none') {
      setEnteredBuildingTarget(null);
      setBuildingInteriorTelemetry(null);
      setNearbyEnterable(null);
      setBigBenCameraResetSeq((s) => s + 1);
      setViewMode('landscape');
      setSceneTheme('city_real');
      if (
        !realCityData ||
        !/londres|london|westminster/i.test(realCityData.cityName || '')
      ) {
        void handleLoadRealCity(
          51.502371,
          -0.121073,
          'Londres (Westminster & Big Ben)',
          'Reino Unido',
          true
        );
      }
    }
  };

  // Load Google Maps Platform API key
  useEffect(() => {
    getGoogleMapsApiKey().then((key) => {
      if (key) setMapsApiKey(key);
    });

    const handleQuotaExceeded = () => {
      setQuotaExceeded(true);
    };

    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const applyLiveUserCoordinates = (lat: number, lon: number, force: boolean) => {
    const cleanLat = Number(lat.toFixed(5));
    const cleanLon = Number(lon.toFixed(5));
    const liveNow = new Date();
    const { systemTzId, offsetHours } = resolveSystemLiveTimezone(liveNow);

    setSolarParams((prev) => {
      if (!force && manualLocationOverrideRef.current) {
        return prev;
      }
      const keepLiveTime = force || !manualTimeOverrideRef.current;
      return {
        ...prev,
        latitude: cleanLat,
        longitude: cleanLon,
        timeZoneId: systemTzId,
        civilTimezoneOffset: offsetHours,
        timezoneSystemMode: 'noaa_official',
        autoHistoricalTimezone: true,
        ...(keepLiveTime ? { referenceDate: liveNow, gameTimeSpeed: 1 } : {}),
      };
    });
  };

  const detectAndApplyLiveUserLocation = async (force = false) => {
    const tryIpFallback = async () => {
      if (!force && manualLocationOverrideRef.current) return;
      const endpoints = ['https://ipwho.is/', 'https://get.geojs.io/v1/ip/geo.json'];
      for (const url of endpoints) {
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
          if (!res.ok) continue;
          const data = await res.json();
          const rawLat = Number(data?.latitude);
          const rawLon = Number(data?.longitude);
          if (
            Number.isFinite(rawLat) &&
            Number.isFinite(rawLon) &&
            Math.abs(rawLat) <= 90 &&
            Math.abs(rawLon) <= 180 &&
            (Math.abs(rawLat) > 0.001 || Math.abs(rawLon) > 0.001)
          ) {
            applyLiveUserCoordinates(rawLat, rawLon, force);
            return;
          }
        } catch {
          // Try next endpoint
        }
      }
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyLiveUserCoordinates(pos.coords.latitude, pos.coords.longitude, force);
        },
        () => {
          void tryIpFallback();
        },
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
      );
    } else {
      await tryIpFallback();
    }
  };

  // Automatically enter live mode at user's exact location and system timezone on startup
  useEffect(() => {
    void detectAndApplyLiveUserLocation(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Calculated results & Moon Ephemeris
  const [solarResults, setSolarResults] = useState<SolarCalculationResult>(() =>
    calculateSolarPosition(solarParams)
  );
  const solarResultsRef = useRef<SolarCalculationResult>(solarResults);
  solarResultsRef.current = solarResults;
  const [moonState, setMoonState] = useState<MoonStateTelemetry>(() => {
    const initial = calculateSolarPosition(solarParams);
    return calculateMoonState(
      solarParams.referenceDate,
      solarParams.latitude,
      solarParams.longitude,
      initial.solarAltitudeDeg,
      initial.solarAzimuthDeg
    );
  });
  const [liveWeather, setLiveWeather] = useState<LiveWeatherTelemetry>(() => {
    const initial = calculateSolarPosition(solarParams);
    const initGeo = resolveAutomaticGeoFeature(solarParams.latitude, solarParams.longitude);
    return synthesizeClimateWeather(
      solarParams.latitude,
      solarParams.longitude,
      solarParams.referenceDate,
      initial.solarAltitudeDeg,
      initial.declinationDeg,
      solarParams.axialTilt,
      {
        geoFeatureId: initGeo.featureId,
        geoFeatureMode: 'auto',
      }
    );
  });

  const altitudeAboveGroundM =
    cameraPreset === 'drone'
      ? Math.max(0, droneTelemetry.altitudeM)
      : sceneTheme === 'city_real' && realCityVehicleMode === 'plane'
        ? Math.max(0, realCityTelemetry.altitudeM)
        : 0;

  const baseGeoInfoForWeather: ResolvedGeoLocationInfo =
    geoFeatureMode !== 'auto'
      ? {
          featureId: geoFeatureMode,
          mode: geoFeatureMode,
          source: 'manual',
          reason: 'Local geográfico escolhido manualmente',
        }
      : osmAutoGeoInfo ||
        resolveAutomaticGeoFeature(
          solarParams.latitude,
          solarParams.longitude,
          liveWeather,
          realCityData?.cityName
        );

  const effectiveWeather = useMemo(
    () =>
      computeIntegratedClimateReport({
        rawWeather: liveWeather,
        weatherMode,
        latitude: solarParams.latitude,
        longitude: solarParams.longitude,
        referenceDate: solarParams.referenceDate,
        solarAltitudeDeg: solarResults.solarAltitudeDeg,
        declinationDeg: solarResults.declinationDeg,
        axialTiltDeg: solarParams.axialTilt,
        localCivilHourFraction: solarResults.localCivilHourFraction,
        eclipseObscuration: moonState.solarEclipseObscuration,
        altitudeAboveGroundM,
        climateTrendOffsetC,
        geoFeatureId: baseGeoInfoForWeather.featureId,
        geoFeatureMode,
        placeName: realCityData?.cityName,
      }),
    [
      liveWeather,
      weatherMode,
      solarParams.latitude,
      solarParams.longitude,
      solarParams.referenceDate,
      solarResults.solarAltitudeDeg,
      solarResults.declinationDeg,
      solarParams.axialTilt,
      solarResults.localCivilHourFraction,
      moonState.solarEclipseObscuration,
      altitudeAboveGroundM,
      climateTrendOffsetC,
      baseGeoInfoForWeather.featureId,
      geoFeatureMode,
      realCityData?.cityName,
    ]
  );

  const activeWeatherCondition: Exclude<WeatherConditionId, 'real'> =
    weatherMode === 'real' ? effectiveWeather.conditionId : weatherMode;

  const lastWeatherKeyRef = useRef<string>('');
  const weatherCacheRef = useRef<Map<string, LiveWeatherTelemetry>>(new Map());
  const lastTimeRef = useRef<number>(performance.now());
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const nextSolar = calculateSolarPosition(solarParams);
    setSolarResults(nextSolar);
    setMoonState(
      calculateMoonState(
        solarParams.referenceDate,
        solarParams.latitude,
        solarParams.longitude,
        nextSolar.solarAltitudeDeg,
        nextSolar.solarAzimuthDeg
      )
    );

    const dateIsoHour = solarParams.referenceDate.toISOString().slice(0, 13);
    const wKey = `${solarParams.latitude.toFixed(2)},${solarParams.longitude.toFixed(2)},${dateIsoHour}`;
    if (lastWeatherKeyRef.current !== wKey) {
      lastWeatherKeyRef.current = wKey;
      const cached = weatherCacheRef.current.get(wKey);
      if (cached) {
        setLiveWeather(cached);
        return;
      }

      const synthAutoGeo =
        osmAutoGeoInfo ||
        resolveAutomaticGeoFeature(
          solarParams.latitude,
          solarParams.longitude,
          undefined,
          realCityData?.cityName
        );

      // Instant baseline synthesis so UI updates immediately
      setLiveWeather(
        synthesizeClimateWeather(
          solarParams.latitude,
          solarParams.longitude,
          solarParams.referenceDate,
          nextSolar.solarAltitudeDeg,
          nextSolar.declinationDeg,
          solarParams.axialTilt,
          {
            geoFeatureId: synthAutoGeo.featureId,
            geoFeatureMode: 'auto',
            placeName: realCityData?.cityName,
          }
        )
      );

      // Avoid spamming network requests while high-speed timelapse is playing (>120x)
      if (isPlaying && solarParams.gameTimeSpeed > 120) {
        return;
      }

      let cancelled = false;
      fetchRealWeatherForLocation(
        solarParams.latitude,
        solarParams.longitude,
        solarParams.referenceDate,
        nextSolar.solarAltitudeDeg,
        nextSolar.declinationDeg
      ).then((fetched) => {
        if (weatherCacheRef.current.size > 200) {
          const oldestKey = weatherCacheRef.current.keys().next().value;
          if (oldestKey) weatherCacheRef.current.delete(oldestKey);
        }
        weatherCacheRef.current.set(wKey, fetched);
        if (!cancelled) setLiveWeather(fetched);
      });
      return () => {
        cancelled = true;
      };
    }
  }, [solarParams, isPlaying]);

  useEffect(() => {
    if (!isPlaying) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const deltaSec = Math.min((now - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = now;

      setSolarParams((prev) => {
        const curMs = prev.referenceDate.getTime();
        const curDwell = prev.leapSecondDwellMs || 0;
        const curHourDwell = prev.leapHourDwellMs || 0;
        const curShift = prev.solarLeapShiftMs || 0;
        const msToAdd = deltaSec * prev.gameTimeSpeed * 1000;
        const cfg = alternativeLeapCalendarRef.current;

        // 1a. Já estamos dentro da Hora Bissexta +1h (24:00:00..24:59:59 UTC)
        if (curHourDwell > 0 && msToAdd > 0) {
          const nextHourDwell = curHourDwell + msToAdd;
          if (nextHourDwell < 3600000) {
            return { ...prev, leapHourDwellMs: nextHourDwell, leapSecondDwellMs: 0 };
          }
          const overflow = nextHourDwell - 3600000;
          return {
            ...prev,
            referenceDate: new Date(curMs + 1 + overflow),
            leapHourDwellMs: 0,
            leapSecondDwellMs: 0,
            solarLeapShiftMs: curShift + 3600000,
          };
        }

        // 1b. Já estamos dentro do segundo intercalar :60 (leapSecondDwellMs > 0)
        if (curDwell > 0 && msToAdd > 0) {
          const nextDwell = curDwell + msToAdd;
          if (nextDwell < 1000) {
            return { ...prev, leapSecondDwellMs: nextDwell };
          }
          const overflow = nextDwell - 1000;
          // prev.referenceDate estava fixado em T_59 + 999; +1ms entra exatamente em 00:00:00.000
          // A Hora Solar não parou durante :60, então acumula +1000ms relativos ao relógio civil
          return {
            ...prev,
            referenceDate: new Date(curMs + 1 + overflow),
            leapSecondDwellMs: 0,
            solarLeapShiftMs: curShift + 1000,
          };
        }

        // 2. Verifica se existe Hora Bissexta (+1h / -1h) ou Segundo Bissexto real/teste no dia UTC atual
        if (msToAdd > 0 && msToAdd <= 60000) {
          const dUtc = prev.referenceDate;
          const t225959SameDay = Date.UTC(
            dUtc.getUTCFullYear(),
            dUtc.getUTCMonth(),
            dUtc.getUTCDate(),
            22,
            59,
            59
          );
          const t59SameDay = Date.UTC(
            dUtc.getUTCFullYear(),
            dUtc.getUTCMonth(),
            dUtc.getUTCDate(),
            23,
            59,
            59
          );

          // 2a. Nova Regra Prevista: Hora Bissexta (somente se houver Hora Bissexta agendada)
          const lhNeg = findScheduledLeapHourForUtcMs(t225959SameDay, cfg);
          if (lhNeg && lhNeg.direction === 'negative_skip_23h') {
            if (curMs < t225959SameDay + 1000 && curMs + msToAdd >= t225959SameDay + 1000) {
              return {
                ...prev,
                referenceDate: new Date(curMs + msToAdd + 3600000),
                leapHourDwellMs: 0,
                leapSecondDwellMs: 0,
                solarLeapShiftMs: curShift - 3600000,
              };
            }
          }

          const lhPos = findScheduledLeapHourForUtcMs(t59SameDay, cfg);
          if (lhPos && lhPos.direction === 'positive_1h') {
            if (curMs < t59SameDay + 1000 && curMs + msToAdd >= t59SameDay + 1000) {
              const overflowIntoHour = curMs + msToAdd - (t59SameDay + 1000);
              if (overflowIntoHour < 3600000) {
                return {
                  ...prev,
                  referenceDate: new Date(t59SameDay + 999),
                  leapHourDwellMs: Math.max(1, overflowIntoHour),
                  leapSecondDwellMs: 0,
                };
              }
              return {
                ...prev,
                referenceDate: new Date(t59SameDay + 1000 + (overflowIntoHour - 3600000)),
                leapHourDwellMs: 0,
                leapSecondDwellMs: 0,
                solarLeapShiftMs: curShift + 3600000,
              };
            }
          }

          // 2b. Segundo Bissexto (somente se realmente existir na data ou teste manual ativo)
          const ev = findScheduledLeapEventForUtcMs(t59SameDay, cfg);
          if (ev) {
            if (ev.direction === 'negative_skip_59') {
              if (curMs < t59SameDay && curMs + msToAdd >= t59SameDay) {
                return {
                  ...prev,
                  referenceDate: new Date(curMs + msToAdd + 1000),
                  leapSecondDwellMs: 0,
                  leapHourDwellMs: 0,
                  solarLeapShiftMs: curShift - 1000,
                };
              }
              if (curMs >= t59SameDay && curMs < t59SameDay + 1000) {
                return {
                  ...prev,
                  referenceDate: new Date(t59SameDay + 1000),
                  leapSecondDwellMs: 0,
                  leapHourDwellMs: 0,
                  solarLeapShiftMs: curShift - 1000,
                };
              }
            } else if (ev.direction === 'positive_60') {
              if (curMs < t59SameDay + 1000 && curMs + msToAdd >= t59SameDay + 1000) {
                const overflowInto60 = curMs + msToAdd - (t59SameDay + 1000);
                if (overflowInto60 < 1000) {
                  return {
                    ...prev,
                    referenceDate: new Date(t59SameDay + 999),
                    leapSecondDwellMs: Math.max(1, overflowInto60),
                    leapHourDwellMs: 0,
                  };
                }
                return {
                  ...prev,
                  referenceDate: new Date(t59SameDay + 1000 + (overflowInto60 - 1000)),
                  leapSecondDwellMs: 0,
                  leapHourDwellMs: 0,
                  solarLeapShiftMs: curShift + 1000,
                };
              }
            }
          }
        }

        const newDate = new Date(curMs + msToAdd);
        return { ...prev, referenceDate: newDate, leapSecondDwellMs: 0, leapHourDwellMs: 0 };
      });

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying]);

  // Handle parameter updates and manage all 14 Timezone System selections
  const handleUpdateParams = (
    newParams: Partial<SolarInputParameters>,
    options?: SolarUpdateOptions
  ) => {
    if (
      newParams.latitude !== undefined ||
      newParams.longitude !== undefined ||
      newParams.timeZoneId !== undefined ||
      newParams.timezoneSystemMode !== undefined
    ) {
      manualLocationOverrideRef.current = true;
    }
    if (newParams.referenceDate !== undefined || newParams.gameTimeSpeed !== undefined) {
      manualTimeOverrideRef.current = true;
    }
    const normalizedParams: Partial<SolarInputParameters> =
      newParams.referenceDate !== undefined
        ? {
            ...newParams,
            leapSecondDwellMs: newParams.leapSecondDwellMs ?? 0,
            leapHourDwellMs: newParams.leapHourDwellMs ?? 0,
          }
        : newParams;
    newParams = normalizedParams;

    let shouldAsyncRefineNoaa: { lat: number; lon: number; date: Date } | null = null;

    const isSyntheticZoneId = (tz?: string) =>
      !tz ||
      tz === 'UTC' ||
      tz === 'TAI' ||
      tz === 'TT/TDT' ||
      tz === 'Solar/LST' ||
      tz === 'Solar/LMT' ||
      tz === 'Custom' ||
      tz === 'CustomOwn' ||
      tz.startsWith('CustomOwn/') ||
      tz === 'BMT/Swatch' ||
      tz === 'Astronomical/LMST' ||
      tz === 'Historical/Decimal10h' ||
      tz.startsWith('Etc/GMT') ||
      tz.startsWith('NATO/') ||
      tz.startsWith('Standard/') ||
      tz.startsWith('PermDST/');

    setSolarParams((prev) => {
      // Quando mudar de local apenas tocando no mapa, mantém exatamente o mesmo UTC e fuso ativo
      if (
        options?.preserveTimezone &&
        !newParams.timezoneSystemMode &&
        newParams.civilTimezoneOffset === undefined &&
        !newParams.timeZoneId
      ) {
        return {
          ...prev,
          ...newParams,
        };
      }

      const activeSystem = newParams.timezoneSystemMode || prev.timezoneSystemMode || 'noaa_official';
      const coordChanged =
        (newParams.latitude !== undefined && Math.abs(newParams.latitude - prev.latitude) > 0.0001) ||
        (newParams.longitude !== undefined && Math.abs(newParams.longitude - prev.longitude) > 0.0001);

      const nextLat = newParams.latitude !== undefined ? newParams.latitude : prev.latitude;
      const nextLon = newParams.longitude !== undefined ? newParams.longitude : prev.longitude;
      const nextDate = newParams.referenceDate || prev.referenceDate;

      // 1. NOAA Nautical Meridians (15° bands)
      if (activeSystem === 'noaa_nautical') {
        const nautOffset = Math.max(-12, Math.min(14, Math.round(nextLon / 15)));
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'noaa_nautical',
          civilTimezoneOffset: nautOffset,
          timeZoneId: nautOffset === 0 ? 'Etc/GMT' : (nautOffset > 0 ? `Etc/GMT-${nautOffset}` : `Etc/GMT+${Math.abs(nautOffset)}`),
          autoHistoricalTimezone: false,
        };
      }

      // 2. Military / Aviation NATO (A-M, N-Y, Z)
      if (activeSystem === 'military_nato') {
        const milOffset = Math.max(-12, Math.min(12, Math.round(nextLon / 15)));
        const nato = getNatoZoneDetails(milOffset);
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'military_nato',
          civilTimezoneOffset: milOffset,
          timeZoneId: `NATO/${nato.phonetic}`,
          autoHistoricalTimezone: false,
        };
      }

      // 3. UTC+0 / GMT Standard
      if (activeSystem === 'utc_standard') {
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'utc_standard',
          civilTimezoneOffset: 0,
          timeZoneId: 'UTC',
          autoHistoricalTimezone: false,
        };
      }

      // 4. International Atomic Time (TAI = UTC + 37s)
      if (activeSystem === 'tai_atomic') {
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'tai_atomic',
          civilTimezoneOffset: 37 / 3600,
          timeZoneId: 'TAI',
          autoHistoricalTimezone: false,
        };
      }

      // 5. Terrestrial Time / NASA Ephemeris (TT = UTC + 69.184s)
      if (activeSystem === 'terrestrial_time_tt') {
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'terrestrial_time_tt',
          civilTimezoneOffset: 69.184 / 3600,
          timeZoneId: 'TT/TDT',
          autoHistoricalTimezone: false,
        };
      }

      // 6. Swatch Internet Time (.beats @ BMT UTC+1)
      if (activeSystem === 'swatch_beats') {
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'swatch_beats',
          civilTimezoneOffset: 1,
          timeZoneId: 'BMT/Swatch',
          autoHistoricalTimezone: false,
        };
      }

      // 7. True Local Solar Time (LST)
      if (activeSystem === 'solar_lst') {
        const approxSolarOffset = Number((nextLon / 15).toFixed(2));
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'solar_lst',
          civilTimezoneOffset: approxSolarOffset,
          timeZoneId: 'Solar/LST',
          autoHistoricalTimezone: false,
        };
      }

      // 8. Local Mean Time (LMT Pré-1883)
      if (activeSystem === 'lmt_mean') {
        const lmtOffset = Number((nextLon / 15).toFixed(2));
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'lmt_mean',
          civilTimezoneOffset: lmtOffset,
          timeZoneId: 'Solar/LMT',
          autoHistoricalTimezone: false,
        };
      }

      // 9. French Revolutionary Decimal Time (10h/day)
      if (activeSystem === 'french_decimal') {
        const lmtOffset = Number((nextLon / 15).toFixed(2));
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'french_decimal',
          civilTimezoneOffset: lmtOffset,
          timeZoneId: 'Historical/Decimal10h',
          autoHistoricalTimezone: false,
        };
      }

      // 10. Local Mean Sidereal Time (LMST - Stars Clock)
      if (activeSystem === 'sidereal_time') {
        const approxOffset = Number((nextLon / 15).toFixed(2));
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'sidereal_time',
          civilTimezoneOffset: approxOffset,
          timeZoneId: 'Astronomical/LMST',
          autoHistoricalTimezone: false,
        };
      }

      // 11. Manual / Custom Offset
      if (activeSystem === 'manual_custom') {
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'manual_custom',
          timeZoneId: newParams.timeZoneId || (prev.timezoneSystemMode === 'manual_custom' ? prev.timeZoneId : 'Custom'),
          autoHistoricalTimezone: false,
        };
      }

      // 11a. Fuso Horário Próprio (Tabela Sazonal & Mudanças de Horário por Local)
      if (activeSystem === 'custom_own') {
        const preferred =
          newParams.customOwnTimezone ||
          prev.customOwnTimezone ||
          loadStoredCustomTimezoneProfile();
        if (newParams.customOwnTimezone) {
          saveCustomTimezoneProfile(newParams.customOwnTimezone);
        }
        const locMatch = resolveCustomOwnProfileForLocation(
          nextLat,
          nextLon,
          newParams.customOwnTimezone || preferred
        );
        const activeCustomProfile = locMatch.matchedProfile || preferred;
        const resolvedCustom = resolveCustomOwnTimezoneOffset(activeCustomProfile, nextDate, {
          lat: nextLat,
          lon: nextLon,
        });
        let appliedOffset = resolvedCustom.offsetHours;
        let resolvedTzId = 'CustomOwn';
        if (resolvedCustom.matchedByCoverage === false) {
          const noaaFallback = classifyNoaaTimezone(nextLat, nextLon);
          appliedOffset = getHistoricalTimezoneOffset(noaaFallback.timeZoneId, nextDate).offsetHours;
          resolvedTzId = noaaFallback.timeZoneId;
        }
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'custom_own',
          timeZoneId: resolvedTzId,
          civilTimezoneOffset: appliedOffset,
          autoHistoricalTimezone: true,
          customOwnTimezone: activeCustomProfile,
        };
      }

      // 11b. Regional / Distinct DST Calendar Systems (Cuba, EUA, Cancún, Marrocos Ramadã, Egito, Israel, Chile, Lord Howe)
      const regionalIana = getIanaForSystemMode(activeSystem);
      if (regionalIana) {
        const resolved = getHistoricalTimezoneOffset(regionalIana, nextDate);
        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: activeSystem,
          timeZoneId: regionalIana,
          civilTimezoneOffset: resolved.offsetHours,
          autoHistoricalTimezone: true,
        };
      }

      // 12 & 13. Railway Standard (Fixed No-DST) & Permanent DST (+1h Continuous)
      if (activeSystem === 'railway_standard' || activeSystem === 'permanent_dst') {
        let targetTzId = newParams.timeZoneId || prev.timeZoneId;
        if (!newParams.timeZoneId && (coordChanged || isSyntheticZoneId(prev.timeZoneId))) {
          const noaaClass = classifyNoaaTimezone(nextLat, nextLon);
          targetTzId = noaaClass.timeZoneId;
          shouldAsyncRefineNoaa = { lat: nextLat, lon: nextLon, date: nextDate };
        }
        const year = nextDate.getUTCFullYear();
        let stdOffset = Math.max(-12, Math.min(14, Math.round(nextLon / 15)));
        if (targetTzId && !isSyntheticZoneId(targetTzId)) {
          const jan = getHistoricalTimezoneOffset(targetTzId, new Date(Date.UTC(year, 0, 1, 12, 0, 0)));
          const jul = getHistoricalTimezoneOffset(targetTzId, new Date(Date.UTC(year, 6, 1, 12, 0, 0)));
          stdOffset = Math.min(jan.offsetHours, jul.offsetHours);
        }
        const computedOffset = activeSystem === 'permanent_dst' ? Math.min(14, stdOffset + 1) : stdOffset;

        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: activeSystem,
          timeZoneId: targetTzId || `Standard/UTC${computedOffset >= 0 ? '+' : ''}${computedOffset}`,
          civilTimezoneOffset: computedOffset,
          autoHistoricalTimezone: false,
        };
      }

      // 14. 'noaa_official' (Default): resolve official political/administrative NOAA IANA timezone
      const switchingIntoNoaaWithoutExplicitZone =
        !newParams.timeZoneId &&
        (coordChanged || prev.timezoneSystemMode !== 'noaa_official' || isSyntheticZoneId(prev.timeZoneId));

      if (switchingIntoNoaaWithoutExplicitZone) {
        const noaaClass = classifyNoaaTimezone(nextLat, nextLon);
        const resolved = getHistoricalTimezoneOffset(noaaClass.timeZoneId, nextDate);
        shouldAsyncRefineNoaa = { lat: nextLat, lon: nextLon, date: nextDate };

        return {
          ...prev,
          ...newParams,
          timezoneSystemMode: 'noaa_official',
          timeZoneId: noaaClass.timeZoneId,
          civilTimezoneOffset: resolved.offsetHours,
          autoHistoricalTimezone: true,
        };
      }

      if (newParams.timeZoneId && newParams.civilTimezoneOffset === undefined) {
        const resolved = getHistoricalTimezoneOffset(newParams.timeZoneId, nextDate);
        return {
          ...prev,
          ...newParams,
          civilTimezoneOffset: resolved.offsetHours,
          timezoneSystemMode: activeSystem,
          autoHistoricalTimezone: true,
        };
      }

      return {
        ...prev,
        ...newParams,
        timezoneSystemMode: activeSystem,
        autoHistoricalTimezone: newParams.autoHistoricalTimezone !== undefined ? newParams.autoHistoricalTimezone : true,
      };
    });

    if (shouldAsyncRefineNoaa) {
      const target = shouldAsyncRefineNoaa as { lat: number; lon: number; date: Date };
      resolveNoaaTimezoneForLocation(target.lat, target.lon, target.date).then((refined) => {
        setSolarParams((curr) => {
          const mode = curr.timezoneSystemMode || 'noaa_official';
          if (
            (mode === 'noaa_official' || mode === 'railway_standard' || mode === 'permanent_dst') &&
            Math.abs(curr.latitude - target.lat) < 0.0001 &&
            Math.abs(curr.longitude - target.lon) < 0.0001
          ) {
            if (mode === 'noaa_official') {
              if (curr.timeZoneId !== refined.timeZoneId || curr.civilTimezoneOffset !== refined.offsetHours) {
                return {
                  ...curr,
                  timeZoneId: refined.timeZoneId,
                  civilTimezoneOffset: refined.offsetHours,
                  autoHistoricalTimezone: true,
                };
              }
            } else {
              const year = target.date.getUTCFullYear();
              const jan = getHistoricalTimezoneOffset(refined.timeZoneId, new Date(Date.UTC(year, 0, 1, 12, 0, 0)));
              const jul = getHistoricalTimezoneOffset(refined.timeZoneId, new Date(Date.UTC(year, 6, 1, 12, 0, 0)));
              const stdOff = Math.min(jan.offsetHours, jul.offsetHours);
              const nextOffset = mode === 'permanent_dst' ? Math.min(14, stdOff + 1) : stdOff;
              if (curr.timeZoneId !== refined.timeZoneId || curr.civilTimezoneOffset !== nextOffset) {
                return {
                  ...curr,
                  timeZoneId: refined.timeZoneId,
                  civilTimezoneOffset: nextOffset,
                  autoHistoricalTimezone: false,
                };
              }
            }
          }
          return curr;
        });
      });
    }
  };

  const handleResetTime = () => {
    manualTimeOverrideRef.current = true;
    setSolarParams((prev) => ({
      ...prev,
      referenceDate: new Date('2027-01-01T00:00:00.000Z'),
      leapSecondDwellMs: 0,
      leapHourDwellMs: 0,
      solarLeapShiftMs: 0,
    }));
  };

  const handleGoLiveNow = () => {
    manualLocationOverrideRef.current = false;
    manualTimeOverrideRef.current = false;
    setIsPlaying(true);
    setWeatherMode('real');
    const liveNow = new Date();
    const { systemTzId, offsetHours } = resolveSystemLiveTimezone(liveNow);
    setSolarParams((prev) => ({
      ...prev,
      referenceDate: liveNow,
      gameTimeSpeed: 1,
      timeZoneId: systemTzId,
      civilTimezoneOffset: offsetHours,
      timezoneSystemMode: 'noaa_official',
      autoHistoricalTimezone: true,
      leapSecondDwellMs: 0,
      leapHourDwellMs: 0,
      solarLeapShiftMs: 0,
    }));
    void detectAndApplyLiveUserLocation(true);
  };

  const handleJumpToEvent = (eventType: 'sunrise' | 'noon' | 'sunset' | 'now') => {
    if (eventType === 'now') {
      manualTimeOverrideRef.current = false;
      setIsPlaying(true);
      setSolarParams((prev) => ({
        ...prev,
        referenceDate: new Date(),
        gameTimeSpeed: 1,
        leapSecondDwellMs: 0,
        leapHourDwellMs: 0,
        solarLeapShiftMs: 0,
      }));
      return;
    }

    manualTimeOverrideRef.current = true;
    setSolarParams((prev) => {
      const newDate = new Date(prev.referenceDate);

      if (eventType === 'noon') {
        const noonMins = solarResults.solarNoonUtcMinutes;
        newDate.setUTCHours(Math.floor(noonMins / 60), Math.floor(noonMins % 60), 0, 0);
      } else if (eventType === 'sunrise') {
        const noonMins = solarResults.solarNoonUtcMinutes;
        const halfDayMins = (solarResults.daylightDurationHours / 2) * 60;
        const sunriseMins = ((noonMins - halfDayMins) % 1440 + 1440) % 1440;
        newDate.setUTCHours(Math.floor(sunriseMins / 60), Math.floor(sunriseMins % 60), 0, 0);
      } else if (eventType === 'sunset') {
        const noonMins = solarResults.solarNoonUtcMinutes;
        const halfDayMins = (solarResults.daylightDurationHours / 2) * 60;
        const sunsetMins = ((noonMins + halfDayMins) % 1440 + 1440) % 1440;
        newDate.setUTCHours(Math.floor(sunsetMins / 60), Math.floor(sunsetMins % 60), 0, 0);
      }

      return { ...prev, referenceDate: newDate };
    });
  };

  const handleLoadRealCity = async (
    lat: number,
    lng: number,
    cityName?: string,
    country?: string,
    syncCoordinates = true
  ) => {
    if (syncCoordinates) {
      manualLocationOverrideRef.current = true;
      handleUpdateParams({ latitude: lat, longitude: lng });
    }
    setRealCityLoading(true);
    // Provide instant adapted city immediately so the 3D viewport never stalls while Overpass loads
    setRealCityData((prev) =>
      prev && Math.hypot(prev.latitude - lat, prev.longitude - lng) < 0.0005
        ? prev
        : generateAdaptedCityData(lat, lng, cityName, country)
    );
    try {
      const loaded = await fetchRealCityData(lat, lng, cityName, country);
      setRealCityData(loaded);
    } finally {
      setRealCityLoading(false);
    }
  };

  const handleApplyCustomTerrainManifest = (manifest: CustomTerrainAssetManifest | null) => {
    setCustomTerrainManifest(manifest);
    if (!manifest) return;
    setViewMode('landscape');
    setSceneTheme('city_real');
    if (manifest.latitude !== undefined && manifest.longitude !== undefined) {
      const distKm = realCityData
        ? haversineDistanceKm(
            realCityData.latitude,
            realCityData.longitude,
            manifest.latitude,
            manifest.longitude
          )
        : 999;
      if (distKm > 3) {
        void handleLoadRealCity(
          manifest.latitude,
          manifest.longitude,
          manifest.regionLabel || manifest.name,
          undefined,
          true
        );
      }
    }
  };

  const ensureFlightUtcZeroClock = () => {
    setSolarParams((prev) => {
      if (prev.timezoneSystemMode !== 'utc_standard' && !preFlightTimezoneModeRef.current) {
        preFlightTimezoneModeRef.current = prev.timezoneSystemMode || 'noaa_official';
      }
      if (prev.timezoneSystemMode === 'utc_standard' && prev.civilTimezoneOffset === 0 && prev.timeZoneId === 'UTC') {
        return prev;
      }
      return {
        ...prev,
        timezoneSystemMode: 'utc_standard',
        civilTimezoneOffset: 0,
        timeZoneId: 'UTC',
        autoHistoricalTimezone: false,
      };
    });
  };

  const restoreGroundTimezoneIfNeeded = (lat?: number, lng?: number) => {
    const savedMode = preFlightTimezoneModeRef.current;
    preFlightTimezoneModeRef.current = null;
    if (savedMode && savedMode !== 'utc_standard') {
      handleUpdateParams({
        timezoneSystemMode: savedMode,
        ...(lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng } : {}),
      });
    }
  };

  const handleStartGlobalPlaneFlight = (
    destLat: number,
    destLng: number,
    destName?: string,
    destCountry?: string
  ) => {
    manualLocationOverrideRef.current = true;
    const originLat = realCityTelemetry.liveLat ?? realCityData?.latitude ?? solarParams.latitude;
    const originLng = realCityTelemetry.liveLng ?? realCityData?.longitude ?? solarParams.longitude;
    const originName = realCityData?.cityName || `${originLat.toFixed(1)}°, ${originLng.toFixed(1)}°`;
    const totalDistanceKm = Math.round(haversineDistanceKm(originLat, originLng, destLat, destLng));
    const bearingDeg = computeBearingDeg(originLat, originLng, destLat, destLng);
    const durationSec = Math.max(
      PLANE_MIN_FLIGHT_DURATION_SEC,
      Math.min(PLANE_MAX_FLIGHT_DURATION_SEC, Math.round(planeFlightDurationSec))
    );

    const departureUtcMs = solarParams.referenceDate.getTime();
    const simAdvanceMult = isPlaying ? Math.max(1, solarParams.gameTimeSpeed) : 1;
    const estimatedArrivalUtcMs = departureUtcMs + durationSec * simAdvanceMult * 1000;

    const labelDest = destName || `Lat ${destLat.toFixed(2)}°, Lon ${destLng.toFixed(2)}°`;
    const labelCountry = destCountry || 'Mundo';
    const prefetchKey = `${destLat.toFixed(4)},${destLng.toFixed(4)}`;
    prefetchedCityKeyRef.current = prefetchKey;
    prefetchedCityPromiseRef.current = fetchRealCityData(destLat, destLng, labelDest, labelCountry);

    setViewMode('landscape');
    setSceneTheme('city_real');
    setRealCityVehicleMode('plane');
    setCameraPreset('person');
    ensureFlightUtcZeroClock();
    setPlaneFlightPlan({
      id: flightIdSeqRef.current++,
      active: true,
      originName,
      originLat,
      originLng,
      destName: labelDest,
      destCountry: labelCountry,
      destLat,
      destLng,
      totalDistanceKm,
      bearingDeg,
      durationSec,
      departureUtcMs,
      estimatedArrivalUtcMs,
    });
  };

  const handleCancelGlobalPlaneFlight = () => {
    setPlaneFlightPlan(null);
  };

  const handleCompleteGlobalPlaneFlight = async (plan: PlaneFlightPlan) => {
    setPlaneFlightPlan(null);
    if (realCityVehicleModeRef.current === 'plane') {
      // O horário do voo continua em UTC+0 enquanto estiver pilotando o avião
      setSolarParams((prev) => ({
        ...prev,
        latitude: plan.destLat,
        longitude: plan.destLng,
        timezoneSystemMode: 'utc_standard',
        civilTimezoneOffset: 0,
        timeZoneId: 'UTC',
        autoHistoricalTimezone: false,
      }));
    } else {
      handleUpdateParams({ latitude: plan.destLat, longitude: plan.destLng });
    }
    setRealCityLoading(true);
    setRealCityData(generateAdaptedCityData(plan.destLat, plan.destLng, plan.destName, plan.destCountry));
    const expectedKey = `${plan.destLat.toFixed(4)},${plan.destLng.toFixed(4)}`;
    try {
      const loaded =
        prefetchedCityPromiseRef.current && prefetchedCityKeyRef.current === expectedKey
          ? await prefetchedCityPromiseRef.current
          : await fetchRealCityData(plan.destLat, plan.destLng, plan.destName, plan.destCountry);
      setRealCityData(loaded);
    } finally {
      setRealCityLoading(false);
    }
  };

  useEffect(() => {
    if (sceneTheme === 'city_real' && !realCityData) {
      handleLoadRealCity(solarParams.latitude, solarParams.longitude, undefined, undefined, false);
    }
  }, [sceneTheme]);

  useEffect(() => {
    setOsmAutoGeoInfo(null);
    if (sceneTheme !== 'geo_local' || geoFeatureMode !== 'auto') return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetchAutomaticGeoFeatureFromWeb(
        solarParams.latitude,
        solarParams.longitude,
        controller.signal
      ).then((info) => {
        if (info && !controller.signal.aborted) {
          setOsmAutoGeoInfo(info);
        }
      });
    }, 450);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [sceneTheme, geoFeatureMode, solarParams.latitude, solarParams.longitude]);

  const resolvedGeoInfo: ResolvedGeoLocationInfo =
    geoFeatureMode !== 'auto'
      ? {
          featureId: geoFeatureMode,
          mode: geoFeatureMode,
          source: 'manual',
          reason: 'Local geográfico escolhido manualmente',
        }
      : osmAutoGeoInfo ||
        resolveAutomaticGeoFeature(
          solarParams.latitude,
          solarParams.longitude,
          effectiveWeather,
          realCityData?.cityName
        );

  const stonehengeReport = useMemo(
    () =>
      sceneTheme === 'stonehenge'
        ? evaluateStonehengeSimulation({
            solarParams,
            solarResults,
            config: stonehengeConfig,
            countryHint: realCityData?.country,
          })
        : null,
    [sceneTheme, solarParams, solarResults, stonehengeConfig, realCityData?.country]
  );

  return (
    <div
      ref={appRootRef}
      className="relative w-screen h-screen overflow-hidden bg-black font-sans select-none flex flex-col"
    >
      {/* Client-Side Quota Defense Banner (Case A - Demo Key) */}
      {quotaExceeded && !isRecordingVideo && !isCapturingPhotoSequence && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm pointer-events-auto shrink-0">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div
        className={
          isRecordingVideo || isCapturingPhotoSequence
            ? 'fixed inset-0 z-40 bg-black flex items-center justify-center overflow-hidden'
            : 'relative flex-1 w-full h-full overflow-hidden'
        }
      >
        <div
          className={
            isRecordingVideo || isCapturingPhotoSequence
              ? 'relative aspect-video w-full max-h-full max-w-[177.78vh] overflow-hidden bg-black shadow-2xl'
              : 'relative w-full h-full overflow-hidden'
          }
        >
        {/* 1. 3D WebGL Canvas Container */}
        <div className="absolute inset-0 z-0">
          <SolarWorld3D
            ref={world3DRef}
            isVideoRecording={isRecordingVideo}
            isPhotoCaptureActive={isCapturingPhotoSequence}
            customCameraPose={customCaptureCameraPose}
            comparisonSlots={isRecordingVideo ? comparisonSlots : photoComparisonSlots}
            solarParams={solarParams}
            solarResults={solarResults}
            viewMode={viewMode}
            sceneTheme={sceneTheme}
            geoFeatureId={resolvedGeoInfo.featureId}
            solarClockVersion={solarClockVersion}
            equatorialMeridianMode={equatorialMeridianMode}
            digitalSolarMeridianMode={digitalSolarMeridianMode}
            digitalSolarTargetMeridianDeg={digitalSolarTargetMeridianDeg}
            digitalSolarSizeMeters={digitalSolarSizeMeters}
            solarWallAzimuthDeg={solarWallAzimuthDeg}
            solarFloorAzimuthDeg={solarFloorAzimuthDeg}
            visualStyle={visualStyle}
            cameraQualityEra={cameraQualityEra}
            cameraPreset={cameraPreset}
            showShadowRing={true}
            showVectors={showVectors}
            personMoveRef={personMoveRef}
            onTrafficSignalChange={(sig) => setTrafficSignal(sig)}
            onSelectCoordinates={(lat, lon) =>
              handleUpdateParams({ latitude: lat, longitude: lon }, { preserveTimezone: true })
            }
            realCityData={realCityData}
            realCityVehicleMode={realCityVehicleMode}
            realCityTrafficProfile={realCityTrafficProfile}
            realCityTrafficOverride={realCityTrafficOverride}
            planeMaxAltitudeM={planeMaxAltitudeM}
            planeTravelSpeedMode={planeTravelSpeedMode}
            planeFlightPlan={planeFlightPlan}
            onPlaneGeoMove={(lat, lng) => {
              setSolarParams((prev) =>
                Math.abs(prev.latitude - lat) < 0.005 && Math.abs(prev.longitude - lng) < 0.005
                  ? prev
                  : { ...prev, latitude: lat, longitude: lng }
              );
            }}
            onPlaneFlightComplete={handleCompleteGlobalPlaneFlight}
            onRealCityTelemetry={setRealCityTelemetry}
            onDroneTelemetry={setDroneTelemetry}
            realCityActionRef={realCityActionRef}
            weatherMode={weatherMode}
            liveWeather={effectiveWeather}
            activeWeatherCondition={activeWeatherCondition}
            moonState={moonState}
            fireworksAudioEnabled={fireworksAudioEnabled}
            fireworksVolume={fireworksVolume}
            ambientAudioEnabled={ambientAudioEnabled}
            ambientVolume={ambientVolume}
            fireworksFrequency={fireworksFrequency}
            autoNewYearShowEnabled={autoNewYearShowEnabled}
            fireworkManualCommand={fireworkManualCommand}
            eqCrowdEnabled={eqCrowdEnabled}
            multipleGestationBoost={multipleGestationBoost}
            coastalCrowdWear={coastalCrowdWear}
            customTerrainManifest={customTerrainManifest}
            onTerrainLoadStateChange={setTerrainLoadState}
            bigBenInteriorView={bigBenInteriorView}
            bigBenWalkMode={bigBenWalkMode}
            bigBenInteractionMode={bigBenInteractionMode}
            bigBenNewYearConfigMode={bigBenNewYearConfigMode}
            bigBenDioramaMode={bigBenDioramaMode}
            bigBenDioramaFactor={bigBenDioramaFactor}
            bigBenTvViewSeq={bigBenTvViewSeq}
            bigBenQuadTvViewSeq={bigBenQuadTvViewSeq}
            bigBenPostTransitionErrorMin={bigBenPostTransitionErrorMin}
            onUpdateBigBenPostTransitionError={setBigBenPostTransitionErrorMin}
            onBigBenAdjustTimeMs={handleBigBenAdjustTimeMs}
            onBigBenNotify={showBigBenFeedback}
            bigBenCameraResetSeq={bigBenCameraResetSeq}
            onBigBenTelemetry={setBigBenTelemetry}
            bigBenBellTimbre={bigBenBellTimbre}
            bigBenBellVolume={bigBenBellVolume}
            bigBenQuarterIntensity={bigBenQuarterIntensity}
            bigBenGreatBellIntensity={bigBenGreatBellIntensity}
            bigBenQuarterPropagationDistance={bigBenQuarterPropagationDistance}
            bigBenGreatBellPropagationDistance={bigBenGreatBellPropagationDistance}
            bigBenReverbAmount={bigBenReverbAmount}
            bigBenReverbDecaySec={bigBenReverbDecaySec}
            bigBenEchoAmount={bigBenEchoAmount}
            bigBenEchoDelayMs={bigBenEchoDelayMs}
            bigBenEchoFeedback={bigBenEchoFeedback}
            bigBenGreatBellReverbBoost={bigBenGreatBellReverbBoost}
            bigBenAudioPreviewBellId={bigBenAudioPreviewBellId}
            onBigBenCameraDistanceChange={setBigBenCameraDistanceMeters}
            realCityTvViewSeq={realCityTvViewSeq}
            realCityTvContentMode={realCityTvContentMode}
            realCityTvCameraIndex={realCityTvCameraIndex}
            realCityTvCameraSurround={realCityTvCameraSurround}
            realCityTvCustomReport={realCityTvCustomReport}
            onRealCityTvCamerasChange={setRealCityTvCameras}
            bigBenAudioPreviewSeq={bigBenAudioPreviewSeq}
            stonehengeReport={stonehengeReport}
            enteredBuildingTarget={enteredBuildingTarget}
            onChangeEnteredBuilding={(target) => {
              setEnteredBuildingTarget(target);
              if (target !== null) {
                setBigBenInteriorView('none');
              } else {
                setBuildingInteriorTelemetry(null);
              }
            }}
            onBuildingInteriorTelemetry={setBuildingInteriorTelemetry}
            onNearbyEnterableChange={setNearbyEnterable}
            buildingActionRef={buildingActionRef}
            realCityBuildingClickAction={realCityBuildingClickAction}
          />
        </div>

        {/* 2. Interactive DOM UI Overlay (pointer-events-none so viewport mouse/touch drags hit WebGL canvas) */}
        <div className="absolute inset-0 z-10 pointer-events-none">
          {!isRecordingVideo && !isCapturingPhotoSequence ? (
            <SolarDashboard
            solarParams={solarParams}
            solarResults={solarResults}
            onUpdateParams={handleUpdateParams}
            isPlaying={isPlaying}
            onTogglePlay={() => {
              if (isPlaying) {
                manualTimeOverrideRef.current = true;
              }
              setIsPlaying(!isPlaying);
            }}
            viewMode={viewMode}
            onChangeViewMode={(mode) => {
              setViewMode(mode);
              if (mode === 'globe') {
                setBigBenInteriorView('none');
                setEnteredBuildingTarget(null);
                setBuildingInteriorTelemetry(null);
                setNearbyEnterable(null);
              }
              if (mode === 'globe' && (cameraPreset === 'person' || cameraPreset === 'drone')) {
                setCameraPreset('free360');
              }
            }}
            sceneTheme={sceneTheme}
            onChangeSceneTheme={(theme) => {
              setSceneTheme(theme);
              setEnteredBuildingTarget(null);
              setBuildingInteriorTelemetry(null);
              setNearbyEnterable(null);
              if (theme !== 'city_real') {
                setBigBenInteriorView('none');
              }
              if (theme !== 'city_real' && preFlightTimezoneModeRef.current) {
                restoreGroundTimezoneIfNeeded(solarParamsRef.current.latitude, solarParamsRef.current.longitude);
              } else if (theme === 'city_real' && realCityVehicleModeRef.current === 'plane') {
                ensureFlightUtcZeroClock();
              }
            }}
            solarClockVersion={solarClockVersion}
            onChangeSolarClockVersion={(version) => {
              setSolarClockVersion(version);
            }}
            equatorialMeridianMode={equatorialMeridianMode}
            onChangeEquatorialMeridianMode={setEquatorialMeridianMode}
            eqCrowdEnabled={eqCrowdEnabled}
            onToggleEqCrowdEnabled={() => setEqCrowdEnabled((prev) => !prev)}
            digitalSolarMeridianMode={digitalSolarMeridianMode}
            onChangeDigitalSolarMeridianMode={setDigitalSolarMeridianMode}
            digitalSolarTargetMeridianDeg={digitalSolarTargetMeridianDeg}
            onChangeDigitalSolarTargetMeridianDeg={setDigitalSolarTargetMeridianDeg}
            digitalSolarSizeMeters={digitalSolarSizeMeters}
            onChangeDigitalSolarSizeMeters={setDigitalSolarSizeMeters}
            solarWallAzimuthDeg={solarWallAzimuthDeg}
            onChangeSolarWallAzimuthDeg={setSolarWallAzimuthDeg}
            solarFloorAzimuthDeg={solarFloorAzimuthDeg}
            onChangeSolarFloorAzimuthDeg={setSolarFloorAzimuthDeg}
            visualStyle={visualStyle}
            onChangeVisualStyle={setVisualStyle}
            cameraPreset={cameraPreset}
            onChangeCameraPreset={(preset) => {
              setCameraPreset(preset);
              if (preset !== 'person' && preset !== 'drone') {
                personMoveRef.current = {
                  forward: false,
                  backward: false,
                  left: false,
                  right: false,
                  sprint: false,
                  ascend: false,
                  descend: false,
                };
              }
            }}
            showVectors={showVectors}
            onToggleVectors={() => setShowVectors(!showVectors)}
            onResetTime={handleResetTime}
            onGoLiveNow={handleGoLiveNow}
            onJumpToEvent={handleJumpToEvent}
            personMoveRef={personMoveRef}
            trafficSignal={trafficSignal}
            mapsApiKey={mapsApiKey}
            realCityData={realCityData}
            realCityLoading={realCityLoading}
            realCityVehicleMode={realCityVehicleMode}
            onChangeRealCityVehicleMode={(mode) => {
              setRealCityVehicleMode(mode);
              setViewMode('landscape');
              setSceneTheme('city_real');
              setCameraPreset('person');
              if (mode === 'plane') {
                ensureFlightUtcZeroClock();
              } else {
                const curLat = realCityTelemetry.liveLat ?? solarParamsRef.current.latitude;
                const curLng = realCityTelemetry.liveLng ?? solarParamsRef.current.longitude;
                restoreGroundTimezoneIfNeeded(curLat, curLng);
              }
            }}
            planeMaxAltitudeM={planeMaxAltitudeM}
            onChangePlaneMaxAltitudeM={(altM) => {
              const clamped = Math.max(
                PLANE_MIN_CEILING_M,
                Math.min(PLANE_MAX_CEILING_M, Math.round(altM))
              );
              setPlaneMaxAltitudeM(clamped);
            }}
            planeTravelSpeedMode={planeTravelSpeedMode}
            onChangePlaneTravelSpeedMode={setPlaneTravelSpeedMode}
            planeFlightDurationSec={planeFlightDurationSec}
            onChangePlaneFlightDurationSec={(sec) => {
              const clamped = Math.max(
                PLANE_MIN_FLIGHT_DURATION_SEC,
                Math.min(PLANE_MAX_FLIGHT_DURATION_SEC, Math.round(sec))
              );
              setPlaneFlightDurationSec(clamped);
              setPlaneFlightPlan((prev) =>
                prev && prev.active
                  ? {
                      ...prev,
                      durationSec: clamped,
                      estimatedArrivalUtcMs:
                        prev.departureUtcMs +
                        clamped * (isPlaying ? Math.max(1, solarParamsRef.current.gameTimeSpeed) : 1) * 1000,
                    }
                  : prev
              );
            }}
            planeFlightPlan={planeFlightPlan}
            onStartGlobalPlaneFlight={handleStartGlobalPlaneFlight}
            onCancelGlobalPlaneFlight={handleCancelGlobalPlaneFlight}
            realCityTelemetry={realCityTelemetry}
            droneTelemetry={droneTelemetry}
            onLoadRealCity={handleLoadRealCity}
            realCityActionRef={realCityActionRef}
            cameraQualityEra={cameraQualityEra}
            onChangeCameraQualityEra={setCameraQualityEra}
            stonehengeConfig={stonehengeConfig}
            onChangeStonehengeConfig={(next) =>
              setStonehengeConfig((prev) => ({ ...prev, ...next }))
            }
            stonehengeReport={stonehengeReport}
            onTogglePhotoMode={() => setIsPhotoMode(true)}
            photosGallery={photosGallery}
            isGalleryOpen={isGalleryOpen}
            onOpenGallery={() => setIsGalleryOpen(true)}
            onCloseGallery={() => setIsGalleryOpen(false)}
            onCapturePhoto={handleCapturePhoto}
            onDeletePhoto={(id) => setPhotosGallery((prev) => prev.filter((p) => p.id !== id))}
            weatherMode={weatherMode}
            onChangeWeatherMode={setWeatherMode}
            climateTrendOffsetC={climateTrendOffsetC}
            onChangeClimateTrendOffsetC={setClimateTrendOffsetC}
            liveWeather={effectiveWeather}
            activeWeatherCondition={activeWeatherCondition}
            moonState={moonState}
            geoFeatureMode={geoFeatureMode}
            resolvedGeoInfo={resolvedGeoInfo}
            onChangeGeoFeatureMode={(mode) => {
              setGeoFeatureMode(mode);
              setEnteredBuildingTarget(null);
              setBuildingInteriorTelemetry(null);
              setNearbyEnterable(null);
            }}
            fireworksAudioEnabled={fireworksAudioEnabled}
            onToggleFireworksAudio={() => setFireworksAudioEnabled((prev) => !prev)}
            fireworksVolume={fireworksVolume}
            onChangeFireworksVolume={setFireworksVolume}
            ambientAudioEnabled={ambientAudioEnabled}
            onToggleAmbientAudio={() => setAmbientAudioEnabled((prev) => !prev)}
            ambientVolume={ambientVolume}
            onChangeAmbientVolume={setAmbientVolume}
            fireworksFrequency={fireworksFrequency}
            onChangeFireworksFrequency={setFireworksFrequency}
            autoNewYearShowEnabled={autoNewYearShowEnabled}
            onToggleAutoNewYearShow={() => setAutoNewYearShowEnabled((prev) => !prev)}
            onLaunchManualFirework={(typeId: FireworkTypeId, caliber: FireworkCaliber) => {
              setFireworkManualCommand({
                seq: fireworkSeqRef.current++,
                typeId,
                caliber,
              });
            }}
            fireworksCountdownDurationSec={fireworksCountdownDurationSec}
            onChangeFireworksCountdownDurationSec={(sec) => {
              const clamped = Math.max(1, Math.min(3600, Math.round(sec)));
              setFireworksCountdownDurationSec(clamped);
              if (fireworksCountdownStatus !== 'running') {
                setFireworksCountdownStatus('idle');
                setFireworksCountdownRemainingMs(clamped * 1000);
              }
            }}
            fireworksCountdownTargetMode={fireworksCountdownTargetMode}
            onChangeFireworksCountdownTargetMode={setFireworksCountdownTargetMode}
            fireworksCountdownStatus={fireworksCountdownStatus}
            fireworksCountdownRemainingMs={fireworksCountdownRemainingMs}
            onStartFireworksCountdown={handleStartFireworksCountdown}
            onPauseFireworksCountdown={handlePauseFireworksCountdown}
            onResetFireworksCountdown={handleResetFireworksCountdown}
            customTerrainManifest={customTerrainManifest}
            onApplyCustomTerrainManifest={handleApplyCustomTerrainManifest}
            terrainLoadState={terrainLoadState}
            realCityTrafficProfile={realCityTrafficProfile}
            onChangeRealCityTrafficProfile={setRealCityTrafficProfile}
            realCityTrafficOverride={realCityTrafficOverride}
            onChangeRealCityTrafficOverride={setRealCityTrafficOverride}
            multipleGestationBoost={multipleGestationBoost}
            onChangeMultipleGestationBoost={setMultipleGestationBoost}
            coastalCrowdWear={coastalCrowdWear}
            onChangeCoastalCrowdWear={setCoastalCrowdWear}
            bigBenInteriorView={bigBenInteriorView}
            onChangeBigBenInteriorView={handleChangeBigBenInteriorView}
            bigBenWalkMode={bigBenWalkMode}
            onChangeBigBenWalkMode={(walk) => {
              setBigBenWalkMode(walk);
              setBigBenCameraResetSeq((s) => s + 1);
            }}
            bigBenInteractionMode={bigBenInteractionMode}
            onChangeBigBenInteractionMode={setBigBenInteractionMode}
            bigBenNewYearConfigMode={bigBenNewYearConfigMode}
            onChangeBigBenNewYearConfigMode={setBigBenNewYearConfigMode}
            bigBenDioramaMode={bigBenDioramaMode}
            onChangeBigBenDioramaMode={setBigBenDioramaMode}
            bigBenDioramaFactor={bigBenDioramaFactor}
            onChangeBigBenDioramaFactor={setBigBenDioramaFactor}
            onCorrectBigBenError={handleCorrectBigBenError}
            onJumpLondonEyeNewYear={handleJumpLondonEyeNewYear}
            onFocusBigBenTv={() => {
              if (bigBenInteriorView !== 'clock_room') {
                handleChangeBigBenInteriorView('clock_room');
              }
              setBigBenTvViewSeq((s) => s + 1);
            }}
            onFocusBigBenQuadTv={() => {
              if (bigBenInteriorView !== 'clock_room') {
                handleChangeBigBenInteriorView('clock_room');
              }
              setBigBenQuadTvViewSeq((s) => s + 1);
            }}
            bigBenTouchFeedback={bigBenTouchFeedback}
            onResetBigBenInteriorCamera={() => setBigBenCameraResetSeq((s) => s + 1)}
            bigBenTelemetry={bigBenTelemetry}
            bigBenBellTimbre={bigBenBellTimbre}
            bigBenBellVolume={bigBenBellVolume}
            onChangeBigBenBellVolume={setBigBenBellVolume}
            bigBenQuarterIntensity={bigBenQuarterIntensity}
            onChangeBigBenQuarterIntensity={setBigBenQuarterIntensity}
            bigBenGreatBellIntensity={bigBenGreatBellIntensity}
            onChangeBigBenGreatBellIntensity={setBigBenGreatBellIntensity}
            bigBenQuarterPropagationDistance={bigBenQuarterPropagationDistance}
            onChangeBigBenQuarterPropagationDistance={setBigBenQuarterPropagationDistance}
            bigBenGreatBellPropagationDistance={bigBenGreatBellPropagationDistance}
            onChangeBigBenGreatBellPropagationDistance={setBigBenGreatBellPropagationDistance}
            bigBenAudioPanelOpen={bigBenAudioPanelOpen}
            onToggleBigBenAudioPanel={setBigBenAudioPanelOpen}
            bigBenCameraDistanceMeters={bigBenCameraDistanceMeters}
            onPreviewBigBenBell={handlePreviewBigBenBell}
            bigBenReverbAmount={bigBenReverbAmount}
            onChangeBigBenReverbAmount={setBigBenReverbAmount}
            bigBenReverbDecaySec={bigBenReverbDecaySec}
            onChangeBigBenReverbDecaySec={setBigBenReverbDecaySec}
            bigBenEchoAmount={bigBenEchoAmount}
            onChangeBigBenEchoAmount={setBigBenEchoAmount}
            bigBenEchoDelayMs={bigBenEchoDelayMs}
            onChangeBigBenEchoDelayMs={setBigBenEchoDelayMs}
            bigBenEchoFeedback={bigBenEchoFeedback}
            onChangeBigBenEchoFeedback={setBigBenEchoFeedback}
            bigBenGreatBellReverbBoost={bigBenGreatBellReverbBoost}
            onChangeBigBenGreatBellReverbBoost={setBigBenGreatBellReverbBoost}
            alternativeLeapCalendar={alternativeLeapCalendar}
            onChangeAlternativeLeapCalendar={setAlternativeLeapCalendar}
            onEnsurePlaying={() => setIsPlaying(true)}
            onChangeBigBenBellTimbre={(timbre) => {
              setBigBenBellTimbre(timbre);
              handlePreviewBigBenTimbre(timbre);
            }}
            onPreviewBigBenTimbre={handlePreviewBigBenTimbre}
            forceMaxBells={forceMaxBells}
            onChangeForceMaxBells={setForceMaxBells}
            isVideoModalOpen={isVideoModalOpen}
            onOpenVideoModal={() => setIsVideoModalOpen(true)}
            onCloseVideoModal={() => setIsVideoModalOpen(false)}
            onStartVideoRecording={handleStartVideoRecording}
            onClearGallery={() => setPhotosGallery([])}
            isPhotoModalOpen={isPhotoModalOpen}
            onOpenPhotoModal={() => setIsPhotoModalOpen(true)}
            onClosePhotoModal={() => setIsPhotoModalOpen(false)}
            onStartPhotoSequence={(cfg) => {
              void handleStartPhotoSequence(cfg);
            }}
            onGetCurrentCameraPose={() => world3DRef.current?.getCameraPose() ?? null}
            enteredBuildingTarget={enteredBuildingTarget}
            onChangeEnteredBuilding={(target) => {
              setEnteredBuildingTarget(target);
              if (target !== null) {
                setBigBenInteriorView('none');
              } else {
                setBuildingInteriorTelemetry(null);
              }
            }}
            buildingInteriorTelemetry={buildingInteriorTelemetry}
            nearbyEnterable={nearbyEnterable}
            buildingActionRef={buildingActionRef}
            realCityBuildingClickAction={realCityBuildingClickAction}
            onChangeRealCityBuildingClickAction={setRealCityBuildingClickAction}
            realCityTvViewSeq={realCityTvViewSeq}
            realCityTvContentMode={realCityTvContentMode}
            realCityTvCameraIndex={realCityTvCameraIndex}
            realCityTvCameras={realCityTvCameras}
            realCityTvCameraSurround={realCityTvCameraSurround}
            onToggleRealCityTvCameraSurround={() => setRealCityTvCameraSurround((prev) => !prev)}
            realCityTvCustomReport={realCityTvCustomReport}
            onChangeRealCityTvCustomReport={(next) =>
              setRealCityTvCustomReport((prev) => ({ ...prev, ...next }))
            }
            onCaptureTvReportPhoto={() => world3DRef.current?.capturePhoto() ?? null}
            onFocusRealCityTv={() => {
              setViewMode('landscape');
              setSceneTheme('city_real');
              setRealCityTvCameraIndex(-1);
              setRealCityTvViewSeq((s) => s + 1);
            }}
            onChangeRealCityTvContentMode={(mode) => {
              setViewMode('landscape');
              setSceneTheme('city_real');
              setRealCityTvContentMode(mode);
              setRealCityTvCameraIndex(-1);
              setRealCityTvViewSeq((s) => s + 1);
            }}
            onSelectRealCityTvCamera={(camIdx) => {
              setViewMode('landscape');
              setSceneTheme('city_real');
              if (camIdx >= 0) {
                setCameraPreset('free360');
              }
              setRealCityTvCameraIndex(camIdx);
              setRealCityTvViewSeq((s) => s + 1);
            }}
          />
          ) : isCapturingPhotoSequence ? (
            <div className="absolute inset-0 pointer-events-none">
              {photoCountdownSec !== null && photoCountdownSec > 0 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md pointer-events-auto">
                  <div className="max-w-md w-full bg-slate-900/95 border-2 border-sky-500/70 rounded-3xl p-8 shadow-2xl text-center space-y-5">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-xs font-mono font-bold tracking-wider uppercase">
                      <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping"></span>
                      <span>Tela Cheia Foto 16:9 (1080p)</span>
                    </div>

                    <div className="relative flex items-center justify-center my-2">
                      <div className="w-28 h-28 rounded-full border-4 border-sky-500/30 border-t-sky-400 flex items-center justify-center animate-spin"></div>
                      <div className="absolute text-5xl font-black font-mono text-sky-300 drop-shadow-lg">
                        {photoCountdownSec}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white tracking-tight">
                        Preparando Captura da Sequência
                      </h3>
                      <p className="text-xs text-slate-300 mt-1 font-sans leading-relaxed">
                        Aguardando estabilização de resolução 1920×1080, texturas e câmeras 3D antes de fotografar.
                      </p>
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={() => {
                          void handleCancelPhotoSequence();
                        }}
                        className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold rounded-xl transition-colors cursor-pointer border border-slate-700"
                      >
                        Cancelar Captura
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col justify-between p-6 pointer-events-none">
                  <div className="flex justify-between items-start gap-4">
                    <div className="bg-slate-900/92 border border-sky-500/60 rounded-2xl p-4 shadow-2xl text-slate-100 font-mono text-xs space-y-1.5">
                      <div className="text-sky-400 font-bold flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-ping"></span>
                        <span>
                          CAPTURANDO FOTO {photoCaptureProgress?.current ?? 1} /{' '}
                          {photoCaptureProgress?.total ?? 1} (1920×1080)
                        </span>
                      </div>
                      {photoCaptureProgress && (
                        <>
                          <div>🏷️ {photoCaptureProgress.title}</div>
                          <div>
                            🕒 UTC+0:{' '}
                            <strong className="text-amber-300">{photoCaptureProgress.utcLabel}</strong>
                          </div>
                          <div>
                            🎥 Câmera:{' '}
                            <strong className="text-emerald-300">
                              {photoCaptureProgress.cameraLabel}
                            </strong>
                          </div>
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        void handleCancelPhotoSequence();
                      }}
                      className="px-5 py-3 bg-rose-600 hover:bg-rose-500 text-white font-sans font-bold text-xs rounded-2xl shadow-2xl border border-rose-400 cursor-pointer pointer-events-auto"
                    >
                      ⏹ Cancelar Sequência
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="absolute inset-0 pointer-events-none">
              {videoCountdownSec !== null && videoCountdownSec > 0 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md pointer-events-auto">
                  <div className="max-w-md w-full bg-slate-900/95 border-2 border-amber-500/70 rounded-3xl p-8 shadow-2xl text-center space-y-5">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold tracking-wider uppercase">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                      <span>Tela Cheia Ativada (16:9 1080p)</span>
                    </div>

                    <div className="relative flex items-center justify-center my-2">
                      <div className="w-28 h-28 rounded-full border-4 border-amber-500/30 border-t-amber-400 flex items-center justify-center animate-spin"></div>
                      <div className="absolute text-5xl font-black font-mono text-amber-300 drop-shadow-lg">
                        {videoCountdownSec}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white tracking-tight">
                        Aguardando Início da Gravação
                      </h3>
                      <p className="text-xs text-slate-300 mt-1 font-sans leading-relaxed">
                        Espera obrigatória de 5 segundos em tela cheia para estabilização de resolução 16:9, texturas e renderização WebGL sem erros.
                      </p>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-amber-500 to-rose-500 h-full transition-all duration-1000 ease-linear"
                        style={{ width: `${((6 - videoCountdownSec) / 5) * 100}%` }}
                      />
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={() => {
                          void handleStopVideoRecording();
                        }}
                        className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold rounded-xl transition-colors cursor-pointer border border-slate-700"
                      >
                        Cancelar Espera & Sair
                      </button>
                    </div>
                  </div>
                </div>
              ) : videoRecordingConfig?.mode === 'comparison4' && comparisonSlots && comparisonSlots.length === 4 ? (
                <div className="absolute inset-0 pointer-events-none select-none">
                  {/* 4 Quadros de 48% com Estação no Canto Superior Esquerdo e Hora Civil Local em Baixo */}
                  {[
                    { idx: 0, posClass: 'top-[0.8%] left-[0.8%] w-[48%] h-[48%]' },
                    { idx: 1, posClass: 'top-[0.8%] right-[0.8%] w-[48%] h-[48%]' },
                    { idx: 2, posClass: 'bottom-[0.8%] left-[0.8%] w-[48%] h-[48%]' },
                    { idx: 3, posClass: 'bottom-[0.8%] right-[0.8%] w-[48%] h-[48%]' },
                  ].map(({ idx, posClass }) => {
                    const slot = comparisonSlots[idx];
                    const lcd = slot.solarResults.localCivilTimeDate;
                    const dateStr = `${String(lcd.getUTCDate()).padStart(2, '0')}/${String(
                      lcd.getUTCMonth() + 1
                    ).padStart(2, '0')}/${lcd.getUTCFullYear()}`;
                    return (
                      <div
                        key={slot.slotIndex}
                        className={`absolute ${posClass} border border-slate-400/35 flex flex-col justify-between p-2.5`}
                      >
                        {/* Canto Superior Esquerdo: Estação do Ano em Vigor */}
                        <div className="inline-flex items-center gap-2 self-start bg-slate-900/90 border border-amber-500/60 rounded-lg px-2.5 py-1 text-[11px] font-mono shadow-lg">
                          <span className="font-bold text-amber-300 uppercase">
                            ESTAÇÃO: {slot.seasonName}
                          </span>
                          <span className="text-slate-300 text-[10px] font-sans">{slot.title}</span>
                        </div>

                        {/* Em Baixo: Hora Civil Local */}
                        <div className="bg-slate-900/90 border border-amber-500/45 rounded-lg px-3 py-1.5 flex items-center justify-between text-[11px] font-mono shadow-lg">
                          <div>
                            <span className="text-slate-400">Hora Civil Local: </span>
                            <strong className="text-sky-300">{slot.localCivilFormatted}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400">Data: </span>
                            <strong className="text-emerald-300">{dateStr}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400">Sol: </span>
                            <strong className="text-amber-300">{slot.solarAltitudeDeg.toFixed(1)}°</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Relógio Central no Meio (10% da Escala) com Hora em XX:XX:XX */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[10%] h-[10%] min-w-[130px] min-h-[68px] bg-slate-950/95 border-2 border-amber-400 rounded-2xl shadow-2xl flex flex-col items-center justify-center z-20">
                    <span className="text-[10px] font-mono font-bold text-amber-400 tracking-wider uppercase leading-none">
                      HORA UTC+0
                    </span>
                    <span className="text-xl lg:text-2xl font-black font-mono text-white tracking-tight mt-0.5 leading-none">
                      {solarResults.utcTimeFormatted ||
                        `${String(solarParams.referenceDate.getUTCHours()).padStart(2, '0')}:${String(
                          solarParams.referenceDate.getUTCMinutes()
                        ).padStart(2, '0')}:${String(solarParams.referenceDate.getUTCSeconds()).padStart(2, '0')}`}
                    </span>
                  </div>

                  {/* Botão Parar Gravação no Topo Direito */}
                  <div className="absolute top-3 right-3 z-30 pointer-events-auto">
                    <button
                      onClick={() => {
                        void handleStopVideoRecording();
                      }}
                      className="px-4 py-2 bg-rose-600/95 hover:bg-rose-500 text-white font-sans font-bold text-xs rounded-xl shadow-2xl border border-rose-400 flex items-center gap-1.5 cursor-pointer animate-pulse"
                    >
                      <span>⏹ Parar & Baixar MP4</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col justify-between p-6 pointer-events-none">
                  {/* Clean HUD Telemetry Overlay (Civil Time, Date, Solar Altitude) */}
                  <div className="flex justify-between items-start pointer-events-auto">
                    <div className="bg-slate-900/90 border border-amber-500/50 rounded-2xl p-4 shadow-2xl text-slate-100 font-mono text-xs space-y-1">
                      <div className="text-amber-400 font-bold flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span>
                        <span>GRAVANDO VÍDEO 16:9 · 1080p 60 FPS · MP4</span>
                      </div>
                      <div>🌸 Estação: <strong className="text-amber-300">{solarResults.seasonInfo.seasonName}</strong></div>
                      <div>🕒 Hora Civil: <strong className="text-sky-300">{solarResults.localCivilTimeFormatted}</strong></div>
                      <div>
                        📅 Data:{' '}
                        <strong className="text-emerald-300">
                          {`${String(solarResults.localCivilTimeDate.getUTCDate()).padStart(2, '0')}/${String(
                            solarResults.localCivilTimeDate.getUTCMonth() + 1
                          ).padStart(2, '0')}/${solarResults.localCivilTimeDate.getUTCFullYear()}`}
                        </strong>
                      </div>
                      <div>☀️ Altitude Solar: <strong className="text-amber-300">{solarResults.solarAltitudeDeg.toFixed(2)}°</strong></div>
                    </div>

                    <button
                      onClick={() => {
                        void handleStopVideoRecording();
                      }}
                      className="px-5 py-3 bg-rose-600 hover:bg-rose-500 text-white font-sans font-bold text-sm rounded-2xl shadow-2xl border border-rose-400 flex items-center gap-2 cursor-pointer animate-pulse pointer-events-auto"
                    >
                      <span>⏹ Parar Gravação & Baixar MP4</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      </div>

      {isPhotoMode && (
        <div className="absolute inset-0 z-50 pointer-events-none flex flex-col justify-between p-6">
          {/* Top Bar with Close Photo Button */}
          <div className="flex justify-end pointer-events-auto">
            <button
              onClick={() => setIsPhotoMode(false)}
              className="px-4 py-2 bg-slate-900/90 hover:bg-slate-800 text-white font-bold font-mono rounded-xl border border-slate-700 shadow-xl flex items-center gap-2 cursor-pointer transition-colors"
            >
              ✕ Fechar Foto / Sair do Modo Câmera
            </button>
          </div>

          {/* Bottom-Left Overlay with Local Civil Date and Local Solar Time */}
          <div className="pointer-events-none flex flex-col items-start bg-slate-950/85 backdrop-blur-md p-4 rounded-2xl border border-amber-500/40 shadow-2xl max-w-sm text-white font-mono space-y-1">
            <div className="text-[11px] uppercase tracking-widest text-amber-400 font-bold">
              Hora Solar Oficial E NOAA
            </div>
            <div className="text-xl font-extrabold text-amber-300">
              {solarResults.lstLocalFormatted}
            </div>
            <div className="text-xs text-slate-300">
              Data Civil: {solarParams.referenceDate.toLocaleDateString('pt-BR', { timeZone: solarParams.timeZoneId || 'UTC' })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
