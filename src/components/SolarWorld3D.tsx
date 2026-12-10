import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  SolarCalculationResult,
  SolarInputParameters,
  LandscapeSceneType,
  SolarClockVersion,
  DigitalSolarMeridianMode,
  EquatorialMeridianMode,
  WorldVisualStyle,
  CameraQualityEra,
  RealCityData,
  RealCityVehicleMode,
  RealCityTelemetry,
  RealCityBuilding,
  RealCityTrafficOverride,
  RealCityTrafficScheduleProfile,
  DroneCameraTelemetry,
  PLANE_MIN_CEILING_M,
  PLANE_MAX_CEILING_M,
  PLANE_DEFAULT_CEILING_M,
  PLANE_MIN_FLIGHT_DURATION_SEC,
  PLANE_MAX_FLIGHT_DURATION_SEC,
  PlaneTravelSpeedMode,
  PlaneFlightPlan,
  WeatherConditionId,
  LiveWeatherTelemetry,
  MoonStateTelemetry,
  GeoFeatureId,
  CustomTerrainAssetManifest,
  TerrainAssetLoadState,
  BigBenInteriorView,
  BigBenInteriorTelemetry,
  BigBenInteractionMode,
  BigBenNewYearConfigMode,
  BigBenBellTimbre,
  ComparisonSlotState,
  CameraPreset,
  CustomCameraPose,
  StonehengeSimulationReport,
  EnterableBuildingTarget,
  ActiveBuildingInteriorTelemetry,
  NearbyEnterablePrompt,
  RealCityBuildingClickAction,
  RealCityTvCameraPreset,
  RealCityTvContentMode,
  CustomTvReportData,
} from '../types/solar';
export type { CameraPreset };
import { buildCityScene, CitySceneHandle, CityObstacleBox, TrafficSignalState } from './CitySceneBuilder';
import { buildFarmScene } from './FarmSceneBuilder';
import { buildStonehengeScene, StonehengeSceneHandle } from './StonehengeSceneBuilder';
import { buildRealCityScene, RealCitySceneHandle } from './RealCitySceneBuilder';
import {
  buildBigBenInteriorScene,
  BigBenInteriorHandle,
  BigBenInteractiveMeta,
} from './BigBenInteriorBuilder';
import {
  buildBuildingInteriorScene,
  BuildingInteriorHandle,
  createExteriorFireEscapeGroup,
  TvStudioInteriorState,
} from './BuildingInteriorBuilder';
import { buildSolarTimeScene, SolarTimeSceneHandle } from './SolarTimeSceneBuilder';
import { buildRealEarthGlobe, RealEarthGlobeHandle } from './RealEarthGlobeBuilder';
import { buildGeoLocationScene, GeoLocationSceneHandle } from './GeoLocationSceneBuilder';
import {
  animateHyperRealisticHuman,
  createHumanGeometryPool,
  createHyperRealisticHumanMesh,
  HumanBehaviorMode,
  humanWalkSpeedFromSeed,
  HyperRealisticHumanActor,
  REAL_HUMAN_RUN_SPEED_MPS,
  REAL_HUMAN_WALK_SPEED_MPS,
} from './RealisticHumanBuilder';
import { resolveLocalCityVisualProfile } from '../services/localCityVisualService';
import { FireworkCaliber } from '../services/seasonalFestivalsService';
import { interpolateEarthCoord } from '../services/realCityService';
import { computeEffectiveWeatherPhysics, getWeatherMeta, WeatherPhysicsState } from '../services/weatherService';
import { FireworksEngine3D, FireworkLaunchSite } from './FireworksEngine3D';
import { RealCityAmbientAudioEngine } from '../services/realCityAmbientAudio';
import { BigBenChimeTracker, isBigBenNewYearSpecialWindow, BigBenBellId } from '../services/bigBenChimeService';
import { BigBenAudioEngine } from '../services/bigBenAudio';
import {
  evaluateSeasonalLightingAndFireworks,
  FireworkManualCommand,
  FireworksFrequencyPreset,
  FireworkTypeId,
  isBigBenLondonRegion,
  SeasonalAtmosphereState,
} from '../services/seasonalFestivalsService';
import { evaluateRealCityTraffic } from '../services/realCityTrafficService';
import { RealCityClimateCrowdContext } from '../services/realCityPopulationService';
import { evaluateCivilClockTransitionProtocol } from '../engine/solarEngine';

const ViceCityGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0.0 },
    uGrainIntensity: { value: 0.032 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrainIntensity;
    varying vec2 vUv;

    float filmHash(vec2 co, float t) {
      return fract(sin(dot(co + fract(t * 0.37), vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));

      // 1. Cool teal shadows (nostalgic 1986 Vice City shadow split)
      float shadowMask = pow(clamp(1.0 - lum * 2.05, 0.0, 1.0), 1.35);
      vec3 tealShadows = vec3(0.03, 0.25, 0.32);
      col = mix(col, max(col * 0.92, tealShadows * (0.42 + lum * 1.15)), shadowMask * 0.36);

      // 2. Pastel pink & coral mid-upper accents
      float midMask = sin(clamp(lum, 0.0, 1.0) * 3.14159);
      col = mix(col, col * vec3(1.06, 0.94, 0.98) + vec3(0.035, 0.008, 0.022), midMask * 0.28);

      // 3. Warm golden sun highlights
      float highMask = smoothstep(0.45, 0.98, lum);
      col = mix(col, col * vec3(1.10, 0.98, 0.80) + vec3(0.03, 0.015, 0.0), highMask * 0.42);

      // 4. High vibrance without harsh clipping
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      float avg = (col.r + col.g + col.b) / 3.0;
      float vibranceAmt = 0.40 * (1.0 - clamp(sat * 1.35, 0.0, 1.0));
      col = mix(vec3(avg), col, 1.0 + vibranceAmt + 0.14);

      // 5. Subtle 1986 nostalgic lens contrast + gentle corner warmth
      col = (col - 0.5) * 1.06 + 0.5;
      float dist = distance(vUv, vec2(0.5));
      col *= smoothstep(0.98, 0.32, dist) * 0.14 + 0.86;

      // 6. Fine 35mm analog film grain
      float grain = (filmHash(vUv * 512.0, uTime) - 0.5) * uGrainIntensity;
      col += vec3(grain * 1.02, grain * 0.96, grain * 1.05);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

export interface PersonMoveInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  ascend?: boolean;
  descend?: boolean;
}

const isInteractiveTheme = (theme: LandscapeSceneType): boolean =>
  theme === 'default' ||
  theme === 'city_cars' ||
  theme === 'city_people' ||
  theme === 'city_real' ||
  theme === 'farm' ||
  theme === 'solar_time' ||
  theme === 'geo_local' ||
  theme === 'stonehenge';

const EQ_CROWD_FIREWORK_STATE: SeasonalAtmosphereState = {
  seasonId: 'normal',
  seasonName: 'Celebração Equatorial Universal',
  badgeEmoji: '🎆',
  lightsActive: false,
  lightColors: [0xfde047, 0x38bdf8, 0xf43f5e, 0x34d399, 0xa855f7],
  lightPattern: 'none',
  lightBrightness: 0,
  fireworksActive: false,
  fireworksIntensity: 0,
  frequencyPreset: 'festival',
  maxCaliber: 'super_hiper_mega',
  timePhase: 'evening_show',
  regulation: {
    isLoudBanned: false,
    policyLabel: '🎆 Fogos Completos Liberados',
    reason: 'Celebração no cenário Equatorial Universal.',
  },
  silentVisualOnly: false,
  scheduleSummary: 'Celebração Equatorial Universal',
};

const _tvFocusPos = new THREE.Vector3();
const _tvFocusTarget = new THREE.Vector3();

interface SolarWorld3DProps {
  solarParams: SolarInputParameters;
  solarResults: SolarCalculationResult;
  viewMode: 'landscape' | 'globe';
  sceneTheme: LandscapeSceneType;
  geoFeatureId?: GeoFeatureId;
  solarClockVersion?: SolarClockVersion;
  equatorialMeridianMode?: EquatorialMeridianMode;
  digitalSolarMeridianMode?: DigitalSolarMeridianMode;
  digitalSolarTargetMeridianDeg?: number;
  digitalSolarSizeMeters?: number;
  solarWallAzimuthDeg?: number | null;
  solarFloorAzimuthDeg?: number;
  visualStyle?: WorldVisualStyle;
  cameraPreset: CameraPreset;
  showShadowRing: boolean;
  showVectors: boolean;
  personMoveRef?: React.MutableRefObject<PersonMoveInput>;
  onTrafficSignalChange?: (signal: TrafficSignalState) => void;
  onSelectCoordinates?: (lat: number, lon: number) => void;
  realCityData?: RealCityData | null;
  realCityVehicleMode?: RealCityVehicleMode;
  realCityTrafficProfile?: RealCityTrafficScheduleProfile;
  realCityTrafficOverride?: RealCityTrafficOverride;
  planeMaxAltitudeM?: number;
  planeTravelSpeedMode?: PlaneTravelSpeedMode;
  planeFlightPlan?: PlaneFlightPlan | null;
  onPlaneGeoMove?: (lat: number, lng: number) => void;
  onPlaneFlightComplete?: (plan: PlaneFlightPlan) => void;
  onRealCityTelemetry?: (telemetry: RealCityTelemetry) => void;
  onDroneTelemetry?: (telemetry: DroneCameraTelemetry) => void;
  realCityActionRef?: React.MutableRefObject<{ action: 'climb_nearest' | 'descend' | null }>;
  cameraQualityEra?: CameraQualityEra;
  weatherMode?: WeatherConditionId;
  liveWeather?: LiveWeatherTelemetry;
  activeWeatherCondition?: Exclude<WeatherConditionId, 'real'>;
  moonState?: MoonStateTelemetry;
  fireworksAudioEnabled?: boolean;
  fireworksVolume?: number;
  ambientAudioEnabled?: boolean;
  ambientVolume?: number;
  fireworksFrequency?: FireworksFrequencyPreset;
  autoNewYearShowEnabled?: boolean;
  fireworkManualCommand?: FireworkManualCommand | null;
  eqCrowdEnabled?: boolean;
  customTerrainManifest?: CustomTerrainAssetManifest | null;
  onTerrainLoadStateChange?: (state: TerrainAssetLoadState) => void;
  multipleGestationBoost?: number;
  coastalCrowdWear?: 'auto' | 'on' | 'off';
  bigBenInteriorView?: BigBenInteriorView;
  bigBenWalkMode?: boolean;
  bigBenInteractionMode?: BigBenInteractionMode;
  bigBenNewYearConfigMode?: BigBenNewYearConfigMode;
  onBigBenAdjustTimeMs?: (deltaMs: number, feedback?: string) => void;
  onBigBenNotify?: (msg: string) => void;
  bigBenCameraResetSeq?: number;
  onBigBenTelemetry?: (telemetry: BigBenInteriorTelemetry) => void;
  bigBenDioramaMode?: boolean;
  bigBenDioramaFactor?: number;
  bigBenTvViewSeq?: number;
  bigBenQuadTvViewSeq?: number;
  bigBenPostTransitionErrorMin?: number;
  onCorrectBigBenError?: () => void;
  onUpdateBigBenPostTransitionError?: (errMin: number) => void;
  bigBenBellTimbre?: BigBenBellTimbre;
  bigBenBellVolume?: number;
  bigBenQuarterIntensity?: number;
  bigBenGreatBellIntensity?: number;
  bigBenQuarterPropagationDistance?: number;
  bigBenGreatBellPropagationDistance?: number;
  bigBenReverbAmount?: number;
  bigBenReverbDecaySec?: number;
  bigBenEchoAmount?: number;
  bigBenEchoDelayMs?: number;
  bigBenEchoFeedback?: number;
  bigBenGreatBellReverbBoost?: number;
  bigBenAudioPreviewSeq?: number;
  bigBenAudioPreviewBellId?: BigBenBellId;
  onBigBenCameraDistanceChange?: (distMeters: number) => void;
  isVideoRecording?: boolean;
  isPhotoCaptureActive?: boolean;
  customCameraPose?: CustomCameraPose | null;
  comparisonSlots?: ComparisonSlotState[] | null;
  stonehengeReport?: StonehengeSimulationReport | null;
  enteredBuildingTarget?: EnterableBuildingTarget | null;
  onChangeEnteredBuilding?: (target: EnterableBuildingTarget | null) => void;
  onBuildingInteriorTelemetry?: (telemetry: ActiveBuildingInteriorTelemetry | null) => void;
  onNearbyEnterableChange?: (nearby: NearbyEnterablePrompt | null) => void;
  buildingActionRef?: React.MutableRefObject<{
    action: 'enter_nearest' | 'exit' | 'jump_floor' | 'emergency_stairs' | null;
    floorIndex?: number;
    target?: EnterableBuildingTarget | null;
  }>;
  realCityBuildingClickAction?: RealCityBuildingClickAction;
  realCityTvViewSeq?: number;
  realCityTvContentMode?: RealCityTvContentMode;
  realCityTvCameraIndex?: number;
  realCityTvCameraSurround?: boolean;
  realCityTvCustomReport?: CustomTvReportData | null;
  onRealCityTvCamerasChange?: (cams: RealCityTvCameraPreset[]) => void;
}

export interface SolarWorld3DHandle {
  capturePhoto: () => string | null;
  getCanvasElement: () => HTMLCanvasElement | null;
  getCameraPose: () => CustomCameraPose | null;
  renderCaptureFrame: () => HTMLCanvasElement | null;
}

export const SolarWorld3D = React.forwardRef<SolarWorld3DHandle, SolarWorld3DProps>(({
  solarParams,
  solarResults,
  viewMode,
  sceneTheme,
  geoFeatureId = 'praias',
  solarClockVersion = 'floor_horizontal',
  equatorialMeridianMode = 'local_solar',
  digitalSolarMeridianMode = 'local_solar',
  digitalSolarTargetMeridianDeg = -45,
  digitalSolarSizeMeters = 10.0,
  solarWallAzimuthDeg = null,
  solarFloorAzimuthDeg = 0,
  visualStyle = 'real_life',
  cameraPreset,
  showShadowRing,
  showVectors,
  personMoveRef,
  onTrafficSignalChange,
  onSelectCoordinates,
  realCityData,
  realCityVehicleMode = 'walk',
  realCityTrafficProfile = 'padrao',
  realCityTrafficOverride = 'auto',
  planeMaxAltitudeM = PLANE_DEFAULT_CEILING_M,
  planeTravelSpeedMode = 'city',
  planeFlightPlan = null,
  onPlaneGeoMove,
  onPlaneFlightComplete,
  onRealCityTelemetry,
  onDroneTelemetry,
  realCityActionRef,
  cameraQualityEra = 'standard',
  weatherMode = 'real',
  liveWeather,
  activeWeatherCondition = 'clear',
  moonState,
  fireworksAudioEnabled = true,
  fireworksVolume = 0.85,
  ambientAudioEnabled = true,
  ambientVolume = 0.7,
  fireworksFrequency = 'media',
  autoNewYearShowEnabled = true,
  fireworkManualCommand = null,
  eqCrowdEnabled = true,
  customTerrainManifest = null,
  onTerrainLoadStateChange,
  multipleGestationBoost = 0,
  coastalCrowdWear = 'auto',
  bigBenInteriorView = 'none',
  bigBenWalkMode = true,
  bigBenInteractionMode = 'intocavel',
  bigBenNewYearConfigMode = 'auto',
  onBigBenAdjustTimeMs,
  onBigBenNotify,
  bigBenCameraResetSeq = 0,
  onBigBenTelemetry,
  bigBenDioramaMode = false,
  bigBenDioramaFactor = 1.0,
  bigBenTvViewSeq = 0,
  bigBenQuadTvViewSeq = 0,
  bigBenPostTransitionErrorMin = 0,
  onCorrectBigBenError,
  onUpdateBigBenPostTransitionError,
  bigBenBellTimbre = 'classico_1859',
  bigBenBellVolume = 0.85,
  bigBenQuarterIntensity = 1.0,
  bigBenGreatBellIntensity = 1.25,
  bigBenQuarterPropagationDistance = 3000,
  bigBenGreatBellPropagationDistance = 10000,
  bigBenReverbAmount = 0.42,
  bigBenReverbDecaySec = 3.4,
  bigBenEchoAmount = 0.28,
  bigBenEchoDelayMs = 320,
  bigBenEchoFeedback = 0.34,
  bigBenGreatBellReverbBoost = 1.45,
  bigBenAudioPreviewSeq = 0,
  bigBenAudioPreviewBellId = 4,
  onBigBenCameraDistanceChange,
  isVideoRecording = false,
  isPhotoCaptureActive = false,
  customCameraPose = null,
  comparisonSlots = null,
  stonehengeReport = null,
  enteredBuildingTarget = null,
  onChangeEnteredBuilding,
  onBuildingInteriorTelemetry,
  onNearbyEnterableChange,
  buildingActionRef,
  realCityBuildingClickAction = 'enter',
  realCityTvViewSeq = 0,
  realCityTvContentMode = 'weather',
  realCityTvCameraIndex = -1,
  realCityTvCameraSurround = true,
  realCityTvCustomReport = null,
  onRealCityTvCamerasChange,
}, ref) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const renderImmediateFrameRef = useRef<(() => void) | null>(null);

  React.useImperativeHandle(ref, () => ({
    capturePhoto: () => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return null;
      if (renderImmediateFrameRef.current) {
        renderImmediateFrameRef.current();
      } else {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
      return rendererRef.current.domElement.toDataURL('image/png');
    },
    getCanvasElement: () => rendererRef.current?.domElement ?? null,
    getCameraPose: () => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera) return null;
      const round2 = (v: number) => Math.round(v * 100) / 100;
      const px = round2(camera.position.x);
      const py = round2(camera.position.y);
      const pz = round2(camera.position.z);
      if (controls && controls.enabled) {
        return {
          position: [px, py, pz],
          target: [round2(controls.target.x), round2(controls.target.y), round2(controls.target.z)],
        };
      }
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      return {
        position: [px, py, pz],
        target: [
          round2(camera.position.x + dir.x * 18),
          round2(camera.position.y + dir.y * 18),
          round2(camera.position.z + dir.z * 18),
        ],
      };
    },
    renderCaptureFrame: () => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return null;
      if (renderImmediateFrameRef.current) {
        renderImmediateFrameRef.current();
      } else {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
      return rendererRef.current.domElement;
    },
  }));

  // Refs for three.js objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  // Scene elements refs
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const moonLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const sunMeshRef = useRef<THREE.Mesh | null>(null);
  const moonMeshRef = useRef<THREE.Mesh | null>(null);
  const moonMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const weatherParticlesRef = useRef<THREE.Points | null>(null);
  const rainLinesRef = useRef<THREE.LineSegments | null>(null);
  const rainbowMeshRef = useRef<THREE.Mesh | null>(null);
  const resolvedWeatherMode = weatherMode || activeWeatherCondition;
  const weatherPhysicsRef = useRef<WeatherPhysicsState>(
    computeEffectiveWeatherPhysics(resolvedWeatherMode, liveWeather)
  );
  weatherPhysicsRef.current = computeEffectiveWeatherPhysics(resolvedWeatherMode, liveWeather);
  const moonStateRef = useRef<MoonStateTelemetry | undefined>(moonState);
  moonStateRef.current = moonState;
  const lightningTimerRef = useRef<number>(2.5);
  const lightningFlashRef = useRef<number>(0);
  const sunBeamLineRef = useRef<THREE.Line | null>(null);
  const lastShadowRangeRef = useRef<number>(42);
  
  // Globe refs
  const globeGroupRef = useRef<THREE.Group | null>(null);
  const earthMeshRef = useRef<THREE.Mesh | null>(null);
  const realEarthHandleRef = useRef<RealEarthGlobeHandle | null>(null);
  const globeSunDirRef = useRef<THREE.Vector3>(new THREE.Vector3(1, 0, 0));
  const observerPinRef = useRef<THREE.Group | null>(null);
  const subsolarPinRef = useRef<THREE.Group | null>(null);

  // Sky Shader, Earth Horizon & Scene Scenario refs
  const skyMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const skyMeshRef = useRef<THREE.Mesh | null>(null);
  const earthHorizonMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const earthHorizonMeshRef = useRef<THREE.Mesh | null>(null);
  const baseFogDensityRef = useRef<number>(0.0038);
  const defaultSceneGroupRef = useRef<THREE.Group | null>(null);
  const landscapeGroupRef = useRef<THREE.Group | null>(null);
  const cityCarsHandleRef = useRef<CitySceneHandle | null>(null);
  const cityPeopleHandleRef = useRef<CitySceneHandle | null>(null);
  const farmHandleRef = useRef<CitySceneHandle | null>(null);
  const realCityHandleRef = useRef<RealCitySceneHandle | null>(null);
  const bigBenInteriorHandleRef = useRef<BigBenInteriorHandle | null>(null);
  const bigBenChimeTrackerRef = useRef<BigBenChimeTracker>(new BigBenChimeTracker());
  const bigBenAudioRef = useRef<BigBenAudioEngine | null>(null);
  const bigBenInteriorViewRef = useRef<BigBenInteriorView>(bigBenInteriorView);
  bigBenInteriorViewRef.current = bigBenInteriorView;
  const bigBenWalkModeRef = useRef<boolean>(bigBenWalkMode);
  bigBenWalkModeRef.current = bigBenWalkMode;
  const bigBenInteractionModeRef = useRef<BigBenInteractionMode>(bigBenInteractionMode);
  bigBenInteractionModeRef.current = bigBenInteractionMode;
  const bigBenNewYearConfigModeRef = useRef<BigBenNewYearConfigMode>(bigBenNewYearConfigMode);
  bigBenNewYearConfigModeRef.current = bigBenNewYearConfigMode;
  const bigBenDioramaModeRef = useRef<boolean>(bigBenDioramaMode);
  bigBenDioramaModeRef.current = bigBenDioramaMode;
  const bigBenDioramaFactorRef = useRef<number>(bigBenDioramaFactor);
  bigBenDioramaFactorRef.current = bigBenDioramaFactor;
  const bigBenPostTransitionErrorMinRef = useRef<number>(bigBenPostTransitionErrorMin);
  bigBenPostTransitionErrorMinRef.current = bigBenPostTransitionErrorMin;
  const onCorrectBigBenErrorRef = useRef(onCorrectBigBenError);
  onCorrectBigBenErrorRef.current = onCorrectBigBenError;
  const onUpdateBigBenPostTransitionErrorRef = useRef(onUpdateBigBenPostTransitionError);
  onUpdateBigBenPostTransitionErrorRef.current = onUpdateBigBenPostTransitionError;
  const bigBenBellTimbreRef = useRef<BigBenBellTimbre>(bigBenBellTimbre);
  bigBenBellTimbreRef.current = bigBenBellTimbre;
  const bigBenQuarterIntensityRef = useRef<number>(bigBenQuarterIntensity);
  bigBenQuarterIntensityRef.current = bigBenQuarterIntensity;
  const bigBenGreatBellIntensityRef = useRef<number>(bigBenGreatBellIntensity);
  bigBenGreatBellIntensityRef.current = bigBenGreatBellIntensity;
  const bigBenQuarterPropagationDistanceRef = useRef<number>(bigBenQuarterPropagationDistance);
  bigBenQuarterPropagationDistanceRef.current = bigBenQuarterPropagationDistance;
  const bigBenGreatBellPropagationDistanceRef = useRef<number>(bigBenGreatBellPropagationDistance);
  bigBenGreatBellPropagationDistanceRef.current = bigBenGreatBellPropagationDistance;
  const bigBenReverbAmountRef = useRef<number>(bigBenReverbAmount);
  bigBenReverbAmountRef.current = bigBenReverbAmount;
  const bigBenReverbDecaySecRef = useRef<number>(bigBenReverbDecaySec);
  bigBenReverbDecaySecRef.current = bigBenReverbDecaySec;
  const bigBenEchoAmountRef = useRef<number>(bigBenEchoAmount);
  bigBenEchoAmountRef.current = bigBenEchoAmount;
  const bigBenEchoDelayMsRef = useRef<number>(bigBenEchoDelayMs);
  bigBenEchoDelayMsRef.current = bigBenEchoDelayMs;
  const bigBenEchoFeedbackRef = useRef<number>(bigBenEchoFeedback);
  bigBenEchoFeedbackRef.current = bigBenEchoFeedback;
  const bigBenGreatBellReverbBoostRef = useRef<number>(bigBenGreatBellReverbBoost);
  bigBenGreatBellReverbBoostRef.current = bigBenGreatBellReverbBoost;
  const bigBenAudioPreviewBellIdRef = useRef<BigBenBellId>(bigBenAudioPreviewBellId);
  bigBenAudioPreviewBellIdRef.current = bigBenAudioPreviewBellId;
  const lastReportedCameraDistRef = useRef<number>(-1);
  const bbScratchVecRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const onBigBenCameraDistanceChangeRef = useRef(onBigBenCameraDistanceChange);
  onBigBenCameraDistanceChangeRef.current = onBigBenCameraDistanceChange;
  const lastHandledAudioPreviewSeqRef = useRef<number>(0);
  const tvRenderTargetRef = useRef<THREE.WebGLRenderTarget | null>(null);
  const tvCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const quadRenderTargetRef = useRef<THREE.WebGLRenderTarget | null>(null);
  const quadCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const lastProtoPhaseRef = useRef<string>('idle');
  const lastDriftAssignedTargetRef = useRef<number>(0);
  const nyeEyeShowTimerRef = useRef<number>(0.1);
  const nyeEyeAerialTimerRef = useRef<number>(0.22);
  const nyeEyePodCursorRef = useRef<number>(0);
  const nyePart1FinaleTriggeredRef = useRef<boolean>(false);
  const nye12mSalutTriggeredRef = useRef<boolean>(false);
  const nyeCovidMaxBoomTriggeredRef = useRef<boolean>(false);
  const rearCrowdRocketTimerRef = useRef<number>(0.65);
  const onBigBenAdjustTimeMsRef = useRef(onBigBenAdjustTimeMs);
  onBigBenAdjustTimeMsRef.current = onBigBenAdjustTimeMs;
  const onBigBenNotifyRef = useRef(onBigBenNotify);
  onBigBenNotifyRef.current = onBigBenNotify;
  const bigBenFloorLabelRef = useRef<string>('🔔 Sala dos Sinos (0,0 m)');
  const [hoveredBigBenLabel, setHoveredBigBenLabel] = useState<string | null>(null);
  const lastHoveredBigBenLabelRef = useRef<string | null>(null);
  const onBigBenTelemetryRef = useRef(onBigBenTelemetry);
  onBigBenTelemetryRef.current = onBigBenTelemetry;
  const lastBigBenTelemetryPushRef = useRef<number>(0);
  const solarTimeHandleRef = useRef<SolarTimeSceneHandle | null>(null);
  const geoLocalHandleRef = useRef<GeoLocationSceneHandle | null>(null);
  const stonehengeHandleRef = useRef<StonehengeSceneHandle | null>(null);
  const stonehengeReportRef = useRef<StonehengeSimulationReport | null>(stonehengeReport);
  stonehengeReportRef.current = stonehengeReport;
  const buildingInteriorHandleRef = useRef<BuildingInteriorHandle | null>(null);
  const enteredBuildingTargetRef = useRef<EnterableBuildingTarget | null>(enteredBuildingTarget);
  enteredBuildingTargetRef.current = enteredBuildingTarget;
  const prevExitedBuildingRef = useRef<EnterableBuildingTarget | null>(null);
  const onChangeEnteredBuildingRef = useRef(onChangeEnteredBuilding);
  onChangeEnteredBuildingRef.current = onChangeEnteredBuilding;
  const onBuildingInteriorTelemetryRef = useRef(onBuildingInteriorTelemetry);
  onBuildingInteriorTelemetryRef.current = onBuildingInteriorTelemetry;
  const onNearbyEnterableChangeRef = useRef(onNearbyEnterableChange);
  onNearbyEnterableChangeRef.current = onNearbyEnterableChange;
  const externalBuildingActionRef = useRef(buildingActionRef);
  externalBuildingActionRef.current = buildingActionRef;
  const realCityBuildingClickActionRef = useRef<RealCityBuildingClickAction>(realCityBuildingClickAction);
  realCityBuildingClickActionRef.current = realCityBuildingClickAction;
  const realCityTvContentModeRef = useRef<RealCityTvContentMode>(realCityTvContentMode);
  realCityTvContentModeRef.current = realCityTvContentMode;
  const realCityTvCameraIndexRef = useRef<number>(realCityTvCameraIndex);
  realCityTvCameraIndexRef.current = realCityTvCameraIndex;
  const realCityTvCameraSurroundRef = useRef<boolean>(realCityTvCameraSurround);
  realCityTvCameraSurroundRef.current = realCityTvCameraSurround;
  const realCityTvCustomReportRef = useRef<CustomTvReportData | null>(realCityTvCustomReport);
  realCityTvCustomReportRef.current = realCityTvCustomReport;
  const onRealCityTvCamerasChangeRef = useRef(onRealCityTvCamerasChange);
  onRealCityTvCamerasChangeRef.current = onRealCityTvCamerasChange;
  const pendingTvStudioFloorJumpRef = useRef<number | null>(null);
  const interiorAnchorOffsetRef = useRef<{
    x: number;
    y: number;
    z: number;
    hiddenObjs: THREE.Object3D[];
  }>({ x: 0, y: 0, z: 0, hiddenObjs: [] });
  const nearestEnterableRef = useRef<NearbyEnterablePrompt | null>(null);
  const lastBuildingTelemetryMsRef = useRef<number>(0);
  const lastNearbyEmitMsRef = useRef<number>(0);
  const defaultObstaclesRef = useRef<CityObstacleBox[]>([]);
  const defaultEnterableBuildingsRef = useRef<EnterableBuildingTarget[]>([]);
  const defaultEnterableMeshesRef = useRef<THREE.Object3D[]>([]);
  const defaultHouseWinMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const maxAnisotropyRef = useRef<number>(4);
  const isSoftwareGlRef = useRef<boolean>(false);
  const sceneThemeRef = useRef<LandscapeSceneType>(sceneTheme);
  const viewModeRef = useRef<'landscape' | 'globe'>(viewMode);
  viewModeRef.current = viewMode;
  const isVideoRecordingRef = useRef<boolean>(isVideoRecording || isPhotoCaptureActive);
  isVideoRecordingRef.current = Boolean(isVideoRecording || isPhotoCaptureActive);
  const onSelectCoordinatesRef = useRef(onSelectCoordinates);
  onSelectCoordinatesRef.current = onSelectCoordinates;
  const solarClockVersionRef = useRef<SolarClockVersion>(solarClockVersion);
  solarClockVersionRef.current = solarClockVersion;
  const equatorialMeridianModeRef = useRef<EquatorialMeridianMode>(equatorialMeridianMode);
  equatorialMeridianModeRef.current = equatorialMeridianMode;
  const digitalSolarMeridianModeRef = useRef<DigitalSolarMeridianMode>(digitalSolarMeridianMode);
  digitalSolarMeridianModeRef.current = digitalSolarMeridianMode;
  const digitalSolarTargetMeridianDegRef = useRef<number>(digitalSolarTargetMeridianDeg);
  digitalSolarTargetMeridianDegRef.current = digitalSolarTargetMeridianDeg;
  const digitalSolarSizeMetersRef = useRef<number>(digitalSolarSizeMeters);
  digitalSolarSizeMetersRef.current = digitalSolarSizeMeters;
  const solarWallAzimuthRef = useRef<number | null>(solarWallAzimuthDeg);
  solarWallAzimuthRef.current = solarWallAzimuthDeg;
  const solarFloorAzimuthRef = useRef<number>(solarFloorAzimuthDeg);
  solarFloorAzimuthRef.current = solarFloorAzimuthDeg;
  const visualStyleRef = useRef<WorldVisualStyle>(visualStyle);
  visualStyleRef.current = visualStyle;
  const composerRef = useRef<EffectComposer | null>(null);
  const viceCityPassRef = useRef<ShaderPass | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);
  const solarLatRef = useRef<number>(solarParams.latitude);
  solarLatRef.current = solarParams.latitude;
  const solarLngRef = useRef<number>(solarParams.longitude);
  solarLngRef.current = solarParams.longitude;
  const solarAltitudeRef = useRef<number>(solarResults.solarAltitudeDeg);
  const solarAzRef = useRef<number>(solarResults.solarAzimuthDeg);
  solarAzRef.current = solarResults.solarAzimuthDeg;
  const solarDeclinationRef = useRef<number>(solarResults.declinationDeg);
  solarDeclinationRef.current = solarResults.declinationDeg;
  const lightVectorRef = useRef(solarResults.lightVector3D);
  lightVectorRef.current = solarResults.lightVector3D;
  const lstMinutesRef = useRef<number>(solarResults.lstLocalMinutes);
  lstMinutesRef.current = solarResults.lstLocalMinutes;
  const eotMinutesRef = useRef<number>(solarResults.equationOfTimeMinutes);
  eotMinutesRef.current = solarResults.equationOfTimeMinutes;
  const civilHoursRef = useRef<number>(solarResults.localCivilHourFraction);
  civilHoursRef.current = solarResults.localCivilHourFraction;
  const civilOffsetHoursRef = useRef<number>(
    solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset
  );
  civilOffsetHoursRef.current =
    solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;
  const timezoneAbbrevRef = useRef<string>(
    solarResults.historicalTimezoneInfo?.timezoneAbbrev ?? ''
  );
  timezoneAbbrevRef.current = solarResults.historicalTimezoneInfo?.timezoneAbbrev ?? '';
  const timeZoneIdRef = useRef<string>(
    solarResults.historicalTimezoneInfo?.timeZoneId ?? solarParams.timeZoneId ?? ''
  );
  timeZoneIdRef.current =
    solarResults.historicalTimezoneInfo?.timeZoneId ?? solarParams.timeZoneId ?? '';
  const isDstRef = useRef<boolean>(Boolean(solarResults.historicalTimezoneInfo?.isDst));
  isDstRef.current = Boolean(solarResults.historicalTimezoneInfo?.isDst);
  const localCivilDateRef = useRef<Date>(solarResults.localCivilTimeDate);
  localCivilDateRef.current = solarResults.localCivilTimeDate;
  const referenceDateRef = useRef<Date>(solarParams.referenceDate);
  referenceDateRef.current = solarParams.referenceDate;
  const timezoneSystemModeRef = useRef(solarResults.timezoneSystemMode);
  timezoneSystemModeRef.current = solarResults.timezoneSystemMode;
  const autoHistoricalTimezoneRef = useRef<boolean>(Boolean(solarParams.autoHistoricalTimezone ?? true));
  autoHistoricalTimezoneRef.current = Boolean(solarParams.autoHistoricalTimezone ?? true);
  const customOwnTimezoneRef = useRef(solarParams.customOwnTimezone);
  customOwnTimezoneRef.current = solarParams.customOwnTimezone;
  const realCityDataRef = useRef<RealCityData | null | undefined>(realCityData);
  realCityDataRef.current = realCityData;
  const liveWeatherRef = useRef<LiveWeatherTelemetry | undefined>(liveWeather);
  liveWeatherRef.current = liveWeather;
  const fireworksEngineRef = useRef<FireworksEngine3D | null>(null);
  const fireworksAudioEnabledRef = useRef<boolean>(Boolean(fireworksAudioEnabled));
  fireworksAudioEnabledRef.current = Boolean(fireworksAudioEnabled);
  const fireworksVolumeRef = useRef<number>(fireworksVolume);
  fireworksVolumeRef.current = fireworksVolume;
  const ambientAudioRef = useRef<RealCityAmbientAudioEngine | null>(null);
  const ambientAudioEnabledRef = useRef<boolean>(Boolean(ambientAudioEnabled));
  ambientAudioEnabledRef.current = Boolean(ambientAudioEnabled);
  const ambientVolumeRef = useRef<number>(ambientVolume);
  ambientVolumeRef.current = ambientVolume;
  const fireworksFrequencyRef = useRef<FireworksFrequencyPreset>(fireworksFrequency);
  fireworksFrequencyRef.current = fireworksFrequency;
  const autoNewYearShowEnabledRef = useRef<boolean>(autoNewYearShowEnabled);
  autoNewYearShowEnabledRef.current = autoNewYearShowEnabled;
  const camRightVecRef = useRef<THREE.Vector3>(new THREE.Vector3(1, 0, 0));
  const fireworkManualCommandRef = useRef<FireworkManualCommand | null>(fireworkManualCommand);
  fireworkManualCommandRef.current = fireworkManualCommand;
  const eqCrowdEnabledRef = useRef<boolean>(Boolean(eqCrowdEnabled));
  eqCrowdEnabledRef.current = Boolean(eqCrowdEnabled);
  const seasonNameRef = useRef(solarResults.seasonInfo.seasonName);
  seasonNameRef.current = solarResults.seasonInfo.seasonName;
  const comparisonSlotsRef = useRef<ComparisonSlotState[] | null>(comparisonSlots);
  comparisonSlotsRef.current = comparisonSlots;
  const solarResultsLatestRef = useRef<SolarCalculationResult>(solarResults);
  solarResultsLatestRef.current = solarResults;
  const eqCrowdFireworkTimerRef = useRef<number>(0.25);
  const onTerrainLoadStateChangeRef = useRef(onTerrainLoadStateChange);
  onTerrainLoadStateChangeRef.current = onTerrainLoadStateChange;
  const lastHandledFireworkSeqRef = useRef<number>(0);
  const activeInteractiveRef = useRef<boolean>(
    viewMode === 'landscape' && isInteractiveTheme(sceneTheme)
  );

  // Modo Pessoa & Drone na Câmera & Real City Drone/Airplane/Car state refs
  const isPersonMode =
    viewMode === 'landscape' && isInteractiveTheme(sceneTheme) && cameraPreset === 'person';
  const isDroneCamMode = viewMode === 'landscape' && cameraPreset === 'drone';
  const isPersonModeRef = useRef<boolean>(isPersonMode);
  const isDroneCamModeRef = useRef<boolean>(isDroneCamMode);
  const realCityVehicleModeRef = useRef<RealCityVehicleMode>(realCityVehicleMode);
  realCityVehicleModeRef.current = realCityVehicleMode;
  const realCityTrafficProfileRef = useRef<RealCityTrafficScheduleProfile>(realCityTrafficProfile);
  realCityTrafficProfileRef.current = realCityTrafficProfile;
  const realCityTrafficOverrideRef = useRef<RealCityTrafficOverride>(realCityTrafficOverride);
  realCityTrafficOverrideRef.current = realCityTrafficOverride;
  const planeMaxAltitudeRef = useRef<number>(planeMaxAltitudeM);
  planeMaxAltitudeRef.current = Math.max(
    PLANE_MIN_CEILING_M,
    Math.min(PLANE_MAX_CEILING_M, planeMaxAltitudeM)
  );
  const planeTravelSpeedModeRef = useRef<PlaneTravelSpeedMode>(planeTravelSpeedMode);
  planeTravelSpeedModeRef.current = planeTravelSpeedMode;
  const planeFlightPlanRef = useRef<PlaneFlightPlan | null>(planeFlightPlan);
  const flightTrackerRef = useRef<{ planId: number; elapsedSec: number; completedId: number }>({
    planId: -1,
    elapsedSec: 0,
    completedId: -1,
  });
  if (planeFlightPlan && planeFlightPlan.id !== flightTrackerRef.current.planId) {
    flightTrackerRef.current.planId = planeFlightPlan.id;
    flightTrackerRef.current.elapsedSec = 0;
  }
  planeFlightPlanRef.current = planeFlightPlan;

  const liveGeoRef = useRef<{ lat: number; lng: number }>({
    lat: realCityData?.latitude ?? solarParams.latitude,
    lng: realCityData?.longitude ?? solarParams.longitude,
  });
  const onPlaneGeoMoveRef = useRef(onPlaneGeoMove);
  onPlaneGeoMoveRef.current = onPlaneGeoMove;
  const onPlaneFlightCompleteRef = useRef(onPlaneFlightComplete);
  onPlaneFlightCompleteRef.current = onPlaneFlightComplete;
  const lastGeoEmitMsRef = useRef<number>(0);

  const externalRealCityActionRef = useRef(realCityActionRef);
  externalRealCityActionRef.current = realCityActionRef;
  const onRealCityTelemetryRef = useRef(onRealCityTelemetry);
  onRealCityTelemetryRef.current = onRealCityTelemetry;
  const onDroneTelemetryRef = useRef(onDroneTelemetry);
  onDroneTelemetryRef.current = onDroneTelemetry;
  const lastTelemetryEmitMsRef = useRef<number>(0);
  const lastPopEmitMsRef = useRef<number>(0);
  const multipleGestationBoostRef = useRef<number>(multipleGestationBoost);
  multipleGestationBoostRef.current = multipleGestationBoost;
  const coastalCrowdWearRef = useRef<'auto' | 'on' | 'off'>(coastalCrowdWear);
  coastalCrowdWearRef.current = coastalCrowdWear;

  const droneCamStateRef = useRef({
    pos: new THREE.Vector3(0, 12, 18),
    vel: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    pitch: -0.28,
    roll: 0,
  });
  const droneEulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  const personStateRef = useRef({
    pos: new THREE.Vector3(-6.8, 1.78, 10.5),
    yaw: Math.atan2(6.8, -10.5),
    pitch: 0.04,
    floorY: 0,
    velocityY: 0,
    onBuildingName: null as string | null,
  });

  const vehicleStateRef = useRef({
    dronePos: new THREE.Vector3(2.4, 8.5, 6),
    droneVel: new THREE.Vector3(0, 0, 0),
    droneYaw: 0,
    planePos: new THREE.Vector3(0, 34, 20),
    planeYaw: 0,
    planePitch: 0,
    planeBank: 0,
    planeSpeed: 24,
    carPos: new THREE.Vector3(-2.6, 0.03, 7.5),
    carYaw: 0,
    carSpeed: 0,
    carSteer: 0,
    chaseYawOffset: 0,
    chasePitchOffset: 0.24,
  });

  const keysPressedRef = useRef<Record<string, boolean>>({});
  const externalPersonMoveRef = useRef(personMoveRef);
  externalPersonMoveRef.current = personMoveRef;
  const onTrafficSignalChangeRef = useRef(onTrafficSignalChange);
  onTrafficSignalChangeRef.current = onTrafficSignalChange;
  const lastSignalSentRef = useRef<TrafficSignalState>({ ew: 'green', ns: 'red' });

  // Animation frame ID
  const animFrameIdRef = useRef<number | null>(null);

  // Initialize Three.js Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Detect Software WebGL
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();
    isSoftwareGlRef.current = isSoftwareGl;

    // 2. Setup Renderer
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    maxAnisotropyRef.current = renderer.capabilities.getMaxAnisotropy();

    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.fog = new THREE.FogExp2(0x050a18, 0.0044);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 16000);
    camera.position.set(0, 8, 16);
    cameraRef.current = camera;

    // 4. OrbitControls allowing full 360° movement everywhere
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    // UNRESTRICTED 360° POLAR ANGLE (0 to PI) FOR FULL FREE MOVEMENT
    controls.minPolarAngle = 0.001;
    controls.maxPolarAngle = Math.PI - 0.001;
    controls.minDistance = 1;
    controls.maxDistance = 240;
    controlsRef.current = controls;

    // 5. Studio Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 6. Lighting Rig (Real-World Sun, Sky Dome Bounce & Subtle Night Moonlight)
    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.2);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 240;
    const shadowD = 42;
    sunLight.shadow.camera.left = -shadowD;
    sunLight.shadow.camera.right = shadowD;
    sunLight.shadow.camera.top = shadowD;
    sunLight.shadow.camera.bottom = -shadowD;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);
    scene.add(sunLight.target);
    sunLightRef.current = sunLight;

    const moonLight = new THREE.DirectionalLight(0x9bb8e8, 0.0);
    moonLight.castShadow = false;
    scene.add(moonLight);
    moonLightRef.current = moonLight;

    const hemiLight = new THREE.HemisphereLight(0x429bf5, 0x1e293b, 0.65);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    // Visual Sun sphere (radius 66.2 at distance 11000 -> exact ~0.69° solar apparent angular diameter behind mountains)
    const sunGeo = new THREE.SphereGeometry(66.2, 32, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfffae6, fog: false });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);
    sunMeshRef.current = sunMesh;

    // Visual Moon sphere with realistic cratered lunar phase & eclipse terminator shader
    const moonGeo = new THREE.SphereGeometry(66.3, 36, 36);
    const moonMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uEclipseTint: { value: 0.0 },
        uVisibilityAlpha: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vNormalWorld;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = normalize(position);
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform float uEclipseTint;
        uniform float uVisibilityAlpha;
        varying vec3 vNormalWorld;
        varying vec3 vLocalPos;

        float lunarHash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float lunarNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(lunarHash(i), lunarHash(i + vec3(1,0,0)), f.x),
                mix(lunarHash(i + vec3(0,1,0)), lunarHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(lunarHash(i + vec3(0,0,1)), lunarHash(i + vec3(1,0,1)), f.x),
                mix(lunarHash(i + vec3(0,1,1)), lunarHash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        void main() {
          float n1 = lunarNoise(vLocalPos * 4.5);
          float n2 = lunarNoise(vLocalPos * 12.0);
          float mare = smoothstep(0.32, 0.72, n1 * 0.72 + n2 * 0.28);
          vec3 highland = vec3(0.92, 0.91, 0.88);
          vec3 maria = vec3(0.46, 0.48, 0.52);
          vec3 surfaceCol = mix(maria, highland, mare);

          float ndotl = dot(normalize(vNormalWorld), normalize(uSunDir));
          float lit = smoothstep(-0.08, 0.18, ndotl);
          vec3 earthshine = vec3(0.06, 0.08, 0.13);
          vec3 lunarColor = surfaceCol * (lit * 1.18 + earthshine);

          // Blood Moon copper tint during Lunar Eclipse
          lunarColor = mix(lunarColor, vec3(0.75, 0.22, 0.08) * (0.35 + mare * 0.65), uEclipseTint);

          // Alpha blends smoothly with daytime Rayleigh sky scatter
          float finalAlpha = clamp(mix(uVisibilityAlpha * 0.25, 1.0, lit) * uVisibilityAlpha, 0.0, 1.0);
          gl_FragColor = vec4(lunarColor, finalAlpha);
        }
      `,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    scene.add(moonMesh);
    moonMeshRef.current = moonMesh;
    moonMaterialRef.current = moonMat;

    // ==========================================
    // BUILD 1: LANDSCAPE ENVIRONMENT (SKY, SOLAR BEAM + DEFAULT & CITY SCENARIOS)
    // ==========================================
    const landscapeGroup = new THREE.Group();
    landscapeGroup.name = 'landscapeGroup';
    landscapeGroupRef.current = landscapeGroup;

    const defaultSceneGroup = new THREE.Group();
    defaultSceneGroup.name = 'defaultSceneGroup';
    defaultSceneGroupRef.current = defaultSceneGroup;

    // Procedural Ground Terrain
    const groundGeo = new THREE.PlaneGeometry(120, 120, 64, 64);
    
    // Canvas Texture for Ground Surface
    const groundCanvas = document.createElement('canvas');
    groundCanvas.width = 512;
    groundCanvas.height = 512;
    const gctx = groundCanvas.getContext('2d')!;
    gctx.fillStyle = '#1e293b';
    gctx.fillRect(0, 0, 512, 512);
    gctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    gctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 32) {
      gctx.beginPath(); gctx.moveTo(i, 0); gctx.lineTo(i, 512); gctx.stroke();
      gctx.beginPath(); gctx.moveTo(0, i); gctx.lineTo(512, i); gctx.stroke();
    }
    const groundTexture = new THREE.CanvasTexture(groundCanvas);
    groundTexture.wrapS = THREE.RepeatWrapping;
    groundTexture.wrapT = THREE.RepeatWrapping;
    groundTexture.repeat.set(12, 12);
    groundTexture.colorSpace = THREE.SRGBColorSpace;
    groundTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x223024,
      roughness: 0.85,
      metalness: 0.1,
      map: groundTexture,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    defaultSceneGroup.add(ground);

    // Composite Sundial Monument
    const sundialGroup = new THREE.Group();
    sundialGroup.position.set(0, 0, 0);

    // Base Pedestal
    const baseGeo = new THREE.CylinderGeometry(4.2, 4.6, 0.4, 32);
    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.3,
      metalness: 0.1,
    });
    const baseMesh = new THREE.Mesh(baseGeo, marbleMat);
    baseMesh.position.y = 0.2;
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = true;
    sundialGroup.add(baseMesh);

    // Brass Calibration Dial Plate
    const dialGeo = new THREE.CylinderGeometry(3.8, 3.8, 0.08, 32);
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.85,
      roughness: 0.25,
    });
    const dialMesh = new THREE.Mesh(dialGeo, brassMat);
    dialMesh.position.y = 0.44;
    dialMesh.receiveShadow = true;
    sundialGroup.add(dialMesh);

    // Gnomon Center Pointer
    const gnomonGroup = new THREE.Group();
    gnomonGroup.position.set(0, 0.48, 0);

    const rodGeo = new THREE.CylinderGeometry(0.08, 0.12, 2.8, 16);
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.9,
      roughness: 0.2,
    });
    const rodMesh = new THREE.Mesh(rodGeo, darkSteelMat);
    rodMesh.position.set(0, 1.2, -0.6);
    rodMesh.rotation.x = Math.PI / 4;
    rodMesh.castShadow = true;
    rodMesh.receiveShadow = true;
    gnomonGroup.add(rodMesh);

    const tipGeo = new THREE.SphereGeometry(0.2, 16, 16);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.15,
    });
    const tipMesh = new THREE.Mesh(tipGeo, goldMat);
    tipMesh.position.set(0, 2.2, -1.6);
    tipMesh.castShadow = true;
    gnomonGroup.add(tipMesh);

    sundialGroup.add(gnomonGroup);

    // 8 Cardinal and Intercardinal Directional Markers
    const cardinalGroup = new THREE.Group();
    const createCardinalMarker = (label: string, angleDeg: number, colorHex: number, isMajor: boolean = true) => {
      const rad = angleDeg * (Math.PI / 180);
      const dist = isMajor ? 3.4 : 3.25;
      const markerGeo = new THREE.BoxGeometry(isMajor ? 0.3 : 0.18, 0.1, isMajor ? 0.6 : 0.36);
      const markerMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.6, roughness: 0.3 });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.set(Math.sin(rad) * dist, 0.49, -Math.cos(rad) * dist);
      marker.rotation.y = rad;
      cardinalGroup.add(marker);
    };

    createCardinalMarker('N', 0, 0xef4444, true);     // Norte (0°)
    createCardinalMarker('NE', 45, 0x06b6d4, false);  // Nordeste (45°)
    createCardinalMarker('E', 90, 0x3b82f6, true);    // Leste (90°)
    createCardinalMarker('SE', 135, 0x8b5cf6, false); // Sudeste (135°)
    createCardinalMarker('S', 180, 0x10b981, true);   // Sul (180°)
    createCardinalMarker('SW', 225, 0xec4899, false); // Sudoeste (225°)
    createCardinalMarker('W', 270, 0xf59e0b, true);   // Oeste (270°)
    createCardinalMarker('NW', 315, 0x14b8a6, false); // Noroeste (315°)

    sundialGroup.add(cardinalGroup);
    defaultSceneGroup.add(sundialGroup);

    // Procedural Landscape Trees
    const treeGroup = new THREE.Group();
    const treePositions = [
      [-12, 0, -10], [14, 0, -15], [-16, 0, 12], [18, 0, 10], [-8, 0, -22], [10, 0, -26]
    ];
    treePositions.forEach(([tx, ty, tz]) => {
      const singleTree = new THREE.Group();
      const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 3, 8);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x543729, roughness: 0.9 });
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.5;
      trunk.castShadow = true;
      singleTree.add(trunk);

      const folGeo1 = new THREE.ConeGeometry(2, 4, 8);
      const folMat = new THREE.MeshStandardMaterial({ color: 0x1e3a1e, roughness: 0.8 });
      const fol1 = new THREE.Mesh(folGeo1, folMat);
      fol1.position.y = 4;
      fol1.castShadow = true;
      singleTree.add(fol1);

      const folGeo2 = new THREE.ConeGeometry(1.5, 3, 8);
      const fol2 = new THREE.Mesh(folGeo2, folMat);
      fol2.position.y = 5.5;
      fol2.castShadow = true;
      singleTree.add(fol2);

      singleTree.position.set(tx, ty, tz);
      treeGroup.add(singleTree);
    });
    defaultSceneGroup.add(treeGroup);

    // Hyper-realistic plaza visitors in the Padrão (Default Sundial) scenario
    const defaultHumanPool = createHumanGeometryPool();
    const defaultVisitors: Array<{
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
    const defaultPalette = [0x0284c7, 0xd97706, 0x059669, 0xe11d48, 0x7c3aed, 0x334155];
    const defaultSpecs: Array<{
      x: number;
      z: number;
      yaw: number;
      waypoints?: Array<[number, number]>;
      idleMode: HumanBehaviorMode;
    }> = [
      {
        x: -7.5,
        z: -7.5,
        yaw: 0,
        waypoints: [
          [-7.5, -7.5],
          [7.5, -7.5],
          [7.5, 7.5],
          [-7.5, 7.5],
        ],
        idleMode: 'walk',
      },
      {
        x: 7.5,
        z: 7.5,
        yaw: 0,
        waypoints: [
          [7.5, 7.5],
          [-7.5, 7.5],
          [-7.5, -7.5],
          [7.5, -7.5],
        ],
        idleMode: 'walk',
      },
      { x: -5.4, z: 3.8, yaw: 2.15, idleMode: 'observe_sun' },
      { x: 5.2, z: 3.6, yaw: -2.15, idleMode: 'record_camera' },
      { x: -3.2, z: -6.2, yaw: 1.45, idleMode: 'idle_talk' },
      { x: -2.0, z: -6.1, yaw: -1.65, idleMode: 'idle_talk' },
    ];
    defaultSpecs.forEach((ds, idx) => {
      const h = createHyperRealisticHumanMesh(defaultHumanPool, {
        seed: 610 + idx * 17,
        shirtHex: defaultPalette[idx % defaultPalette.length],
        hairStyle: idx % 3 === 0 ? 'bun' : idx % 3 === 1 ? 'long' : 'short',
        hasBackpack: Boolean(ds.waypoints),
        hasPhoneCamera: ds.idleMode === 'record_camera',
        castShadow: !isSoftwareGl && idx < 4,
      });
      h.root.position.set(ds.x, 0, ds.z);
      h.root.rotation.y = ds.yaw;
      defaultSceneGroup.add(h.root);
      defaultVisitors.push({
        human: h,
        waypoints: ds.waypoints,
        wpIdx: 1,
        posX: ds.x,
        posZ: ds.z,
        yaw: ds.yaw,
        speedMps: humanWalkSpeedFromSeed(idx + 91, idx === 5),
        walkPhase: idx * 1.2,
        idleMode: ds.idleMode,
        phaseOffset: idx * 1.15,
      });
    });

    defaultSceneGroup.add(sundialGroup);

    // Realistic Enterable House & Pavilion ("Casa & Pavilhão do Relógio Solar") in Default Scene
    const defaultHouseGroup = new THREE.Group();
    const defHx = -20;
    const defHz = -20;
    defaultHouseGroup.position.set(defHx, 0, defHz);

    const defDisposables: Array<{ dispose: () => void }> = [];
    const trackDefGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      defDisposables.push(g);
      return g;
    };
    const trackDefMat = <T extends THREE.Material>(m: T): T => {
      defDisposables.push(m);
      return m;
    };

    const defWallMat = trackDefMat(new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.85 }));
    const defRoofMat = trackDefMat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.76 }));
    const defPlinthMat = trackDefMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 }));
    const defDoorMat = trackDefMat(new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.78 }));
    const defWinMat = trackDefMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.25,
        emissive: 0xfde68a,
        emissiveIntensity: 0.0,
      })
    );
    defaultHouseWinMatRef.current = defWinMat;

    const defPlinth = new THREE.Mesh(trackDefGeo(new THREE.BoxGeometry(8.6, 0.36, 7.0)), defPlinthMat);
    defPlinth.position.y = 0.18;
    defPlinth.receiveShadow = true;
    defPlinth.userData.enterableBuildingId = 'default-sundial-house';
    defaultHouseGroup.add(defPlinth);

    const defBody = new THREE.Mesh(trackDefGeo(new THREE.BoxGeometry(8.0, 5.4, 6.2)), defWallMat);
    defBody.position.y = 3.06;
    defBody.castShadow = true;
    defBody.receiveShadow = true;
    defBody.userData.enterableBuildingId = 'default-sundial-house';
    defaultHouseGroup.add(defBody);

    const defRoof = new THREE.Mesh(trackDefGeo(new THREE.ConeGeometry(6.0, 2.3, 4)), defRoofMat);
    defRoof.position.y = 6.9;
    defRoof.rotation.y = Math.PI / 4;
    defRoof.scale.set(1.12, 1.0, 0.9);
    defRoof.castShadow = true;
    defaultHouseGroup.add(defRoof);

    const defDoor = new THREE.Mesh(trackDefGeo(new THREE.BoxGeometry(1.25, 2.15, 0.16)), defDoorMat);
    defDoor.position.set(0, 1.43, 3.12);
    defDoor.userData.enterableBuildingId = 'default-sundial-house';
    defaultHouseGroup.add(defDoor);

    [
      [-2.3, 1.85, 3.12],
      [2.3, 1.85, 3.12],
      [-2.3, 4.15, 3.12],
      [2.3, 4.15, 3.12],
      [-2.3, 4.15, -3.12],
      [2.3, 4.15, -3.12],
    ].forEach(([wx, wy, wz]) => {
      const winM = new THREE.Mesh(trackDefGeo(new THREE.BoxGeometry(1.1, 1.15, 0.12)), defWinMat);
      winM.position.set(wx, wy, wz);
      defaultHouseGroup.add(winM);
    });

    const defFireEscape = createExteriorFireEscapeGroup({
      buildingHeight: 5.5,
      floors: 2,
      scale: 0.9,
      trackGeo: trackDefGeo,
      trackMat: trackDefMat,
    });
    defFireEscape.position.set(4.04, 0.3, 0);
    defaultHouseGroup.add(defFireEscape);

    defaultHouseGroup.traverse((ch) => {
      ch.userData.enterableBuildingId = 'default-sundial-house';
    });
    defaultSceneGroup.add(defaultHouseGroup);
    defaultObstaclesRef.current = [
      { minX: -4.2, maxX: 4.2, minZ: -4.2, maxZ: 4.2 },
      { minX: defHx - 4.6, maxX: defHx + 4.6, minZ: defHz - 3.8, maxZ: defHz + 3.8 },
    ];
    defaultEnterableBuildingsRef.current = [
      {
        id: 'default-sundial-house',
        name: 'Casa & Pavilhão do Relógio Solar',
        archetype: 'residential_house',
        floors: 2,
        doorWorldX: defHx,
        doorWorldY: 0,
        doorWorldZ: defHz + 4.25,
        doorYaw: 0,
        footprintW: 8.0,
        footprintD: 6.2,
        cx: defHx,
        cy: 0,
        cz: defHz,
        height: 7.5,
      },
    ];
    defaultEnterableMeshesRef.current = [defPlinth, defBody, defDoor];

    landscapeGroup.add(defaultSceneGroup);

    // Continuous Earth Horizon Terrain (extends to 28 km planetary sweep with gentle Earth curvature drop)
    const earthHorizonGeo = new THREE.RingGeometry(1, 28000, 128, 56);
    earthHorizonGeo.rotateX(-Math.PI / 2);
    const hPosAttr = earthHorizonGeo.attributes.position;
    for (let i = 0; i < hPosAttr.count; i++) {
      const vx = hPosAttr.getX(i);
      const vz = hPosAttr.getZ(i);
      const r = Math.hypot(vx, vz);
      let vy = -0.06;
      if (r > 72) {
        const distOut = r - 72;
        const ang = Math.atan2(vz, vx);
        // Subtle natural rolling hills near perimeter (fade smoothly by ~550m) + gentle Earth curvature dip
        const hillEnvelope = Math.min(1, distOut / 110) * Math.max(0, 1 - distOut / 520);
        const hills =
          (Math.sin(ang * 5.0 + 0.7) * 2.2 +
            Math.cos(ang * 11.0 - 1.1) * 1.3 +
            Math.sin(ang * 19.0) * 0.65) *
          hillEnvelope;
        const curvatureDip = -(distOut * distOut) / 12742000;
        vy = -0.06 + hills + curvatureDip;
      }
      hPosAttr.setY(i, vy);
    }
    earthHorizonGeo.computeVertexNormals();

    const earthHorizonMat = new THREE.MeshStandardMaterial({
      color: 0x2a3b2a,
      roughness: 0.94,
      metalness: 0.02,
    });
    earthHorizonMatRef.current = earthHorizonMat;
    const earthHorizonMesh = new THREE.Mesh(earthHorizonGeo, earthHorizonMat);
    earthHorizonMesh.receiveShadow = false;
    earthHorizonMeshRef.current = earthHorizonMesh;
    landscapeGroup.add(earthHorizonMesh);

    // Build Cidade De Carros (Wide 4-lane avenues, 18 cars, skyscrapers, guardrails)
    const cityCarsHandle = buildCityScene('city_cars', renderer.capabilities.getMaxAnisotropy(), isSoftwareGl);
    cityCarsHandle.cityGroup.visible = false;
    cityCarsHandleRef.current = cityCarsHandle;
    landscapeGroup.add(cityCarsHandle.cityGroup);

    // Build Cidade De Pessoas (Pedestrian boulevards, plazas, cafés, benches, walking people)
    const cityPeopleHandle = buildCityScene('city_people', renderer.capabilities.getMaxAnisotropy(), isSoftwareGl);
    cityPeopleHandle.cityGroup.visible = false;
    cityPeopleHandleRef.current = cityPeopleHandle;
    landscapeGroup.add(cityPeopleHandle.cityGroup);

    // Build Fazenda (Barn, Silo, Farmhouse, Spinning Windmill, Tractor, Pickup, Cows, Sheep, Yard Lamps)
    const farmHandle = buildFarmScene(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl);
    farmHandle.cityGroup.visible = false;
    farmHandleRef.current = farmHandle;
    landscapeGroup.add(farmHandle.cityGroup);

    // Build Hora Solar (Relógio Solar de Chão 24h + Versões de Parede 90° e 67,5° por Hemisfério)
    const solarTimeHandle = buildSolarTimeScene(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl);
    solarTimeHandle.cityGroup.visible = false;
    solarTimeHandleRef.current = solarTimeHandle;
    landscapeGroup.add(solarTimeHandle.cityGroup);

    // Build Stonehenge Solstício & Rituais 36h (Independente)
    const stonehengeHandle = buildStonehengeScene(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl);
    stonehengeHandle.cityGroup.visible = false;
    stonehengeHandleRef.current = stonehengeHandle;
    landscapeGroup.add(stonehengeHandle.cityGroup);

    // Build GPU Fireworks & Pyrotechnics Engine (41 items + Super Hiper Mega + Confetti + Parachutes)
    const fireworksEngine = new FireworksEngine3D(isSoftwareGl);
    fireworksEngine.setAudioEnabled(fireworksAudioEnabledRef.current);
    fireworksEngine.setVolume(fireworksVolumeRef.current);
    fireworksEngine.group.visible = false;
    fireworksEngineRef.current = fireworksEngine;
    landscapeGroup.add(fireworksEngine.group);

    // Build Procedural Real City Ambient Soundscape Engine
    const ambientAudio = new RealCityAmbientAudioEngine();
    ambientAudio.setEnabled(ambientAudioEnabledRef.current);
    ambientAudio.setVolume(ambientVolumeRef.current);
    ambientAudioRef.current = ambientAudio;

    // Build Elizabeth Tower (Big Ben) 3D Interior (Belfry & Clock Room) + Bronze Chimes Synthesizer
    const bigBenInteriorHandle = buildBigBenInteriorScene(isSoftwareGl);
    bigBenInteriorHandle.group.visible = false;
    bigBenInteriorHandleRef.current = bigBenInteriorHandle;
    landscapeGroup.add(bigBenInteriorHandle.group);

    // Offscreen Broadcast RenderTarget & Rooftop Camera (100-inch live TV inside Big Ben)
    const tvRenderTarget = new THREE.WebGLRenderTarget(
      isSoftwareGl ? 384 : 1024,
      isSoftwareGl ? 216 : 576,
      { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
    );
    tvRenderTarget.texture.colorSpace = THREE.SRGBColorSpace;
    tvRenderTargetRef.current = tvRenderTarget;
    tvCameraRef.current = new THREE.PerspectiveCamera(44, 16 / 9, 0.4, 12000);

    // Offscreen Quad RenderTarget & Camera for real 4-face capture ("Telão Dos 4 Relógios")
    const quadRenderTarget = new THREE.WebGLRenderTarget(
      isSoftwareGl ? 512 : 1024,
      isSoftwareGl ? 288 : 576,
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        generateMipmaps: false,
      }
    );
    quadRenderTarget.texture.colorSpace = THREE.SRGBColorSpace;
    quadRenderTargetRef.current = quadRenderTarget;
    quadCameraRef.current = new THREE.PerspectiveCamera(48, 16 / 9, 0.5, 12000);

    const bigBenAudio = new BigBenAudioEngine();
    bigBenAudio.setTimbre(bigBenBellTimbreRef.current);
    bigBenAudio.setEnabled(ambientAudioEnabledRef.current);
    bigBenAudio.setVolume(bigBenBellVolume * ambientVolumeRef.current);
    bigBenAudio.setQuarterIntensity(bigBenQuarterIntensityRef.current);
    bigBenAudio.setGreatBellIntensity(bigBenGreatBellIntensityRef.current);
    bigBenAudio.setReverbAmount(bigBenReverbAmountRef.current);
    bigBenAudio.setReverbDecaySec(bigBenReverbDecaySecRef.current);
    bigBenAudio.setEchoAmount(bigBenEchoAmountRef.current);
    bigBenAudio.setEchoDelayMs(bigBenEchoDelayMsRef.current);
    bigBenAudio.setEchoFeedback(bigBenEchoFeedbackRef.current);
    bigBenAudio.setGreatBellReverbBoost(bigBenGreatBellReverbBoostRef.current);
    bigBenAudioRef.current = bigBenAudio;

    // Realistic Earth-Like Multi-Layer Sky Dome (14 km radius so all skyscrapers, rivers & mountain peaks sit cleanly inside)
    const skyGeo = new THREE.SphereGeometry(14000, 64, 48);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x050a18) },
        bottomColor: { value: new THREE.Color(0x0a1226) },
        sunPosition: { value: new THREE.Vector3(0, 1, 0) },
        sunHorizonGlowColor: { value: new THREE.Color(0xff6614) },
        sunHorizonIntensity: { value: 0.0 },
        beltOfVenusIntensity: { value: 0.0 },
        starsIntensity: { value: 0.0 },
        viceCityMix: { value: 0.0 },
        uWeatherCloudCover: { value: 0.15 },
        uWindVec: { value: new THREE.Vector2(0.008, 0.004) },
        uLightningFlash: { value: 0.0 },
        time: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vWorldPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 sunPosition;
        uniform vec3 sunHorizonGlowColor;
        uniform float sunHorizonIntensity;
        uniform float beltOfVenusIntensity;
        uniform float starsIntensity;
        uniform float viceCityMix;
        uniform float uWeatherCloudCover;
        uniform vec2 uWindVec;
        uniform float uLightningFlash;
        uniform float time;
        varying vec3 vWorldPosition;

        float hash3(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float valueNoise2(vec2 st) {
          vec2 i = floor(st);
          vec2 f = fract(st);
          float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
          float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
          float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
        }

        float cloudFbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 4; i++) {
            v += a * valueNoise2(p);
            p = rot * p * 2.04 + vec2(13.7, 29.3);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 dirToFrag = normalize(vWorldPosition);
          vec3 dirToSun = normalize(sunPosition);
          float h = dirToFrag.y; // Altitude on sky dome (-1 to +1; horizon = 0.0)
          float sunAlign = max(0.0, dot(dirToFrag, dirToSun));

          // 1. Authentic Earth Airmass Atmospheric Sky Gradient above horizon
          float airmassBlend = 1.0 - exp(-max(h, 0.0) * 5.2);
          vec3 sky = mix(bottomColor, topColor, clamp(airmassBlend, 0.0, 1.0));

          // Crisp yet soft milky Rayleigh atmospheric haze right along Earth's horizon
          float earthHazeBand = exp(-max(h, 0.0) * 26.0) * step(-0.02, h);
          sky = mix(sky, bottomColor * 1.06 + vec3(0.03, 0.035, 0.045) * (1.0 - starsIntensity), earthHazeBand * 0.45);

          // 2. Multi-Octave fBM Backlit Cloud Deck driven continuously by uWeatherCloudCover & uWindVec
          if (h > 0.008) {
            float cloudCover = clamp(uWeatherCloudCover, 0.0, 1.0);
            vec2 cloudUv = (dirToFrag.xz / (h + 0.16)) * 1.05 + uWindVec * time;
            float baseNoise = cloudFbm(cloudUv * 1.65);
            float detailNoise = cloudFbm(cloudUv * 4.2 - uWindVec * (time * 0.45));
            float n = mix(baseNoise, detailNoise, 0.28);

            float thresholdLow = mix(0.74, 0.12, cloudCover);
            float thresholdHigh = mix(0.95, 0.52, cloudCover);
            float cloudMask = smoothstep(thresholdLow, thresholdHigh, n) * smoothstep(0.008, 0.11, h);

            // Optical thickness & silver lining around Sun
            float opticalDepth = smoothstep(thresholdLow, thresholdHigh + 0.22, n);
            float silverLining = pow(sunAlign, 8.0) * (1.0 - opticalDepth * 0.68);
            float sunWarmth = clamp(dirToSun.y * 2.5 + 0.35, 0.0, 1.0);

            vec3 vcCloudTint = mix(vec3(1.0, 0.66, 0.78), vec3(1.0, 0.94, 0.82), clamp(dirToSun.y * 2.2, 0.0, 1.0));
            vec3 brightCumulus = mix(vec3(0.92, 0.94, 0.98), sunHorizonGlowColor, (1.0 - sunWarmth) * 0.42);
            vec3 stormUnderbelly = mix(vec3(0.32, 0.36, 0.44), vec3(0.16, 0.19, 0.25), smoothstep(0.6, 1.0, cloudCover));
            vec3 cloudBody = mix(brightCumulus, stormUnderbelly, clamp(opticalDepth * 0.75 + cloudCover * 0.55 - 0.25, 0.0, 1.0));
            cloudBody *= (0.18 + 0.82 * sunWarmth);
            cloudBody += sunHorizonGlowColor * (silverLining * 0.75 * sunWarmth * (1.0 - starsIntensity * 0.9));

            // Internal cloud sheet lightning glow
            cloudBody += vec3(0.72, 0.84, 1.0) * (uLightningFlash * (0.45 + 0.55 * (1.0 - opticalDepth)));

            vec3 cloudColReal = mix(bottomColor * 1.08, cloudBody, 0.86);
            vec3 cloudCol = mix(cloudColReal, vcCloudTint * (0.45 + 0.55 * sunWarmth), viceCityMix * 0.58);
            float cloudAlpha = cloudMask * mix(0.18, 0.96, cloudCover) * (1.0 - starsIntensity * (0.82 - uLightningFlash * 0.45));
            sky = mix(sky, cloudCol, clamp(cloudAlpha, 0.0, 0.98));
          }

          // 3. Horizon Forward Scattering (Mie Scattering along Sun's Azimuth)
          vec2 fragH = normalize(dirToFrag.xz + 0.00001);
          vec2 sunH = normalize(dirToSun.xz + 0.00001);
          float azimAlignment = dot(fragH, sunH);
          float horizonEnvelope = exp(-abs(h) * 16.0);

          float forwardScatter = pow(max(0.0, azimAlignment), 3.2) * horizonEnvelope;
          vec3 horizonGlow = sunHorizonGlowColor * (forwardScatter * sunHorizonIntensity * 1.75);

          // 3b. GTA Vice City 1986 Miami Pastel Pink & Coral Horizon Accents
          if (viceCityMix > 0.001 && h >= -0.02) {
            float daylightVis = 1.0 - starsIntensity * 0.85;
            float pinkBand = exp(-max(h, 0.0) * 10.5) * step(-0.02, h);
            vec3 pastelCoral = mix(vec3(1.0, 0.48, 0.66), vec3(1.0, 0.68, 0.52), max(0.0, azimAlignment));
            sky = mix(sky, pastelCoral, pinkBand * 0.36 * viceCityMix * daylightVis);
          }

          // 4. Belt of Venus & Earth's Shadow (Anti-Solar Horizon phenomenon)
          if (beltOfVenusIntensity > 0.001 && h >= -0.02) {
            float antiSolarFactor = pow(max(0.0, -azimAlignment), 2.5);
            float venusBand = smoothstep(0.005, 0.075, h) * smoothstep(0.24, 0.075, h);
            vec3 venusColor = vec3(0.92, 0.46, 0.60);
            float shadowBand = smoothstep(0.05, 0.0, h);
            vec3 shadowColor = vec3(0.04, 0.06, 0.14);
            sky += (venusColor * venusBand * 1.2 + shadowColor * shadowBand * 0.85) * antiSolarFactor * beltOfVenusIntensity;
          }

          // 5. Solar Glare / Corona
          float sunDot = max(0.0, dot(dirToSun, dirToFrag));
          if (dirToSun.y > -0.15 && h >= -0.02) {
            float sunCorona = pow(sunDot, 64.0) * 0.72 + pow(sunDot, 512.0) * 1.55;
            vec3 coronaTint = mix(sunHorizonGlowColor, vec3(1.0, 0.84, 0.45), viceCityMix * 0.65);
            sky += coronaTint * sunCorona * clamp(dirToSun.y + 0.2, 0.0, 1.0) * (1.0 + viceCityMix * 0.35);
          }

          // 6. Procedural Starfield (strictly above Earth's horizon line h > 0.008)
          if (starsIntensity > 0.005 && h > 0.008) {
            vec3 starCoord = dirToFrag * 230.0;
            vec3 gridId = floor(starCoord);
            float starRandom = hash3(gridId);

            if (starRandom > 0.982) {
              vec3 starPosInCell = fract(starCoord) - 0.5;
              float distToCenter = length(starPosInCell);
              float starCore = smoothstep(0.35, 0.0, distToCenter);
              float twinkle = 0.75 + 0.25 * sin(time * 3.2 + starRandom * 62.83);
              float horizonExtinction = smoothstep(0.01, 0.18, h);
              vec3 starTint = mix(vec3(1.0, 0.88, 0.78), vec3(0.82, 0.92, 1.0), fract(starRandom * 19.3));
              float starBrightness = starCore * twinkle * horizonExtinction * starsIntensity;
              sky += starTint * starBrightness * 1.4;
            }
          }

          // 7. Below true Earth horizon (h < 0): blend smoothly into deep Earth horizon backdrop
          vec3 finalSky = sky + horizonGlow;
          if (h < 0.0) {
            vec3 lowerEarth = mix(bottomColor * 0.55, bottomColor * 0.18, clamp(-h * 8.0, 0.0, 1.0));
            float belowMix = smoothstep(0.0, -0.035, h);
            finalSky = mix(finalSky, lowerEarth, belowMix);
          }

          gl_FragColor = vec4(finalSky, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.frustumCulled = false;
    landscapeGroup.add(skyMesh);
    skyMeshRef.current = skyMesh;
    skyMaterialRef.current = skyMat;

    // Vector Ray Beam from Sun
    const beamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 20, 0)
    ]);
    const beamMat = new THREE.LineDashedMaterial({
      color: 0xf59e0b,
      dashSize: 0.5,
      gapSize: 0.25,
      linewidth: 2,
    });
    const beamLine = new THREE.Line(beamGeo, beamMat);
    beamLine.computeLineDistances();
    landscapeGroup.add(beamLine);
    sunBeamLineRef.current = beamLine;

    // 3D Dynamic Weather Precipitation System:
    // (A) Soft Radial Sprites for Snow, Hail & Blowing Sand/Dust (1,600 particles)
    const particleSpriteCanvas = document.createElement('canvas');
    particleSpriteCanvas.width = 32;
    particleSpriteCanvas.height = 32;
    const pCtx = particleSpriteCanvas.getContext('2d')!;
    const pRadGrad = pCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
    pRadGrad.addColorStop(0.0, 'rgba(255,255,255,1)');
    pRadGrad.addColorStop(0.45, 'rgba(255,255,255,0.72)');
    pRadGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
    pCtx.fillStyle = pRadGrad;
    pCtx.fillRect(0, 0, 32, 32);
    const particleSpriteTex = new THREE.CanvasTexture(particleSpriteCanvas);

    const pCount = 1600;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 90;
      pPos[i * 3 + 1] = Math.random() * 44;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const weatherMat = new THREE.PointsMaterial({
      color: 0xffffff,
      map: particleSpriteTex,
      size: 0.34,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      alphaTest: 0.02,
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.visible = false;
    weatherPoints.frustumCulled = false;
    landscapeGroup.add(weatherPoints);
    weatherParticlesRef.current = weatherPoints;

    // (B) Wind-Driven Slanted Rain Streaks for Drizzle, Rain, Heavy Rain & Thunderstorm (1,100 streaks)
    const rainCount = 1100;
    const rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 84;
      const ry = Math.random() * 42;
      const rz = (Math.random() - 0.5) * 84;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx;
      rainPos[i * 6 + 4] = ry - 0.95;
      rainPos[i * 6 + 5] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    rainLines.frustumCulled = false;
    landscapeGroup.add(rainLines);
    rainLinesRef.current = rainLines;

    // 3D Spectral Rainbow Arc (visible during 'rainbow' weather opposite to the Sun)
    const rainbowGeo = new THREE.TorusGeometry(220, 4.5, 12, 64, Math.PI);
    const rainbowCanvas = document.createElement('canvas');
    rainbowCanvas.width = 64;
    rainbowCanvas.height = 1;
    const rctx = rainbowCanvas.getContext('2d')!;
    const rGrad = rctx.createLinearGradient(0, 0, 64, 0);
    rGrad.addColorStop(0.0, '#7c3aed');
    rGrad.addColorStop(0.2, '#2563eb');
    rGrad.addColorStop(0.4, '#06b6d4');
    rGrad.addColorStop(0.6, '#22c55e');
    rGrad.addColorStop(0.8, '#eab308');
    rGrad.addColorStop(1.0, '#ef4444');
    rctx.fillStyle = rGrad;
    rctx.fillRect(0, 0, 64, 1);
    const rainbowTex = new THREE.CanvasTexture(rainbowCanvas);
    rainbowTex.colorSpace = THREE.SRGBColorSpace;
    const rainbowMat = new THREE.MeshBasicMaterial({
      map: rainbowTex,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });
    const rainbowMesh = new THREE.Mesh(rainbowGeo, rainbowMat);
    rainbowMesh.visible = false;
    landscapeGroup.add(rainbowMesh);
    rainbowMeshRef.current = rainbowMesh;

    scene.add(landscapeGroup);

    // ==========================================
    // BUILD 2: 3D REAL EARTH GLOBE VIEW (Natural Earth 1:50m + Blue Marble + Night Lights)
    // ==========================================
    const globeGroup = new THREE.Group();
    globeGroup.name = 'globeGroup';
    globeGroup.visible = false;

    const realEarthHandle = buildRealEarthGlobe(globeGroup, renderer.capabilities.getMaxAnisotropy());
    realEarthHandleRef.current = realEarthHandle;
    earthMeshRef.current = realEarthHandle.earthMesh;

    // Observer Location Beacon (+Z points inward via lookAt(0,0,0), so -Z points strictly outward normal)
    const obsPinGroup = new THREE.Group();
    const obsRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.11, 0.175, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    obsPinGroup.add(obsRingMesh);

    const obsStemMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.44, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.7, roughness: 0.25 })
    );
    obsStemMesh.rotation.x = Math.PI / 2;
    obsStemMesh.position.z = -0.22;
    obsPinGroup.add(obsStemMesh);

    const obsHeadMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 20, 20),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: new THREE.Color(0xef4444),
        emissiveIntensity: 0.95,
        metalness: 0.3,
        roughness: 0.2,
      })
    );
    obsHeadMesh.position.z = -0.45;
    obsPinGroup.add(obsHeadMesh);
    observerPinRef.current = obsPinGroup;
    globeGroup.add(obsPinGroup);

    // Subsolar Zenith Beacon (perpendicular surface solar target + golden sphere)
    const subPinGroup = new THREE.Group();
    const subRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.13, 0.21, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    subPinGroup.add(subRingMesh);

    const subPinMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 20, 20),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: new THREE.Color(0xfbbf24),
        emissiveIntensity: 1.35,
        metalness: 0.4,
        roughness: 0.15,
      })
    );
    subPinMesh.position.z = -0.16;
    subPinGroup.add(subPinMesh);
    subsolarPinRef.current = subPinGroup;
    globeGroup.add(subPinGroup);

    globeGroupRef.current = globeGroup;
    scene.add(globeGroup);

    // Pre-allocated scratch vectors for Modo Pessoa, Drone Camera, Raycaster & Cidade Real Vehicles
    const _fwd = new THREE.Vector3();
    const _right = new THREE.Vector3();
    const _move = new THREE.Vector3();
    const _chaseTarget = new THREE.Vector3();
    const _tvCamPos = new THREE.Vector3();
    const _tvCamTarget = new THREE.Vector3();
    const _raycaster = new THREE.Raycaster();
    const _pointerNdc = new THREE.Vector2();
    let tvRenderFrameCounter = 0;
    let quadCamCursor = 0;
    let quadCamSeedMask = 0b1111;
    let quadHasAllFourOnce = false;
    let lastQuadCivilMs = NaN;
    let wasQuadPowered = false;
    let wasInInteriorQuadPass = false;

    const collidesWithObstacles = (x: number, z: number, obstacles: CityObstacleBox[], r: number) => {
      for (let i = 0; i < obstacles.length; i++) {
        const b = obstacles[i];
        if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) {
          return true;
        }
      }
      return false;
    };

    const collidesWithRealBuildings = (
      x: number,
      z: number,
      buildings: RealCityBuilding[],
      currentFootY: number,
      r: number
    ) => {
      const h = realCityHandleRef.current;
      for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) {
          const topY = (h ? h.terrainHeightAt(b.cx, b.cz) : 0) + b.height;
          if (topY > currentFootY + 0.9) return true;
        }
      }
      return false;
    };

    const findRooftopAt = (
      x: number,
      z: number,
      buildings: RealCityBuilding[],
      maxY: number
    ): (RealCityBuilding & { worldTopY: number }) | null => {
      const h = realCityHandleRef.current;
      let highest: (RealCityBuilding & { worldTopY: number }) | null = null;
      for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        if (
          x >= b.minX + 0.15 &&
          x <= b.maxX - 0.15 &&
          z >= b.minZ + 0.15 &&
          z <= b.maxZ - 0.15
        ) {
          const worldTopY = (h ? h.terrainHeightAt(b.cx, b.cz) : 0) + b.height;
          if (worldTopY <= maxY + 1.5 && (!highest || worldTopY > highest.worldTopY)) {
            highest = { ...b, worldTopY };
          }
        }
      }
      return highest;
    };

    const findNearestBuilding = (
      x: number,
      z: number,
      buildings: RealCityBuilding[]
    ): { building: RealCityBuilding | null; dist: number } => {
      let best: RealCityBuilding | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        const d = Math.hypot(b.cx - x, b.cz - z);
        if (d < bestDist) {
          bestDist = d;
          best = b;
        }
      }
      return { building: best, dist: bestDist };
    };

    const climbOntoBuilding = (b: RealCityBuilding) => {
      const baseY = realCityHandleRef.current
        ? realCityHandleRef.current.terrainHeightAt(b.cx, b.cz)
        : 0;
      const topY = baseY + b.height;
      personStateRef.current.pos.set(b.cx, topY + 1.72, b.cz);
      personStateRef.current.floorY = topY;
      personStateRef.current.onBuildingName = b.name || 'Prédio';
    };

    const getActiveSceneEnterables = (): {
      buildings: EnterableBuildingTarget[];
      meshes: THREE.Object3D[];
    } => {
      const theme = sceneThemeRef.current;
      if (theme === 'default') {
        return {
          buildings: defaultEnterableBuildingsRef.current,
          meshes: defaultEnterableMeshesRef.current,
        };
      }
      if (theme === 'city_cars' && cityCarsHandleRef.current) {
        return {
          buildings: cityCarsHandleRef.current.enterableBuildings ?? [],
          meshes: cityCarsHandleRef.current.enterableMeshes ?? [],
        };
      }
      if (theme === 'city_people' && cityPeopleHandleRef.current) {
        return {
          buildings: cityPeopleHandleRef.current.enterableBuildings ?? [],
          meshes: cityPeopleHandleRef.current.enterableMeshes ?? [],
        };
      }
      if (theme === 'farm' && farmHandleRef.current) {
        return {
          buildings: farmHandleRef.current.enterableBuildings ?? [],
          meshes: farmHandleRef.current.enterableMeshes ?? [],
        };
      }
      if (theme === 'geo_local' && geoLocalHandleRef.current) {
        return {
          buildings: geoLocalHandleRef.current.enterableBuildings ?? [],
          meshes: geoLocalHandleRef.current.enterableMeshes ?? [],
        };
      }
      if (theme === 'solar_time' && solarTimeHandleRef.current) {
        return {
          buildings: solarTimeHandleRef.current.enterableBuildings ?? [],
          meshes: solarTimeHandleRef.current.enterableMeshes ?? [],
        };
      }
      if (theme === 'stonehenge' && stonehengeHandleRef.current) {
        return {
          buildings: stonehengeHandleRef.current.enterableBuildings ?? [],
          meshes: stonehengeHandleRef.current.enterableMeshes ?? [],
        };
      }
      if (theme === 'city_real' && realCityHandleRef.current) {
        return {
          buildings: realCityHandleRef.current.enterableBuildings ?? [],
          meshes: realCityHandleRef.current.enterableMeshes ?? [],
        };
      }
      return { buildings: [], meshes: [] };
    };

    const requestEnterBuilding = (target: EnterableBuildingTarget) => {
      onChangeEnteredBuildingRef.current?.(target);
    };

    const requestExitBuilding = () => {
      onChangeEnteredBuildingRef.current?.(null);
    };

    // Keyboard & Pointer drag / Click-to-Enter / Big Ben Interior Walk & Modo Tocável
    let activeDragPointerId: number | null = null;
    let orbitClickPointerId: number | null = null;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    const _dialWorldPos = new THREE.Vector3();
    let activeBigBenDrag: {
      pointerId: number;
      meta: BigBenInteractiveMeta;
      lastAngle: number;
      lastX: number;
      accumMinutes: number;
      usedOrbit: boolean;
      dialScreenX: number;
      dialScreenY: number;
    } | null = null;

    const isInBigBenInteriorNow = () =>
      viewModeRef.current === 'landscape' && bigBenInteriorViewRef.current !== 'none';
    const isInGenericBuildingInteriorNow = () =>
      viewModeRef.current === 'landscape' &&
      bigBenInteriorViewRef.current === 'none' &&
      Boolean(buildingInteriorHandleRef.current);
    const isInteriorWalkNow = () =>
      (isInBigBenInteriorNow() && bigBenWalkModeRef.current) || isInGenericBuildingInteriorNow();

    const getDialScreenCenter = (): { sx: number; sy: number } => {
      const rect = domEl.getBoundingClientRect();
      if (!bigBenInteriorHandleRef.current || !cameraRef.current) {
        return { sx: rect.left + rect.width * 0.5, sy: rect.top + rect.height * 0.5 };
      }
      bigBenInteriorHandleRef.current.pilotDialFace.getWorldPosition(_dialWorldPos);
      _dialWorldPos.project(cameraRef.current);
      return {
        sx: rect.left + (_dialWorldPos.x * 0.5 + 0.5) * rect.width,
        sy: rect.top + (-_dialWorldPos.y * 0.5 + 0.5) * rect.height,
      };
    };

    const setBigBenHoverUI = (meta: BigBenInteractiveMeta | null) => {
      bigBenInteriorHandleRef.current?.setHighlightedInteractive(meta);
      domEl.style.cursor = meta ? 'pointer' : '';
      const nextLabel = meta ? meta.labelPt : null;
      if (lastHoveredBigBenLabelRef.current !== nextLabel) {
        lastHoveredBigBenLabelRef.current = nextLabel;
        setHoveredBigBenLabel(nextLabel);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // KeyG enters nearest house/building across ALL 8 scenarios, or exits when inside!
      if (
        e.code === 'KeyG' &&
        viewModeRef.current === 'landscape' &&
        !isInBigBenInteriorNow()
      ) {
        if (isInGenericBuildingInteriorNow()) {
          requestExitBuilding();
        } else if (nearestEnterableRef.current) {
          requestEnterBuilding(nearestEnterableRef.current.target);
        } else {
          const enterables = getActiveSceneEnterables();
          if (enterables.buildings.length > 0) {
            requestEnterBuilding(enterables.buildings[0]);
          }
        }
        e.preventDefault();
        return;
      }

      if (e.code === 'Escape' && isInGenericBuildingInteriorNow()) {
        requestExitBuilding();
        e.preventDefault();
        return;
      }

      if (!isPersonModeRef.current && !isDroneCamModeRef.current && !isInteriorWalkNow()) return;
      keysPressedRef.current[e.code] = true;

      // Instant climb / descend hotkeys in Cidade Real walk mode
      if (
        !isInBigBenInteriorNow() &&
        !isInGenericBuildingInteriorNow() &&
        isPersonModeRef.current &&
        sceneThemeRef.current === 'city_real' &&
        realCityVehicleModeRef.current === 'walk' &&
        realCityHandleRef.current
      ) {
        if (e.code === 'KeyR') {
          const { building } = findNearestBuilding(
            personStateRef.current.pos.x,
            personStateRef.current.pos.z,
            realCityHandleRef.current.buildings
          );
          if (building) climbOntoBuilding(building);
        } else if (e.code === 'KeyF') {
          const sx = realCityHandleRef.current.data.spawnPoint[0];
          const sz = realCityHandleRef.current.data.spawnPoint[1];
          personStateRef.current.floorY = 0;
          personStateRef.current.onBuildingName = null;
          personStateRef.current.pos.set(sx, 1.72, sz);
        }
      }

      if (e.code === 'Space') {
        const ps = personStateRef.current;
        const eyeH = isInteriorWalkNow() ? 1.68 : 1.72;
        const baseEyeY = ps.floorY + eyeH;
        if (Math.abs(ps.pos.y - baseEyeY) < 0.09) {
          ps.velocityY = isInteriorWalkNow() ? 5.4 : 6.8;
        }
      }

      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = false;
    };

    const handleWindowBlur = () => {
      keysPressedRef.current = {};
      activeDragPointerId = null;
      orbitClickPointerId = null;
      if (activeBigBenDrag) {
        if (activeBigBenDrag.usedOrbit && controlsRef.current && !bigBenWalkModeRef.current) {
          controlsRef.current.enabled = true;
        }
        activeBigBenDrag = null;
      }
    };

    const domEl = renderer.domElement;
    const handlePointerDown = (e: PointerEvent) => {
      const inInterior = isInBigBenInteriorNow();
      if (!isPersonModeRef.current && !isDroneCamModeRef.current && !inInterior && !isInGenericBuildingInteriorNow()) {
        // Track lightweight click intent in orbit mode so users can click any house/building directly
        if (viewModeRef.current === 'landscape') {
          orbitClickPointerId = e.pointerId;
          pointerDownX = e.clientX;
          pointerDownY = e.clientY;
        }
        return;
      }

      // Modo Tocável inside Interno Big Ben: raycast interactive parts first
      if (
        inInterior &&
        bigBenInteractionModeRef.current === 'tocavel' &&
        bigBenInteriorHandleRef.current &&
        cameraRef.current &&
        !activeBigBenDrag
      ) {
        const rect = domEl.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointerNdc, cameraRef.current);
        const hits = _raycaster.intersectObjects(bigBenInteriorHandleRef.current.interactiveMeshes, true);
        const hitMeta = hits.find((h) => h.object.userData?.bigBenInteractive)?.object.userData
          ?.bigBenInteractive as BigBenInteractiveMeta | undefined;
        if (hitMeta) {
          const usedOrbit = Boolean(controlsRef.current?.enabled);
          if (controlsRef.current) controlsRef.current.enabled = false;
          const { sx, sy } = getDialScreenCenter();
          pointerDownX = e.clientX;
          pointerDownY = e.clientY;
          activeBigBenDrag = {
            pointerId: e.pointerId,
            meta: hitMeta,
            lastAngle: Math.atan2(e.clientY - sy, e.clientX - sx),
            lastX: e.clientX,
            accumMinutes: 0,
            usedOrbit,
            dialScreenX: sx,
            dialScreenY: sy,
          };
          setBigBenHoverUI(hitMeta);
          try {
            domEl.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
          return;
        }
      }

      if (!isPersonModeRef.current && !isDroneCamModeRef.current && !isInteriorWalkNow()) return;
      if (activeDragPointerId !== null) return;
      activeDragPointerId = e.pointerId;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      try {
        domEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (activeBigBenDrag && activeBigBenDrag.pointerId === e.pointerId) {
        const { meta } = activeBigBenDrag;
        if (meta.kind === 'clock_hands') {
          const { sx, sy } = getDialScreenCenter();
          activeBigBenDrag.dialScreenX = sx;
          activeBigBenDrag.dialScreenY = sy;
          const rCenter = Math.hypot(e.clientX - sx, e.clientY - sy);
          if (rCenter >= 8) {
            const ang = Math.atan2(e.clientY - sy, e.clientX - sx);
            let dAngle = ang - activeBigBenDrag.lastAngle;
            while (dAngle > Math.PI) dAngle -= Math.PI * 2;
            while (dAngle < -Math.PI) dAngle += Math.PI * 2;
            activeBigBenDrag.lastAngle = ang;
            const deltaMin = (dAngle / (Math.PI * 2)) * 60;
            if (Math.abs(deltaMin) > 0.02) {
              activeBigBenDrag.accumMinutes += deltaMin;
              onBigBenAdjustTimeMsRef.current?.(Math.round(deltaMin * 60_000));
            }
          }
        } else if (meta.kind === 'going_gear') {
          const dx = e.clientX - activeBigBenDrag.lastX;
          activeBigBenDrag.lastX = e.clientX;
          const deltaMin = dx * 0.25;
          if (Math.abs(deltaMin) > 0.02) {
            activeBigBenDrag.accumMinutes += deltaMin;
            onBigBenAdjustTimeMsRef.current?.(Math.round(deltaMin * 60_000));
          }
        }
        return;
      }

      if (isInBigBenInteriorNow() && activeDragPointerId === null) {
        if (
          bigBenInteractionModeRef.current === 'tocavel' &&
          bigBenInteriorHandleRef.current &&
          cameraRef.current
        ) {
          const rect = domEl.getBoundingClientRect();
          _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          _raycaster.setFromCamera(_pointerNdc, cameraRef.current);
          const hits = _raycaster.intersectObjects(bigBenInteriorHandleRef.current.interactiveMeshes, true);
          const hitMeta =
            (hits.find((h) => h.object.userData?.bigBenInteractive)?.object.userData
              ?.bigBenInteractive as BigBenInteractiveMeta | undefined) ?? null;
          setBigBenHoverUI(hitMeta);
        } else if (lastHoveredBigBenLabelRef.current !== null) {
          setBigBenHoverUI(null);
        }
      }

      const lookEnabled =
        isPersonModeRef.current || isDroneCamModeRef.current || isInteriorWalkNow();
      if (!lookEnabled || activeDragPointerId !== e.pointerId) return;
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;

      const sensitivity = e.pointerType === 'touch' ? 0.0055 : 0.0042;
      if (isDroneCamModeRef.current) {
        droneCamStateRef.current.yaw -= dx * sensitivity;
        droneCamStateRef.current.pitch = Math.max(
          -1.48,
          Math.min(1.42, droneCamStateRef.current.pitch - dy * sensitivity)
        );
      } else if (
        !isInBigBenInteriorNow() &&
        sceneThemeRef.current === 'city_real' &&
        realCityVehicleModeRef.current !== 'walk'
      ) {
        vehicleStateRef.current.chaseYawOffset -= dx * sensitivity;
        vehicleStateRef.current.chasePitchOffset = Math.max(
          0.02,
          Math.min(1.05, vehicleStateRef.current.chasePitchOffset + dy * sensitivity)
        );
      } else {
        personStateRef.current.yaw -= dx * sensitivity;
        personStateRef.current.pitch = Math.max(
          -1.38,
          Math.min(1.38, personStateRef.current.pitch - dy * sensitivity)
        );
      }
    };

    const handlePointerUpOrCancel = (e: PointerEvent) => {
      if (activeBigBenDrag && activeBigBenDrag.pointerId === e.pointerId) {
        const drag = activeBigBenDrag;
        activeBigBenDrag = null;
        if (drag.usedOrbit && controlsRef.current && !bigBenWalkModeRef.current) {
          controlsRef.current.enabled = true;
        }
        const dragDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        if (dragDist < 6 && e.type === 'pointerup') {
          const { meta } = drag;
          if (meta.kind === 'bell' && meta.bellId !== undefined) {
            bigBenAudioRef.current?.unlock();
            bigBenChimeTrackerRef.current.triggerManualStrike(meta.bellId, performance.now());
            bigBenAudioRef.current?.strikeBell(meta.bellId, 1.0);
            onBigBenNotifyRef.current?.(`🔔 ${meta.labelPt}`);
          } else if (meta.kind === 'clock_hands') {
            const deltaMin = e.clientX >= drag.dialScreenX ? 5 : -5;
            onBigBenAdjustTimeMsRef.current?.(
              deltaMin * 60_000,
              `✋ Mostrador ajustado (${deltaMin > 0 ? '+5 min' : '-5 min'})`
            );
          } else if (meta.kind === 'going_gear' || meta.kind === 'escapement_pendulum') {
            onBigBenAdjustTimeMsRef.current?.(
              60_000,
              '⚙️ Mecanismo de marcha/escape: +1 min'
            );
          } else if (meta.kind === 'quarter_train') {
            const d = localCivilDateRef.current;
            const secOfHour =
              d.getUTCMinutes() * 60 + d.getUTCSeconds() + d.getUTCMilliseconds() / 1000;
            const nyMode = bigBenNewYearConfigModeRef.current;
            const nyActive =
              nyMode === 'forcar_ano_novo'
                ? true
                : nyMode === 'desativado'
                  ? false
                  : isBigBenNewYearSpecialWindow(d.getTime());
            const q4PreSec = nyActive ? 59 * 60 + 25 : 59 * 60 + 34;
            const targets = [14 * 60 + 58, 29 * 60 + 58, 44 * 60 + 58, q4PreSec];
            let nextTarget = targets.find((t) => t > secOfHour + 3);
            if (nextTarget === undefined) nextTarget = 3600 + 14 * 60 + 58;
            const deltaMs = Math.round((nextTarget - secOfHour) * 1000);
            onBigBenAdjustTimeMsRef.current?.(
              deltaMs,
              '🎶 Trem dos Quartos: saltando para o próximo Westminster Chime!'
            );
          } else if (meta.kind === 'hour_train') {
            const d = localCivilDateRef.current;
            const secOfHour =
              d.getUTCMinutes() * 60 + d.getUTCSeconds() + d.getUTCMilliseconds() / 1000;
            const targetSec = secOfHour < 3594 ? 3597 : 3600 + 3597;
            const deltaMs = Math.round((targetSec - secOfHour) * 1000);
            onBigBenAdjustTimeMsRef.current?.(
              deltaMs,
              '🕰️ Trem das Horas: avançado para :59:57 (badalada da hora cheia)'
            );
          } else if (meta.kind === 'maint_clutch') {
            onBigBenAdjustTimeMsRef.current?.(
              3_600_000,
              '🔧 Embreagem de Fuso: +1 hora aplicada ao relógio!'
            );
          } else if (meta.kind === 'penny_corrector') {
            onCorrectBigBenErrorRef.current?.();
          }
        } else if (Math.abs(drag.accumMinutes) >= 0.25) {
          const rounded = Math.round(drag.accumMinutes);
          const sign = rounded >= 0 ? '+' : '';
          onBigBenNotifyRef.current?.(
            `✋ Hora ajustada manualmente (${sign}${rounded} min nas 4 faces)`
          );
        }
        try {
          if (domEl.hasPointerCapture(e.pointerId)) {
            domEl.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
        return;
      }

      if (orbitClickPointerId === e.pointerId) {
        const orbitDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        orbitClickPointerId = null;
        if (
          orbitDist < 6 &&
          e.type === 'pointerup' &&
          viewModeRef.current === 'landscape' &&
          !isInBigBenInteriorNow() &&
          !isInGenericBuildingInteriorNow() &&
          cameraRef.current
        ) {
          const enterables = getActiveSceneEnterables();
          if (enterables.meshes.length > 0 && enterables.buildings.length > 0) {
            const rect = domEl.getBoundingClientRect();
            _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            _raycaster.setFromCamera(_pointerNdc, cameraRef.current);
            const hits = _raycaster.intersectObjects(enterables.meshes, false);
            if (hits.length > 0) {
              const hitId = hits[0].object.userData?.enterableBuildingId;
              const target = enterables.buildings.find((b) => b.id === hitId);
              if (target) requestEnterBuilding(target);
            }
          }
        }
        return;
      }

      if (activeDragPointerId === e.pointerId) {
        const dragDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        // Short click/tap on 3D Globe -> Move observer coordinates without changing UTC timezone!
        if (
          dragDist < 6 &&
          e.type === 'pointerup' &&
          viewModeRef.current === 'globe' &&
          earthMeshRef.current &&
          cameraRef.current
        ) {
          const rect = domEl.getBoundingClientRect();
          _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          _raycaster.setFromCamera(_pointerNdc, cameraRef.current);
          const globeHits = _raycaster.intersectObject(earthMeshRef.current, false);
          if (globeHits.length > 0 && globeHits[0].uv) {
            const rawLat = globeHits[0].uv.y * 180 - 90;
            const rawLon = globeHits[0].uv.x * 360 - 180;
            const lat = Number(Math.max(-85, Math.min(85, rawLat)).toFixed(4));
            const lon = Number(Math.max(-180, Math.min(180, rawLon)).toFixed(4));
            onSelectCoordinatesRef.current?.(lat, lon);
          }
        }

        // Short click/tap on building in Cidade Real walk mode -> Enter Interior or Climb Rooftop!
        if (
          dragDist < 6 &&
          e.type === 'pointerup' &&
          viewModeRef.current === 'landscape' &&
          !isInBigBenInteriorNow() &&
          !isInGenericBuildingInteriorNow() &&
          cameraRef.current
        ) {
          if (
            sceneThemeRef.current === 'city_real' &&
            realCityVehicleModeRef.current === 'walk' &&
            realCityBuildingClickActionRef.current === 'rooftop' &&
            realCityHandleRef.current
          ) {
            const rect = domEl.getBoundingClientRect();
            _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            _raycaster.setFromCamera(_pointerNdc, cameraRef.current);
            const hits = _raycaster.intersectObjects(realCityHandleRef.current.buildingMeshes, false);
            if (hits.length > 0) {
              const hitId = hits[0].object.userData?.realBuildingId;
              const targetB = realCityHandleRef.current.buildings.find((b) => b.id === hitId);
              if (targetB) {
                climbOntoBuilding(targetB);
              }
            }
          } else if (!(sceneThemeRef.current === 'city_real' && realCityVehicleModeRef.current === 'plane')) {
            const enterables = getActiveSceneEnterables();
            if (enterables.meshes.length > 0 && enterables.buildings.length > 0) {
              const rect = domEl.getBoundingClientRect();
              _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
              _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
              _raycaster.setFromCamera(_pointerNdc, cameraRef.current);
              const hits = _raycaster.intersectObjects(enterables.meshes, false);
              if (hits.length > 0) {
                const hitId = hits[0].object.userData?.enterableBuildingId;
                const target = enterables.buildings.find((b) => b.id === hitId);
                if (target) requestEnterBuilding(target);
              }
            }
          }
        }

        activeDragPointerId = null;
        try {
          if (domEl.hasPointerCapture(e.pointerId)) {
            domEl.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('pointerup', handlePointerUpOrCancel);
    domEl.addEventListener('pointercancel', handlePointerUpOrCancel);

    // Loop
    let isMounted = true;
    let lastFrameTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!isMounted) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          animFrameIdRef.current = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          animFrameIdRef.current = window.setTimeout(cb, 80);
        }
      };
      animFrameIdRef.current = window.setTimeout(poll, 5);
    }

    const applySlotSolarState = (res: SolarCalculationResult) => {
      if (!sceneRef.current) return;
      const {
        lightVector3D,
        sunColorHex,
        sunIntensity,
        skyColorHex,
        horizonColorHex,
        sunHorizonGlowColorHex,
        sunHorizonIntensity,
        beltOfVenusIntensity,
        starsIntensity,
        solarAltitudeDeg,
        localCivilTimeDate,
      } = res;

      const sunDist = sceneThemeRef.current === 'city_real' ? 220 : 80;
      if (sunLightRef.current) {
        let tx = 0;
        let tz = 0;
        if (sceneThemeRef.current === 'city_real' && cameraRef.current) {
          tx = Math.round(cameraRef.current.position.x / 12) * 12;
          tz = Math.round(cameraRef.current.position.z / 12) * 12;
        }
        sunLightRef.current.target.position.set(tx, 0, tz);
        sunLightRef.current.target.updateMatrixWorld();
        sunLightRef.current.position.set(
          tx + lightVector3D.x * sunDist,
          lightVector3D.y * sunDist,
          tz + lightVector3D.z * sunDist
        );
        sunLightRef.current.color.set(sunColorHex);
        sunLightRef.current.intensity =
          sunIntensity * (weatherPhysicsRef.current?.sunAttenuation ?? 1);
      }

      if (sunMeshRef.current) {
        const cx = cameraRef.current ? cameraRef.current.position.x : 0;
        const cy = cameraRef.current ? cameraRef.current.position.y : 0;
        const cz = cameraRef.current ? cameraRef.current.position.z : 0;
        sunMeshRef.current.position.set(
          cx + lightVector3D.x * 11000,
          cy + lightVector3D.y * 11000,
          cz + lightVector3D.z * 11000
        );
        sunMeshRef.current.visible = solarAltitudeDeg > -6;
      }

      if (hemiLightRef.current) {
        const isDay = solarAltitudeDeg > 0;
        hemiLightRef.current.color.set(isDay ? 0xffffff : 0x223355);
        hemiLightRef.current.intensity = isDay ? 0.35 : 0.08;
      }

      if (skyMaterialRef.current) {
        skyMaterialRef.current.uniforms.topColor.value.set(skyColorHex);
        skyMaterialRef.current.uniforms.bottomColor.value.set(horizonColorHex);
        skyMaterialRef.current.uniforms.sunHorizonGlowColor.value.set(sunHorizonGlowColorHex);
        skyMaterialRef.current.uniforms.sunPosition.value.set(
          lightVector3D.x,
          Math.max(-0.25, lightVector3D.y),
          lightVector3D.z
        );
        skyMaterialRef.current.uniforms.sunHorizonIntensity.value = sunHorizonIntensity;
        skyMaterialRef.current.uniforms.beltOfVenusIntensity.value = beltOfVenusIntensity;
        skyMaterialRef.current.uniforms.starsIntensity.value = starsIntensity;
      }

      if (realCityHandleRef.current) {
        const elapsedSec = skyMaterialRef.current ? skyMaterialRef.current.uniforms.time.value : 0;
        realCityHandleRef.current.updateRealCityState(
          solarAltitudeDeg,
          elapsedSec,
          0,
          'walk',
          0,
          false,
          undefined,
          localCivilTimeDate,
          undefined,
          undefined,
          undefined,
          0
        );
      }
    };

    function animate() {
      if (!isMounted) return;

      const now = performance.now();
      const rawDelta = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      const deltaSec = Math.min(Math.max(rawDelta, 0.001), isSoftwareGl ? 0.12 : 0.05);

      let realCityCarSpeedRatio = 0;
      let realCityCarBraking = false;
      let liveSpeedKmh = 0;
      let liveAltM = 0;

      // Handle HUD Building Entry / Exit / Floor Jump / Emergency Stairs Commands
      if (externalBuildingActionRef.current?.current?.action) {
        const bAct = externalBuildingActionRef.current.current;
        const actType = bAct.action;
        const actFloor = bAct.floorIndex ?? 0;
        const explicitTarget = bAct.target ?? null;
        bAct.action = null;
        bAct.target = null;

        if (actType === 'enter_nearest') {
          const targetToEnter =
            explicitTarget ||
            nearestEnterableRef.current?.target ||
            getActiveSceneEnterables().buildings[0] ||
            null;
          if (targetToEnter) requestEnterBuilding(targetToEnter);
        } else if (actType === 'exit') {
          requestExitBuilding();
        } else if (actType === 'jump_floor' && buildingInteriorHandleRef.current) {
          const fs = buildingInteriorHandleRef.current.getFloorSpawn(actFloor);
          personStateRef.current.pos.set(fs.x, fs.floorY + 1.68, fs.z);
          personStateRef.current.floorY = fs.floorY;
          personStateRef.current.yaw = fs.yaw;
          personStateRef.current.velocityY = 0;
        } else if (actType === 'emergency_stairs' && buildingInteriorHandleRef.current) {
          const h = buildingInteriorHandleRef.current;
          const curFloorIdx = Math.round(personStateRef.current.floorY / h.floorHeight);
          const es = h.getEmergencyStairSpawn(actFloor !== undefined ? actFloor : curFloorIdx);
          personStateRef.current.pos.set(es.x, es.floorY + 1.68, es.z);
          personStateRef.current.floorY = es.floorY;
          personStateRef.current.yaw = es.yaw;
          personStateRef.current.velocityY = 0;
        }
      }

      if (isInGenericBuildingInteriorNow() && cameraRef.current && buildingInteriorHandleRef.current) {
        const ps = personStateRef.current;
        const keys = keysPressedRef.current;
        const ext = externalPersonMoveRef.current?.current;

        if (keys['KeyQ']) ps.yaw += 1.65 * deltaSec;
        if (keys['KeyE']) ps.yaw -= 1.65 * deltaSec;

        const moveFwd =
          (keys['KeyW'] || keys['ArrowUp'] || ext?.forward ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] || ext?.backward ? 1 : 0);
        const moveStrafe =
          (keys['KeyD'] || keys['ArrowRight'] || ext?.right ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] || ext?.left ? 1 : 0);
        const isBoost = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || ext?.sprint);

        let nextX = ps.pos.x;
        let nextZ = ps.pos.z;
        if (moveFwd !== 0 || moveStrafe !== 0) {
          _fwd.set(-Math.sin(ps.yaw), 0, -Math.cos(ps.yaw));
          _right.set(Math.cos(ps.yaw), 0, -Math.sin(ps.yaw));
          _move
            .set(0, 0, 0)
            .addScaledVector(_fwd, moveFwd)
            .addScaledVector(_right, moveStrafe)
            .normalize();
          const walkSpeed = isBoost ? 5.2 : 3.2;
          nextX += _move.x * walkSpeed * deltaSec;
          nextZ += _move.z * walkSpeed * deltaSec;
        }

        const walkSample = buildingInteriorHandleRef.current.sampleInteriorWalk(
          ps.pos.x,
          ps.floorY,
          ps.pos.z,
          nextX,
          nextZ
        );
        ps.pos.x = walkSample.x;
        ps.pos.z = walkSample.z;
        ps.floorY = walkSample.floorY;

        const targetEyeY = ps.floorY + 1.68;
        if (ps.velocityY !== 0 || ps.pos.y > targetEyeY + 0.02) {
          ps.velocityY = (ps.velocityY || 0) - 18 * deltaSec;
          ps.pos.y += ps.velocityY * deltaSec;
          if (ps.pos.y <= targetEyeY) {
            ps.pos.y = targetEyeY;
            ps.velocityY = 0;
          }
        } else {
          ps.pos.y += (targetEyeY - ps.pos.y) * Math.min(1, deltaSec * 16);
          ps.velocityY = 0;
        }

        const isWalkingNow = moveFwd !== 0 || moveStrafe !== 0;
        const gaitBob = isWalkingNow
          ? Math.sin((skyMaterialRef.current?.uniforms.time.value ?? 0) * (isBoost ? 10.8 : 6.6)) * 0.02
          : 0;
        const intOff = interiorAnchorOffsetRef.current;
        cameraRef.current.position.set(
          intOff.x + ps.pos.x,
          intOff.y + ps.pos.y + gaitBob,
          intOff.z + ps.pos.z
        );
        cameraRef.current.rotation.set(ps.pitch, ps.yaw, 0, 'YXZ');

        const elapsedInt = skyMaterialRef.current?.uniforms.time.value ?? 0;
        const lc = localCivilDateRef.current;
        const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0');
        const camIdxNow = realCityTvCameraIndexRef.current;
        const cityCams = realCityHandleRef.current?.getRealCityTvCameras() ?? [];
        const tvState: TvStudioInteriorState = {
          mode: realCityTvContentModeRef.current,
          cityName: realCityDataRef.current?.cityName || 'Cidade Real',
          tempC: liveWeatherRef.current?.temperatureC ?? 24.5,
          weatherLabel: getWeatherMeta(weatherPhysicsRef.current?.conditionId || liveWeatherRef.current?.conditionId || 'clear').label,
          humidityPct: liveWeatherRef.current?.humidityPct ?? 64,
          windKmh: weatherPhysicsRef.current?.windSpeedKmh ?? 12,
          solarAltitudeDeg: solarAltitudeRef.current,
          moonIllumPct: moonStateRef.current?.illuminationPct ?? 50,
          activeCameraLabel:
            camIdxNow >= 0 && cityCams[camIdxNow]
              ? cityCams[camIdxNow].label
              : 'Estúdio Central · Norte 0°',
          localTimeStr: lc
            ? `${pad2(lc.getUTCHours())}:${pad2(lc.getUTCMinutes())}:${pad2(lc.getUTCSeconds())}`
            : '12:00:00',
          customReport: realCityTvCustomReportRef.current,
        };
        buildingInteriorHandleRef.current.update(solarAltitudeRef.current, elapsedInt, deltaSec, tvState);

        if (walkSample.triggerExitOutside) {
          requestExitBuilding();
        } else if (onBuildingInteriorTelemetryRef.current && now - lastBuildingTelemetryMsRef.current > 120) {
          lastBuildingTelemetryMsRef.current = now;
          onBuildingInteriorTelemetryRef.current(walkSample.telemetry);
        }
      } else if (isDroneCamModeRef.current && cameraRef.current) {
        // DRONE NA CÂMERA (Universal FPV 6-DoF Aerial Camera Mode across all landscape scenarios)
        const dc = droneCamStateRef.current;
        const keys = keysPressedRef.current;
        const ext = externalPersonMoveRef.current?.current;

        if (keys['KeyQ']) dc.yaw += 1.75 * deltaSec;
        if (keys['KeyE']) dc.yaw -= 1.75 * deltaSec;

        const moveFwd =
          (keys['KeyW'] || keys['ArrowUp'] || ext?.forward ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] || ext?.backward ? 1 : 0);
        const moveStrafe =
          (keys['KeyD'] || keys['ArrowRight'] || ext?.right ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] || ext?.left ? 1 : 0);
        const lift =
          (keys['Space'] || ext?.ascend ? 1 : 0) -
          (keys['KeyC'] || keys['ControlLeft'] || ext?.descend ? 1 : 0);
        const isBoost = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || ext?.sprint);

        _fwd.set(-Math.sin(dc.yaw), 0, -Math.cos(dc.yaw));
        _right.set(Math.cos(dc.yaw), 0, -Math.sin(dc.yaw));
        _move.set(0, 0, 0).addScaledVector(_fwd, moveFwd).addScaledVector(_right, moveStrafe);
        if (_move.lengthSq() > 0.001) _move.normalize();

        const targetHorizSpeed = isBoost ? 30 : 14;
        const targetVertSpeed = isBoost ? 18 : 11;
        dc.vel.x += (_move.x * targetHorizSpeed - dc.vel.x) * Math.min(1, deltaSec * 6.5);
        dc.vel.z += (_move.z * targetHorizSpeed - dc.vel.z) * Math.min(1, deltaSec * 6.5);
        dc.vel.y += (lift * targetVertSpeed - dc.vel.y) * Math.min(1, deltaSec * 6.5);

        const maxRadius = sceneThemeRef.current === 'city_real' ? 46000 : 110;
        dc.pos.x = Math.max(-maxRadius, Math.min(maxRadius, dc.pos.x + dc.vel.x * deltaSec));
        dc.pos.z = Math.max(-maxRadius, Math.min(maxRadius, dc.pos.z + dc.vel.z * deltaSec));

        let minDroneCamY = 0.65;
        if (sceneThemeRef.current === 'city_real' && realCityHandleRef.current) {
          const tY = realCityHandleRef.current.terrainHeightAt(dc.pos.x, dc.pos.z);
          const roof = findRooftopAt(dc.pos.x, dc.pos.z, realCityHandleRef.current.buildings, dc.pos.y);
          minDroneCamY = Math.max(tY, roof ? roof.worldTopY : 0) + 0.65;
        }
        dc.pos.y = Math.max(minDroneCamY, Math.min(600, dc.pos.y + dc.vel.y * deltaSec));

        // Subtle realistic gimbal roll bank while strafing
        const targetRoll = -moveStrafe * 0.065;
        dc.roll += (targetRoll - dc.roll) * Math.min(1, deltaSec * 8);

        cameraRef.current.position.copy(dc.pos);
        cameraRef.current.rotation.set(dc.pitch, dc.yaw, dc.roll, 'YXZ');

        if (onDroneTelemetryRef.current && now - lastTelemetryEmitMsRef.current > 100) {
          lastTelemetryEmitMsRef.current = now;
          const headingDeg = (((-dc.yaw * 180) / Math.PI) % 360 + 360) % 360;
          const pitchDeg = (dc.pitch * 180) / Math.PI;
          onDroneTelemetryRef.current({
            altitudeM: Number(dc.pos.y.toFixed(1)),
            speedKmh: Math.round(dc.vel.length() * 3.6),
            headingDeg: Math.round(headingDeg),
            pitchDeg: Math.round(pitchDeg),
          });
        }
      } else if (isPersonModeRef.current && cameraRef.current) {
        const ps = personStateRef.current;
        const vs = vehicleStateRef.current;
        const keys = keysPressedRef.current;
        const ext = externalPersonMoveRef.current?.current;
        const isRealCity = sceneThemeRef.current === 'city_real' && Boolean(realCityHandleRef.current);
        const vMode = isRealCity ? realCityVehicleModeRef.current : 'walk';

        // Handle pending rooftop climb/descend button action from HUD
        if (isRealCity && externalRealCityActionRef.current?.current?.action && realCityHandleRef.current) {
          const reqAction = externalRealCityActionRef.current.current.action;
          externalRealCityActionRef.current.current.action = null;
          if (reqAction === 'climb_nearest') {
            const { building } = findNearestBuilding(ps.pos.x, ps.pos.z, realCityHandleRef.current.buildings);
            if (building) climbOntoBuilding(building);
          } else if (reqAction === 'descend') {
            const [sx, sz] = realCityHandleRef.current.data.spawnPoint;
            ps.floorY = 0;
            ps.onBuildingName = null;
            ps.pos.set(sx, 1.72, sz);
          }
        }

        const moveFwd =
          (keys['KeyW'] || keys['ArrowUp'] || ext?.forward ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] || ext?.backward ? 1 : 0);
        const moveStrafe =
          (keys['KeyD'] || keys['ArrowRight'] || ext?.right ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] || ext?.left ? 1 : 0);
        const isBoost = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || ext?.sprint);

        if (vMode === 'walk') {
          if (keys['KeyQ']) ps.yaw += 1.65 * deltaSec;
          if (keys['KeyE']) ps.yaw -= 1.65 * deltaSec;

          if (moveFwd !== 0 || moveStrafe !== 0) {
            _fwd.set(-Math.sin(ps.yaw), 0, -Math.cos(ps.yaw));
            _right.set(Math.cos(ps.yaw), 0, -Math.sin(ps.yaw));
            _move
              .set(0, 0, 0)
              .addScaledVector(_fwd, moveFwd)
              .addScaledVector(_right, moveStrafe)
              .normalize();

            const moveSpeed = isBoost ? REAL_HUMAN_RUN_SPEED_MPS : REAL_HUMAN_WALK_SPEED_MPS;
            liveSpeedKmh = moveSpeed * 3.6;
            const stepX = _move.x * moveSpeed * deltaSec;
            const stepZ = _move.z * moveSpeed * deltaSec;
            const boundLimit = isRealCity ? 46000 : 56;
            const playerRadius = 0.45;

            if (isRealCity && realCityHandleRef.current) {
              const rBuildings = realCityHandleRef.current.buildings;
              const nextX = Math.max(-boundLimit, Math.min(boundLimit, ps.pos.x + stepX));
              if (!collidesWithRealBuildings(nextX, ps.pos.z, rBuildings, ps.floorY, playerRadius)) {
                ps.pos.x = nextX;
              }
              const nextZ = Math.max(-boundLimit, Math.min(boundLimit, ps.pos.z + stepZ));
              if (!collidesWithRealBuildings(ps.pos.x, nextZ, rBuildings, ps.floorY, playerRadius)) {
                ps.pos.z = nextZ;
              }
            } else {
              const obstacles =
                sceneThemeRef.current === 'default'
                  ? defaultObstaclesRef.current
                  : sceneThemeRef.current === 'solar_time' && solarTimeHandleRef.current
                    ? solarTimeHandleRef.current.obstacles
                    : sceneThemeRef.current === 'geo_local' && geoLocalHandleRef.current
                      ? geoLocalHandleRef.current.obstacles
                      : sceneThemeRef.current === 'stonehenge' && stonehengeHandleRef.current
                        ? stonehengeHandleRef.current.obstacles
                        : (() => {
                            const activeHandle =
                              sceneThemeRef.current === 'city_cars'
                                ? cityCarsHandleRef.current
                                : sceneThemeRef.current === 'city_people'
                                  ? cityPeopleHandleRef.current
                                  : sceneThemeRef.current === 'farm'
                                    ? farmHandleRef.current
                                    : null;
                            return activeHandle ? activeHandle.obstacles : [];
                          })();
              const nextX = Math.max(-boundLimit, Math.min(boundLimit, ps.pos.x + stepX));
              if (!collidesWithObstacles(nextX, ps.pos.z, obstacles, playerRadius)) {
                ps.pos.x = nextX;
              }
              const nextZ = Math.max(-boundLimit, Math.min(boundLimit, ps.pos.z + stepZ));
              if (!collidesWithObstacles(ps.pos.x, nextZ, obstacles, playerRadius)) {
                ps.pos.z = nextZ;
              }
            }
          }

          if (isRealCity && realCityHandleRef.current) {
            const terrainY = realCityHandleRef.current.terrainHeightAt(ps.pos.x, ps.pos.z);
            const roof = findRooftopAt(ps.pos.x, ps.pos.z, realCityHandleRef.current.buildings, ps.floorY);
            const groundFloor = Math.max(-0.05, terrainY);
            const targetFloor = roof ? Math.max(roof.worldTopY, groundFloor) : groundFloor;
            ps.floorY += (targetFloor - ps.floorY) * Math.min(1, deltaSec * 8);
            ps.onBuildingName = roof ? (roof.name || 'Prédio') : null;
            const targetEyeY = ps.floorY + 1.72;
            ps.velocityY = (ps.velocityY || 0) - 18 * deltaSec;
            ps.pos.y += ps.velocityY * deltaSec;
            if (ps.pos.y < targetEyeY) {
              ps.pos.y = targetEyeY;
              ps.velocityY = 0;
            }
            liveAltM = Math.max(0, ps.pos.y - 1.72);
          } else if (sceneThemeRef.current === 'geo_local' && geoLocalHandleRef.current) {
            const terrainY = geoLocalHandleRef.current.groundHeightAt(ps.pos.x, ps.pos.z);
            const targetEyeY = Math.max(-14, terrainY) + 1.72;
            ps.velocityY = (ps.velocityY || 0) - 18 * deltaSec;
            ps.pos.y += ps.velocityY * deltaSec;
            if (ps.pos.y < targetEyeY) {
              ps.pos.y = targetEyeY;
              ps.velocityY = 0;
            }
            liveAltM = Math.max(0, terrainY);
          } else {
            const isCityPeopleTheme = sceneThemeRef.current === 'city_people';
            const isCityCarsTheme = sceneThemeRef.current === 'city_cars';
            const onRaisedPad =
              (isCityPeopleTheme && Math.abs(ps.pos.x) >= 8 && Math.abs(ps.pos.z) >= 8) ||
              (isCityCarsTheme && Math.abs(ps.pos.x) >= 11 && Math.abs(ps.pos.z) >= 11);
            const targetEyeY = onRaisedPad ? 1.80 : 1.72;
            ps.velocityY = (ps.velocityY || 0) - 18 * deltaSec;
            ps.pos.y += ps.velocityY * deltaSec;
            if (ps.pos.y < targetEyeY) {
              ps.pos.y = targetEyeY;
              ps.velocityY = 0;
            }
          }

          const isWalkingNow = moveFwd !== 0 || moveStrafe !== 0;
          const gaitBob = isWalkingNow
            ? Math.sin((skyMaterialRef.current?.uniforms.time.value ?? 0) * (isBoost ? 10.8 : 6.6)) * 0.026
            : 0;
          cameraRef.current.position.set(ps.pos.x, ps.pos.y + gaitBob, ps.pos.z);
          cameraRef.current.rotation.set(ps.pitch, ps.yaw, 0, 'YXZ');
        } else if (vMode === 'drone' && realCityHandleRef.current) {
          // 6-DoF DRONE FLIGHT
          if (keys['KeyQ']) vs.chaseYawOffset += 1.8 * deltaSec;
          if (keys['KeyE']) vs.chaseYawOffset -= 1.8 * deltaSec;
          const totalYaw = vs.droneYaw + vs.chaseYawOffset;

          const lift =
            (keys['Space'] || ext?.ascend ? 1 : 0) -
            (keys['KeyC'] || keys['ShiftLeft'] || keys['ShiftRight'] || ext?.descend ? 1 : 0);

          _fwd.set(-Math.sin(totalYaw), 0, -Math.cos(totalYaw));
          _right.set(Math.cos(totalYaw), 0, -Math.sin(totalYaw));
          _move.set(0, 0, 0).addScaledVector(_fwd, moveFwd).addScaledVector(_right, moveStrafe);
          if (_move.lengthSq() > 0.001) _move.normalize();

          const hSpeed = isBoost ? 48 : 22;
          vs.droneVel.x += (_move.x * hSpeed - vs.droneVel.x) * Math.min(1, deltaSec * 6.5);
          vs.droneVel.z += (_move.z * hSpeed - vs.droneVel.z) * Math.min(1, deltaSec * 6.5);
          vs.droneVel.y += (lift * 18.0 - vs.droneVel.y) * Math.min(1, deltaSec * 6.5);

          vs.dronePos.x = Math.max(-46000, Math.min(46000, vs.dronePos.x + vs.droneVel.x * deltaSec));
          vs.dronePos.z = Math.max(-46000, Math.min(46000, vs.dronePos.z + vs.droneVel.z * deltaSec));
          const terrainBelowDrone = realCityHandleRef.current.terrainHeightAt(vs.dronePos.x, vs.dronePos.z);
          const roof = findRooftopAt(vs.dronePos.x, vs.dronePos.z, realCityHandleRef.current.buildings, vs.dronePos.y);
          const minDroneY = Math.max(terrainBelowDrone, roof ? roof.worldTopY : 0) + 0.55;
          vs.dronePos.y = Math.max(minDroneY, Math.min(600, vs.dronePos.y + vs.droneVel.y * deltaSec));

          const droneMesh = realCityHandleRef.current.actors.droneGroup;
          droneMesh.position.copy(vs.dronePos);
          droneMesh.rotation.order = 'YXZ';
          droneMesh.rotation.y = totalYaw;
          droneMesh.rotation.x = -moveFwd * 0.24;
          droneMesh.rotation.z = -moveStrafe * 0.24;

          liveSpeedKmh = vs.droneVel.length() * 3.6;
          liveAltM = vs.dronePos.y;
          ps.onBuildingName = roof ? (roof.name || 'Sobre Prédio') : null;

          // Chase camera behind & above drone
          const camDist = 6.2;
          const pitchCam = vs.chasePitchOffset;
          _chaseTarget.set(
            vs.dronePos.x + Math.sin(totalYaw) * camDist * Math.cos(pitchCam),
            vs.dronePos.y + 1.4 + Math.sin(pitchCam) * camDist,
            vs.dronePos.z + Math.cos(totalYaw) * camDist * Math.cos(pitchCam)
          );
          cameraRef.current.position.lerp(_chaseTarget, Math.min(1, deltaSec * 9));
          cameraRef.current.lookAt(vs.dronePos.x, vs.dronePos.y + 0.35, vs.dronePos.z);
        } else if (vMode === 'plane' && realCityHandleRef.current) {
          // AIRPLANE FLIGHT (World-scale open airspace + express multi-continent travel in seconds + up to 11 km ceiling)
          const maxPlaneCeiling = Math.max(
            PLANE_MIN_CEILING_M,
            Math.min(PLANE_MAX_CEILING_M, planeMaxAltitudeRef.current)
          );
          const activePlan = planeFlightPlanRef.current;

          if (activePlan && activePlan.active) {
            flightTrackerRef.current.elapsedSec += deltaSec;
            const duration = Math.max(
              PLANE_MIN_FLIGHT_DURATION_SEC,
              Math.min(PLANE_MAX_FLIGHT_DURATION_SEC, activePlan.durationSec)
            );
            const rawT = Math.min(1, flightTrackerRef.current.elapsedSec / duration);
            const easeT =
              rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

            // Interpolate true geodesic position across Earth so Sun & Sky morph live across continents!
            const interp = interpolateEarthCoord(
              activePlan.originLat,
              activePlan.originLng,
              activePlan.destLat,
              activePlan.destLng,
              easeT
            );
            liveGeoRef.current.lat = interp.lat;
            liveGeoRef.current.lng = interp.lng;

            if (onPlaneGeoMoveRef.current && now - lastGeoEmitMsRef.current > 110) {
              lastGeoEmitMsRef.current = now;
              onPlaneGeoMoveRef.current(interp.lat, interp.lng);
            }

            // Smooth heading alignment to true great-circle bearing
            const desiredYaw = -(activePlan.bearingDeg * Math.PI) / 180;
            let yawDiff = desiredYaw - vs.planeYaw;
            while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
            while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
            vs.planeYaw += yawDiff * Math.min(1, deltaSec * 6.5);
            vs.planeBank += (Math.max(-0.45, Math.min(0.45, yawDiff * 0.6)) - vs.planeBank) * Math.min(1, deltaSec * 6);

            // Smooth cruise climb & final approach arc respecting user's max altitude ceiling
            const cruisePeakAlt = Math.min(
              maxPlaneCeiling,
              Math.max(140, Math.min(maxPlaneCeiling, 2400))
            );
            const approachAlt = Math.min(maxPlaneCeiling, 125);
            const arcBump = Math.sin(rawT * Math.PI) * Math.max(0, cruisePeakAlt - approachAlt);
            const targetY = approachAlt + arcBump;
            const prevY = vs.planePos.y;
            const altResp = duration <= 2.5 ? 12.0 : 4.5;
            vs.planePos.y += (targetY - prevY) * Math.min(1, deltaSec * altResp);
            const dyRate = (vs.planePos.y - prevY) / Math.max(0.001, deltaSec);
            vs.planePitch += (Math.max(-0.38, Math.min(0.45, dyRate * 0.0022)) - vs.planePitch) * Math.min(1, deltaSec * 6);

            // Visual supersonic flyover over sprawling 3D metropolis & terrain without losing mesh precision
            const visualCruise = 140 + Math.sin(rawT * Math.PI) * 580;
            vs.planeSpeed = visualCruise;
            vs.planePos.x += -Math.sin(vs.planeYaw) * visualCruise * deltaSec;
            vs.planePos.z += -Math.cos(vs.planeYaw) * visualCruise * deltaSec;
            // Seamlessly loop across extended world span during warp cruise, converging near center at arrival
            if (rawT > 0.85) {
              const pull = (rawT - 0.85) / 0.15;
              const pullStrength = duration <= 2.5 ? 14.0 : 3.5;
              vs.planePos.x *= 1 - Math.min(1, pull * deltaSec * pullStrength);
              vs.planePos.z *= 1 - Math.min(1, pull * deltaSec * pullStrength);
            } else {
              if (vs.planePos.x > 2600) vs.planePos.x -= 5200;
              if (vs.planePos.x < -2600) vs.planePos.x += 5200;
              if (vs.planePos.z > 2600) vs.planePos.z -= 5200;
              if (vs.planePos.z < -2600) vs.planePos.z += 5200;
            }

            liveSpeedKmh = Math.max(
              320,
              Math.round((activePlan.totalDistanceKm / duration) * 3600 * (0.25 + Math.sin(rawT * Math.PI)))
            );
            liveAltM = vs.planePos.y;

            if (rawT >= 1.0 && flightTrackerRef.current.completedId !== activePlan.id) {
              flightTrackerRef.current.completedId = activePlan.id;
              onPlaneFlightCompleteRef.current?.(activePlan);
            }
          } else {
            // Free Manual Airplane Control across the giant world + Regional / Global speed gears
            const throttleInput =
              (keys['KeyW'] || keys['ArrowUp'] || ext?.forward ? 1 : 0) -
              (keys['KeyS'] || keys['ArrowDown'] || ext?.backward ? 1 : 0);
            const turnInput =
              (keys['KeyA'] || keys['ArrowLeft'] || ext?.left ? 1 : 0) -
              (keys['KeyD'] || keys['ArrowRight'] || ext?.right ? 1 : 0);
            const pitchInput =
              (keys['Space'] || ext?.ascend ? 1 : 0) -
              (keys['KeyC'] || ext?.descend ? 1 : 0);

            const travelMode = planeTravelSpeedModeRef.current;
            const highCeilingFactor = Math.max(0, Math.min(1, (maxPlaneCeiling - 300) / 3000));
            const altSpeedFactor = Math.max(0, Math.min(1, (vs.planePos.y - 80) / 2600));
            const climbSpeedScale = pitchInput !== 0 ? Math.max(altSpeedFactor, highCeilingFactor * 0.65) : altSpeedFactor;
            const gearMult = travelMode === 'global' ? 1.85 : travelMode === 'regional' ? 1.35 : 1.0;
            const maxAirspeed = ((isBoost ? 64 : 48) + climbSpeedScale * (isBoost ? 316 : 212)) * gearMult;
            const accelStep = (24 + climbSpeedScale * 95) * gearMult;

            if (throttleInput !== 0) {
              vs.planeSpeed = Math.max(14, Math.min(maxAirspeed, vs.planeSpeed + throttleInput * accelStep * deltaSec));
            } else if (travelMode !== 'city') {
              const targetGearCruise = Math.max(60, maxAirspeed * 0.72);
              vs.planeSpeed += (targetGearCruise - vs.planeSpeed) * Math.min(1, deltaSec * 2.5);
            } else if (pitchInput > 0 && maxPlaneCeiling > 450) {
              const targetClimbCruise = Math.max(36, maxAirspeed * 0.72);
              if (vs.planeSpeed < targetClimbCruise) {
                vs.planeSpeed = Math.min(targetClimbCruise, vs.planeSpeed + accelStep * 0.75 * deltaSec);
              }
            }
            if (vs.planeSpeed > maxAirspeed) {
              vs.planeSpeed = Math.max(maxAirspeed, vs.planeSpeed - 110 * deltaSec);
            }

            vs.planeYaw += turnInput * 1.35 * deltaSec;
            const targetBank = turnInput * 0.55;
            vs.planeBank += (targetBank - vs.planeBank) * Math.min(1, deltaSec * 6);

            const terrainBelowPlane = realCityHandleRef.current.terrainHeightAt(vs.planePos.x, vs.planePos.z);
            const roofBelow = findRooftopAt(vs.planePos.x, vs.planePos.z, realCityHandleRef.current.buildings, vs.planePos.y);
            const minPlaneAlt = Math.max(terrainBelowPlane, roofBelow ? roofBelow.worldTopY : 0) + 2.4;
            const clampedTargetMax = Math.max(minPlaneAlt, maxPlaneCeiling);
            const aboveCeiling = vs.planePos.y > clampedTargetMax + 0.05;
            const atCeiling = vs.planePos.y >= clampedTargetMax - 0.15 && pitchInput > 0;

            const maxPitchRad = maxPlaneCeiling > 450 ? 0.62 : 0.48;
            const targetPitch = aboveCeiling
              ? -0.26
              : atCeiling
                ? 0
                : pitchInput * maxPitchRad;
            vs.planePitch += (targetPitch - vs.planePitch) * Math.min(1, deltaSec * 5);

            const horizSpeed = vs.planeSpeed * Math.cos(vs.planePitch);
            const stepX = -Math.sin(vs.planeYaw) * horizSpeed * deltaSec;
            const stepZ = -Math.cos(vs.planeYaw) * horizSpeed * deltaSec;
            vs.planePos.x += stepX;
            vs.planePos.z += stepZ;

            if (aboveCeiling) {
              const dropRate = Math.max(45, (vs.planePos.y - clampedTargetMax) * 1.45);
              vs.planePos.y = Math.max(clampedTargetMax, vs.planePos.y - dropRate * deltaSec);
            } else {
              vs.planePos.y += Math.sin(vs.planePitch) * vs.planeSpeed * deltaSec;
              vs.planePos.y = Math.max(minPlaneAlt, Math.min(clampedTargetMax, vs.planePos.y));
            }

            // Advance real geographic coordinates across the planet based on flight speed mode
            const worldKmPerLocalMeter =
              travelMode === 'global' ? (isBoost ? 14.0 : 8.5) : travelMode === 'regional' ? (isBoost ? 0.55 : 0.28) : 0.001;
            const northKm = -stepZ * worldKmPerLocalMeter;
            const eastKm = stepX * worldKmPerLocalMeter;
            const cosLat = Math.max(0.18, Math.cos((liveGeoRef.current.lat * Math.PI) / 180));
            liveGeoRef.current.lat = Math.max(-85, Math.min(85, liveGeoRef.current.lat + northKm / 111.32));
            let nextLng = liveGeoRef.current.lng + eastKm / (111.32 * cosLat);
            if (nextLng > 180) nextLng -= 360;
            if (nextLng < -180) nextLng += 360;
            liveGeoRef.current.lng = nextLng;

            if (
              travelMode !== 'city' &&
              onPlaneGeoMoveRef.current &&
              now - lastGeoEmitMsRef.current > 140
            ) {
              lastGeoEmitMsRef.current = now;
              onPlaneGeoMoveRef.current(liveGeoRef.current.lat, liveGeoRef.current.lng);
            }

            // World wrap horizon without jarring walls (28 km open world seamlessly wrapped at +/- 6 km or wider in city mode)
            const wrapLimit = travelMode === 'city' ? 12000 : 3200;
            if (travelMode === 'city') {
              const distFromCenter = Math.hypot(vs.planePos.x, vs.planePos.z);
              if (distFromCenter > wrapLimit) {
                const toCenterYaw = Math.atan2(vs.planePos.x, vs.planePos.z);
                let yawDiff = toCenterYaw - vs.planeYaw;
                while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
                while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
                vs.planeYaw += yawDiff * Math.min(1, deltaSec * 2.5);
                const scaleBack = wrapLimit / distFromCenter;
                vs.planePos.x *= scaleBack;
                vs.planePos.z *= scaleBack;
              }
            } else {
              if (vs.planePos.x > wrapLimit) vs.planePos.x -= wrapLimit * 2;
              if (vs.planePos.x < -wrapLimit) vs.planePos.x += wrapLimit * 2;
              if (vs.planePos.z > wrapLimit) vs.planePos.z -= wrapLimit * 2;
              if (vs.planePos.z < -wrapLimit) vs.planePos.z += wrapLimit * 2;
            }

            liveSpeedKmh =
              travelMode === 'city'
                ? vs.planeSpeed * 3.6
                : Math.round(horizSpeed * worldKmPerLocalMeter * 3600);
            liveAltM = vs.planePos.y;
          }

          const planeMesh = realCityHandleRef.current.actors.planeGroup;
          planeMesh.position.copy(vs.planePos);
          planeMesh.rotation.order = 'YXZ';
          planeMesh.rotation.y = vs.planeYaw;
          planeMesh.rotation.x = vs.planePitch;
          planeMesh.rotation.z = vs.planeBank;
          ps.onBuildingName = null;

          const camViewYaw = vs.planeYaw + vs.chaseYawOffset;
          const chaseDist = 11.5;
          _chaseTarget.set(
            vs.planePos.x + Math.sin(camViewYaw) * chaseDist,
            vs.planePos.y + 3.2 + vs.chasePitchOffset * 5.0,
            vs.planePos.z + Math.cos(camViewYaw) * chaseDist
          );
          cameraRef.current.position.lerp(_chaseTarget, Math.min(1, deltaSec * 8));
          cameraRef.current.lookAt(vs.planePos.x, vs.planePos.y + 0.4, vs.planePos.z);
        } else if (vMode === 'car' && realCityHandleRef.current) {
          // DRIVABLE CITY CAR across the 3 km+ metropolis
          const gasInput =
            (keys['KeyW'] || keys['ArrowUp'] || ext?.forward ? 1 : 0) -
            (keys['KeyS'] || keys['ArrowDown'] || ext?.backward ? 1 : 0);
          const steerInput =
            (keys['KeyA'] || keys['ArrowLeft'] || ext?.left ? 1 : 0) -
            (keys['KeyD'] || keys['ArrowRight'] || ext?.right ? 1 : 0);

          const maxFwdSpeed = isBoost ? 58 : 34;
          if (gasInput > 0) {
            vs.carSpeed = Math.min(maxFwdSpeed, vs.carSpeed + 22 * deltaSec);
          } else if (gasInput < 0) {
            vs.carSpeed = Math.max(-14, vs.carSpeed - 24 * deltaSec);
            realCityCarBraking = true;
          } else {
            vs.carSpeed *= Math.max(0, 1 - 3.0 * deltaSec);
          }

          vs.carSteer += (steerInput * 0.45 - vs.carSteer) * Math.min(1, deltaSec * 10);
          if (Math.abs(vs.carSpeed) > 0.25) {
            const steerSign = vs.carSpeed >= 0 ? 1 : -1;
            const speedTurnScale = Math.min(1, Math.abs(vs.carSpeed) / 7);
            vs.carYaw += vs.carSteer * 3.4 * steerSign * speedTurnScale * deltaSec;
          }

          const stepX = -Math.sin(vs.carYaw) * vs.carSpeed * deltaSec;
          const stepZ = -Math.cos(vs.carYaw) * vs.carSpeed * deltaSec;
          const rBuildings = realCityHandleRef.current.buildings;
          const carRadius = 1.25;

          const carCurGroundY = realCityHandleRef.current.terrainHeightAt(vs.carPos.x, vs.carPos.z);
          const nextX = Math.max(-46000, Math.min(46000, vs.carPos.x + stepX));
          if (!collidesWithRealBuildings(nextX, vs.carPos.z, rBuildings, carCurGroundY, carRadius)) {
            vs.carPos.x = nextX;
          } else {
            vs.carSpeed *= 0.45;
          }

          const nextZ = Math.max(-46000, Math.min(46000, vs.carPos.z + stepZ));
          if (!collidesWithRealBuildings(vs.carPos.x, nextZ, rBuildings, carCurGroundY, carRadius)) {
            vs.carPos.z = nextZ;
          } else {
            vs.carSpeed *= 0.45;
          }

          const { actors } = realCityHandleRef.current;
          const carTerrainY = Math.max(-0.05, realCityHandleRef.current.terrainHeightAt(vs.carPos.x, vs.carPos.z));
          const fwdSampleY = Math.max(
            -0.05,
            realCityHandleRef.current.terrainHeightAt(
              vs.carPos.x - Math.sin(vs.carYaw) * 2.2,
              vs.carPos.z - Math.cos(vs.carYaw) * 2.2
            )
          );
          const carSlopePitch = Math.max(-0.45, Math.min(0.45, Math.atan2(fwdSampleY - carTerrainY, 2.2)));
          vs.carPos.y = carTerrainY + 0.03;
          actors.carGroup.position.set(vs.carPos.x, vs.carPos.y, vs.carPos.z);
          actors.carGroup.rotation.order = 'YXZ';
          actors.carGroup.rotation.y = vs.carYaw;
          actors.carGroup.rotation.x = carSlopePitch;
          actors.carFrontLeftPivot.rotation.y = vs.carSteer;
          actors.carFrontRightPivot.rotation.y = vs.carSteer;

          realCityCarSpeedRatio = vs.carSpeed / 12;
          liveSpeedKmh = Math.abs(vs.carSpeed) * 3.6;
          liveAltM = Math.max(0, carTerrainY);
          ps.onBuildingName = null;

          const camViewYaw = vs.carYaw + vs.chaseYawOffset;
          const carChaseDist = 7.4;
          _chaseTarget.set(
            vs.carPos.x + Math.sin(camViewYaw) * carChaseDist,
            vs.carPos.y + 2.4 + vs.chasePitchOffset * 4.5,
            vs.carPos.z + Math.cos(camViewYaw) * carChaseDist
          );
          cameraRef.current.position.lerp(_chaseTarget, Math.min(1, deltaSec * 8.5));
          cameraRef.current.lookAt(vs.carPos.x, vs.carPos.y + 1.0, vs.carPos.z);
        }

        // Throttled telemetry emission & 50 km neighborhood chunk streaming for Cidade Real
        const realHandle = realCityHandleRef.current;
        if (isRealCity && realHandle && now - lastTelemetryEmitMsRef.current > 120) {
          lastTelemetryEmitMsRef.current = now;
          const refPos =
            vMode === 'drone'
              ? vs.dronePos
              : vMode === 'plane'
                ? vs.planePos
                : vMode === 'car'
                  ? vs.carPos
                  : ps.pos;
          if (!planeFlightPlanRef.current?.active && planeTravelSpeedModeRef.current === 'city') {
            realHandle.streamNeighborhoodChunkAt?.(refPos.x, refPos.z);
          }
          if (!onRealCityTelemetryRef.current) {
            // Skip callback emission when listener not attached
          } else {
          const { building: nb, dist: nd } = findNearestBuilding(
            refPos.x,
            refPos.z,
            realHandle.buildings
          );
          const curPlan = planeFlightPlanRef.current;
          const clampedPlanDuration = curPlan
            ? Math.max(
                PLANE_MIN_FLIGHT_DURATION_SEC,
                Math.min(PLANE_MAX_FLIGHT_DURATION_SEC, curPlan.durationSec)
              )
            : 0;
          const curProgress =
            vMode === 'plane' && curPlan && curPlan.active
              ? Math.min(1, flightTrackerRef.current.elapsedSec / clampedPlanDuration)
              : null;
          const curEase =
            curProgress !== null
              ? curProgress < 0.5
                ? 2 * curProgress * curProgress
                : 1 - Math.pow(-2 * curProgress + 2, 2) / 2
              : null;
          onRealCityTelemetryRef.current({
            vehicleMode: vMode,
            altitudeM: Number(liveAltM.toFixed(1)),
            speedKmh: Math.round(liveSpeedKmh),
            onBuildingName: ps.onBuildingName,
            nearestBuildingName: nb ? (nb.name || 'Prédio') : null,
            nearestBuildingHeight: nb ? nb.height : null,
            nearestBuildingDist: nb ? Number(nd.toFixed(1)) : null,
            liveLat: liveGeoRef.current.lat,
            liveLng: liveGeoRef.current.lng,
            groundElevationAslM: realHandle.realAltitudeAslAt(refPos.x, refPos.z),
            loadedTerrainAssets: realHandle.getLoadedTerrainAssets(),
            flightProgress: curProgress,
            flightDestName: curPlan?.active ? curPlan.destName : null,
            flightRemainingKm:
              curPlan?.active && curEase !== null
                ? Math.max(0, Math.round(curPlan.totalDistanceKm * (1 - curEase)))
                : null,
            flightRemainingSec:
              curPlan?.active && curProgress !== null
                ? Math.max(0, clampedPlanDuration - flightTrackerRef.current.elapsedSec)
                : null,
            populationSnapshot: realHandle.getPopulationSnapshot(),
          });
          }
        }
      } else if (isInteriorWalkNow() && cameraRef.current && bigBenInteriorHandleRef.current) {
        const ps = personStateRef.current;
        const keys = keysPressedRef.current;
        const ext = externalPersonMoveRef.current?.current;

        if (keys['KeyQ']) ps.yaw += 1.65 * deltaSec;
        if (keys['KeyE']) ps.yaw -= 1.65 * deltaSec;

        const moveFwd =
          (keys['KeyW'] || keys['ArrowUp'] || ext?.forward ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] || ext?.backward ? 1 : 0);
        const moveStrafe =
          (keys['KeyD'] || keys['ArrowRight'] || ext?.right ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] || ext?.left ? 1 : 0);
        const isBoost = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || ext?.sprint);

        let nextX = ps.pos.x;
        let nextZ = ps.pos.z;
        if (moveFwd !== 0 || moveStrafe !== 0) {
          _fwd.set(-Math.sin(ps.yaw), 0, -Math.cos(ps.yaw));
          _right.set(Math.cos(ps.yaw), 0, -Math.sin(ps.yaw));
          _move
            .set(0, 0, 0)
            .addScaledVector(_fwd, moveFwd)
            .addScaledVector(_right, moveStrafe)
            .normalize();
          const walkSpeed = isBoost ? 5.6 : 3.4;
          nextX += _move.x * walkSpeed * deltaSec;
          nextZ += _move.z * walkSpeed * deltaSec;
        }

        const walkSample = bigBenInteriorHandleRef.current.sampleInteriorWalk(
          ps.pos.x,
          ps.floorY,
          ps.pos.z,
          nextX,
          nextZ
        );
        ps.pos.x = walkSample.x;
        ps.pos.z = walkSample.z;
        ps.floorY = walkSample.floorY;
        bigBenFloorLabelRef.current = walkSample.floorLabel;

        const targetEyeY = ps.floorY + 1.68;
        if (ps.velocityY !== 0 || ps.pos.y > targetEyeY + 0.02) {
          ps.velocityY = (ps.velocityY || 0) - 18 * deltaSec;
          ps.pos.y += ps.velocityY * deltaSec;
          if (ps.pos.y <= targetEyeY) {
            ps.pos.y = targetEyeY;
            ps.velocityY = 0;
          }
        } else {
          ps.pos.y += (targetEyeY - ps.pos.y) * Math.min(1, deltaSec * 16);
          ps.velocityY = 0;
        }

        cameraRef.current.position.copy(ps.pos);
        cameraRef.current.rotation.set(ps.pitch, ps.yaw, 0, 'YXZ');
      } else if (controlsRef.current && controlsRef.current.enabled) {
        if (
          sceneThemeRef.current === 'city_real' &&
          realCityTvCameraIndexRef.current >= 0 &&
          realCityTvCameraSurroundRef.current &&
          cameraRef.current
        ) {
          const tgt = controlsRef.current.target;
          const dx = cameraRef.current.position.x - tgt.x;
          const dz = cameraRef.current.position.z - tgt.z;
          const rad = Math.max(12, Math.hypot(dx, dz));
          const nextAng = Math.atan2(dz, dx) + deltaSec * 0.22;
          cameraRef.current.position.x = tgt.x + Math.cos(nextAng) * rad;
          cameraRef.current.position.z = tgt.z + Math.sin(nextAng) * rad;
        }
        controlsRef.current.update();
      }

      let frameTelao4Powered = false;
      if (skyMaterialRef.current) {
        skyMaterialRef.current.uniforms.time.value += deltaSec;
        const isBigBenInteriorActive =
          viewModeRef.current === 'landscape' && bigBenInteriorViewRef.current !== 'none';
        const isAnyBuildingInteriorActive =
          isBigBenInteriorActive || isInGenericBuildingInteriorNow();
        const isRealCityScenario =
          viewModeRef.current === 'landscape' &&
          !isBigBenInteriorActive &&
          sceneThemeRef.current === 'city_real' &&
          Boolean(realCityHandleRef.current);
        const isRealCityActive = !isAnyBuildingInteriorActive && isRealCityScenario;

        // Track closest enterable building outdoors across all 8 scenarios
        if (viewModeRef.current === 'landscape' && !isAnyBuildingInteriorActive) {
          if (now - lastNearbyEmitMsRef.current > 180) {
            lastNearbyEmitMsRef.current = now;
            const enterables = getActiveSceneEnterables();
            let bestTarget: EnterableBuildingTarget | null = null;
            let bestDist = Infinity;
            if (enterables.buildings.length > 0 && cameraRef.current) {
              const refX = isPersonModeRef.current
                ? personStateRef.current.pos.x
                : isDroneCamModeRef.current
                  ? droneCamStateRef.current.pos.x
                  : controlsRef.current?.target.x ?? cameraRef.current.position.x;
              const refZ = isPersonModeRef.current
                ? personStateRef.current.pos.z
                : isDroneCamModeRef.current
                  ? droneCamStateRef.current.pos.z
                  : controlsRef.current?.target.z ?? cameraRef.current.position.z;
              for (let i = 0; i < enterables.buildings.length; i++) {
                const cand = enterables.buildings[i];
                const d = Math.hypot(cand.doorWorldX - refX, cand.doorWorldZ - refZ);
                if (d < bestDist) {
                  bestDist = d;
                  bestTarget = cand;
                }
              }
            }
            const nextPrompt: NearbyEnterablePrompt | null = bestTarget
              ? { target: bestTarget, distanceM: Number(bestDist.toFixed(1)) }
              : null;
            if (
              nearestEnterableRef.current?.target.id !== nextPrompt?.target.id ||
              Math.abs((nearestEnterableRef.current?.distanceM ?? -1) - (nextPrompt?.distanceM ?? -1)) >= 0.8
            ) {
              nearestEnterableRef.current = nextPrompt;
              onNearbyEnterableChangeRef.current?.(nextPrompt);
            }
          }
        } else if (nearestEnterableRef.current !== null) {
          nearestEnterableRef.current = null;
          onNearbyEnterableChangeRef.current?.(null);
        }

        // Evaluate Westminster Chimes & Big Ben Great Bell + Internal Maintenance Protocol
        let frameBigBenProto: ReturnType<typeof evaluateCivilClockTransitionProtocol> | undefined;
        let frameBigBenChime: ReturnType<BigBenChimeTracker['evaluate']> | undefined;
        if (isBigBenInteriorActive || isRealCityScenario) {
          frameBigBenProto = evaluateCivilClockTransitionProtocol(
            referenceDateRef.current,
            timeZoneIdRef.current,
            timezoneSystemModeRef.current,
            autoHistoricalTimezoneRef.current,
            customOwnTimezoneRef.current,
            { lat: solarLatRef.current, lon: solarLngRef.current }
          );

          // Auto-assign slight mechanical drift right as a civil timezone changeover completes
          if (
            (lastProtoPhaseRef.current === 'shifting' ||
              lastProtoPhaseRef.current === 'settled_waiting_light' ||
              lastProtoPhaseRef.current === 'pre_lights_off') &&
            frameBigBenProto.phase === 'completed_lit' &&
            (frameBigBenProto.transitionUtcMs ?? 0) !== lastDriftAssignedTargetRef.current &&
            Math.abs(bigBenPostTransitionErrorMinRef.current) < 0.001
          ) {
            lastDriftAssignedTargetRef.current = frameBigBenProto.transitionUtcMs ?? 0;
            onUpdateBigBenPostTransitionErrorRef.current?.(1.5);
          } else if (frameBigBenProto.phase === 'normal') {
            lastDriftAssignedTargetRef.current = 0;
          }
          lastProtoPhaseRef.current = frameBigBenProto.phase;

          frameBigBenChime = bigBenChimeTrackerRef.current.evaluate(
            localCivilDateRef.current,
            frameBigBenProto,
            now,
            true,
            bigBenNewYearConfigModeRef.current
          );
          frameTelao4Powered = Boolean(
            frameBigBenChime.telao4.visibleInRoom && frameBigBenChime.telao4.poweredOn
          );

          // Sound chimes when inside Big Ben tower OR when in London real city based on physical propagation distances
          const activeCam = cameraRef.current;
          const bbPos = bbScratchVecRef.current;
          const hasBBPos = realCityHandleRef.current?.getBigBenWorldPosition?.(bbPos) ?? false;
          let camDistMeters = 0;
          if (hasBBPos && activeCam) {
            camDistMeters = activeCam.position.distanceTo(bbPos);
          } else if (activeCam) {
            camDistMeters = Math.hypot(activeCam.position.x, activeCam.position.z);
          }

          const roundedCamDist = Math.round(camDistMeters);
          if (Math.abs(roundedCamDist - lastReportedCameraDistRef.current) >= 12) {
            lastReportedCameraDistRef.current = roundedCamDist;
            onBigBenCameraDistanceChangeRef.current?.(roundedCamDist);
          }

          const qPropDist = bigBenQuarterPropagationDistanceRef.current ?? 3000;
          const bbPropDist = bigBenGreatBellPropagationDistanceRef.current ?? 10000;
          const isLondonCity =
            realCityDataRef.current?.cityName &&
            /londres|london|westminster/i.test(realCityDataRef.current.cityName);

          let quarterDistGain = 0;
          let greatBellDistGain = 0;

          if (bigBenInteriorViewRef.current === 'belfry') {
            quarterDistGain = 1.0;
            greatBellDistGain = 1.0;
          } else if (bigBenInteriorViewRef.current === 'clock_room') {
            quarterDistGain = 0.72;
            greatBellDistGain = 0.88;
          } else if (isLondonCity || qPropDist >= 25000 || bbPropDist >= 25000) {
            // Quarter bells acoustic propagation (higher frequencies attenuate faster in air)
            if (qPropDist >= 25000) {
              quarterDistGain = 0.75;
            } else if (camDistMeters < qPropDist) {
              const uQ = camDistMeters / qPropDist;
              const refD = 30; // Reference distance in meters (around base of Elizabeth Tower)
              const invSq = refD / (refD + camDistMeters * 0.08);
              quarterDistGain = Math.max(0, 1 - uQ) * invSq * 1.15;
            }

            // Big Ben Great Bell (E2 82Hz low frequency diffraction & minimal air absorption)
            if (bbPropDist >= 25000) {
              greatBellDistGain = 0.95;
            } else if (camDistMeters < bbPropDist) {
              const uBB = camDistMeters / bbPropDist;
              const refD = 45; // Reference distance in meters
              const invSq = refD / (refD + camDistMeters * 0.035);
              greatBellDistGain = Math.pow(Math.max(0, 1 - uBB), 0.85) * invSq * 1.25;
            }
          }

          if (bigBenAudioRef.current && (quarterDistGain > 0.005 || greatBellDistGain > 0.005)) {
            for (let i = 0; i < frameBigBenChime.newlyTriggered.length; i++) {
              const ev = frameBigBenChime.newlyTriggered[i];
              const gain = ev.bellId === 4 ? greatBellDistGain : quarterDistGain;
              if (gain > 0.005) {
                bigBenAudioRef.current.strikeBell(ev.bellId, gain, ev.durationSec);
              }
            }
          }
          bigBenAudioRef.current?.updateClockRoomEscapementTick(
            frameBigBenChime.internalClockMs,
            bigBenInteriorViewRef.current === 'clock_room' &&
              !frameBigBenChime.renovation.mechanismDismantled &&
              !frameBigBenChime.renovation.handsFrozen
          );

          if (isBigBenInteriorActive && bigBenInteriorHandleRef.current) {
            bigBenInteriorHandleRef.current.setExplodedTarget(
              bigBenDioramaModeRef.current ? bigBenDioramaFactorRef.current : 0
            );
            bigBenInteriorHandleRef.current.update(
              frameBigBenChime,
              frameBigBenProto,
              localCivilDateRef.current,
              solarAltitudeRef.current,
              skyMaterialRef.current.uniforms.time.value,
              deltaSec,
              bigBenPostTransitionErrorMinRef.current
            );
          }

          if (
            onBigBenTelemetryRef.current &&
            skyMaterialRef.current.uniforms.time.value - lastBigBenTelemetryPushRef.current > 0.22
          ) {
            lastBigBenTelemetryPushRef.current = skyMaterialRef.current.uniforms.time.value;
            const errMin = bigBenPostTransitionErrorMinRef.current;
            const expFactor = bigBenInteriorHandleRef.current?.getExplodedFactor() ?? 0;
            onBigBenTelemetryRef.current({
              internalSystemActive: frameBigBenChime.internalSystemActive,
              internalMaintenanceOff: frameBigBenChime.internalMaintenanceOff,
              internalWindowKind: frameBigBenProto.internalWindowKind,
              internalStatusLabel: frameBigBenProto.internalStatusLabel,
              activeStatusLabel: frameBigBenChime.activeStatusLabel,
              quarterIndex: frameBigBenChime.quarterIndex,
              hourStrikeNumber: frameBigBenChime.hourStrikeNumber,
              hourStrikeTotal: frameBigBenChime.hourStrikeTotal,
              internalHour12: frameBigBenChime.internalHour12,
              internalClockFormatted: frameBigBenChime.internalClockFormatted,
              nextFullHourFormatted: frameBigBenChime.nextFullHourFormatted,
              nextFullHourStrikes: frameBigBenChime.nextFullHourStrikes,
              currentFloorLabel: bigBenWalkModeRef.current
                ? bigBenFloorLabelRef.current
                : undefined,
              newYearSpecialActive: frameBigBenChime.newYearSpecialActive,
              q4LeadSeconds: frameBigBenChime.q4LeadSeconds,
              explodedMode: bigBenDioramaModeRef.current,
              explodedFactor: expFactor,
              postTransitionErrorMin: errMin,
              hasPostTransitionError: Math.abs(errMin) > 0.001,
              bellTimbre: bigBenBellTimbreRef.current,
              cameraDistanceMeters: roundedCamDist,
              quarterIntensity: bigBenQuarterIntensityRef.current,
              greatBellIntensity: bigBenGreatBellIntensityRef.current,
              quarterPropagationDistance: qPropDist,
              greatBellPropagationDistance: bbPropDist,
              reverbAmount: bigBenReverbAmountRef.current,
              reverbDecaySec: bigBenReverbDecaySecRef.current,
              echoAmount: bigBenEchoAmountRef.current,
              echoDelayMs: bigBenEchoDelayMsRef.current,
              echoFeedback: bigBenEchoFeedbackRef.current,
              greatBellReverbBoost: bigBenGreatBellReverbBoostRef.current,
              renovationActive: frameBigBenChime.renovation.renovationActive,
              renovationPhaseLabel: frameBigBenChime.renovation.phaseLabel,
              renovationExceptionLabel: frameBigBenChime.renovation.exceptionLabel,
              scaffoldingProgress: frameBigBenChime.renovation.scaffoldingProgress,
              dialWindowsOpenForException: frameBigBenChime.renovation.dialWindowsOpenForException,
              mechanismDismantled: frameBigBenChime.renovation.mechanismDismantled,
              workersActive: frameBigBenChime.renovation.workersActive,
              covidPause: frameBigBenChime.renovation.covidPause,
              bellsMode: frameBigBenChime.renovation.bellsMode,
              towerLightsAllowed: frameBigBenChime.renovation.towerLightsAllowed,
              handsMode: frameBigBenChime.renovation.handsMode,
              handsStatusLabel: frameBigBenChime.renovation.handsStatusLabel,
              dialScaffoldOpen: frameBigBenChime.renovation.dialScaffoldOpen,
              faceLightsAllowed: frameBigBenChime.renovation.faceLightsAllowed,
              telao4Visible: frameBigBenChime.telao4.visibleInRoom,
              telao4PoweredOn: frameBigBenChime.telao4.poweredOn,
              telao4MountMode: frameBigBenChime.telao4.mountMode,
              telao4ResolutionTier: frameBigBenChime.telao4.resolutionTier,
              telao4PanelTechLabel: frameBigBenChime.telao4.panelTechLabel,
              telao4StatusLabel: frameBigBenChime.telao4.statusLabel,
              telao4SwappedToCenter: frameBigBenChime.telao4.isSwappedToCenter,
            });
          }

          if (isBigBenInteriorActive) {
            ambientAudioRef.current?.setActiveScene(false);
          }
        }

        if (isRealCityScenario && realCityHandleRef.current) {
          const baseSeasonalState: SeasonalAtmosphereState = evaluateSeasonalLightingAndFireworks({
            localCivilDate: localCivilDateRef.current,
            solarAltitudeDeg: solarAltitudeRef.current,
            latitude: liveGeoRef.current.lat ?? solarLatRef.current,
            longitude: liveGeoRef.current.lng ?? solarLngRef.current,
            cityName: realCityDataRef.current?.cityName,
            country: realCityDataRef.current?.country,
            frequencyPreset: fireworksFrequencyRef.current,
            autoNewYearShowEnabled: autoNewYearShowEnabledRef.current,
          });
          const trafficState = evaluateRealCityTraffic({
            localCivilDate: localCivilDateRef.current,
            scheduleProfile: realCityTrafficProfileRef.current,
            override: realCityTrafficOverrideRef.current,
          });
          const wpFrame = weatherPhysicsRef.current;
          const lwFrame = liveWeatherRef.current;
          const civilD = localCivilDateRef.current;
          const localHr =
            civilD.getUTCHours() + civilD.getUTCMinutes() / 60 + civilD.getUTCSeconds() / 3600;
          const isCoastal =
            coastalCrowdWearRef.current === 'on'
              ? true
              : coastalCrowdWearRef.current === 'off'
                ? false
                : Boolean(realCityHandleRef.current.geographyProfile?.isCoastal);
          const climateCtx: RealCityClimateCrowdContext = {
            temperatureC: lwFrame?.temperatureC ?? 21,
            feelsLikeC: lwFrame?.feelsLikeC ?? lwFrame?.temperatureC ?? 21,
            conditionId: wpFrame.conditionId,
            precipKind: wpFrame.precipKind,
            windSpeedKmh: wpFrame.windSpeedKmh,
            localHourFraction: localHr,
            hasFrost: wpFrame.hasFrost,
            isCoastalOrWaterfront: isCoastal,
            multipleGestationBoost: multipleGestationBoostRef.current,
          };
          realCityHandleRef.current.updateRealCityState(
            solarAltitudeRef.current,
            skyMaterialRef.current.uniforms.time.value,
            deltaSec,
            isPersonModeRef.current && !isAnyBuildingInteriorActive ? realCityVehicleModeRef.current : 'walk',
            realCityCarSpeedRatio,
            realCityCarBraking,
            baseSeasonalState,
            localCivilDateRef.current,
            trafficState,
            frameBigBenProto,
            frameBigBenChime,
            bigBenPostTransitionErrorMinRef.current,
            climateCtx
          );
          if (sunLightRef.current && cameraRef.current && !isAnyBuildingInteriorActive) {
            const tx = Math.round(cameraRef.current.position.x / 8) * 8;
            const tz = Math.round(cameraRef.current.position.z / 8) * 8;
            const ty = Math.max(0, realCityHandleRef.current.terrainHeightAt(tx, tz));
            const lv = lightVectorRef.current;
            sunLightRef.current.target.position.set(tx, ty, tz);
            sunLightRef.current.target.updateMatrixWorld();
            sunLightRef.current.position.set(
              tx + lv.x * 220,
              ty + lv.y * 220,
              tz + lv.z * 220
            );
          }
          if (
            !isPersonModeRef.current &&
            onRealCityTelemetryRef.current &&
            now - lastPopEmitMsRef.current > 650
          ) {
            lastPopEmitMsRef.current = now;
            onRealCityTelemetryRef.current({
              vehicleMode: realCityVehicleModeRef.current,
              altitudeM: 0,
              speedKmh: 0,
              onBuildingName: null,
              nearestBuildingName: null,
              nearestBuildingHeight: null,
              nearestBuildingDist: null,
              liveLat: liveGeoRef.current.lat,
              liveLng: liveGeoRef.current.lng,
              populationSnapshot: realCityHandleRef.current.getPopulationSnapshot(),
            });
          }
          if (fireworksEngineRef.current) {
            const sites = realCityHandleRef.current.fireworkLaunchSites;
            const manualCmd = fireworkManualCommandRef.current;
            if (
              !isBigBenInteriorActive &&
              manualCmd &&
              manualCmd.seq !== lastHandledFireworkSeqRef.current &&
              sites.length > 0
            ) {
              lastHandledFireworkSeqRef.current = manualCmd.seq;
              const nearSite = sites[Math.floor(Math.random() * Math.min(3, sites.length))];
              fireworksEngineRef.current.launchManualById(
                manualCmd.typeId,
                manualCmd.caliber,
                nearSite,
                true
              );
            }

            // NYE London Eye & Big Ben Show Choreography
            const lc = localCivilDateRef.current;
            const yr = lc.getUTCFullYear();
            const isNyeMidnightHour =
              lc.getUTCMonth() === 0 && lc.getUTCDate() === 1 && lc.getUTCHours() === 0;
            const hasBigBenLandmark =
              realCityHandleRef.current.getBigBenWorldPosition(bbScratchVecRef.current);
            const isLondonBigBenCity =
              hasBigBenLandmark ||
              realCityHandleRef.current.geographyProfile?.profileId === 'london_50km' ||
              isBigBenLondonRegion(
                liveGeoRef.current.lat ?? solarLatRef.current,
                liveGeoRef.current.lng ?? solarLngRef.current,
                realCityDataRef.current?.cityName
              );
            // Viradas 2020/2021 (yr === 2021 em 01/01) e 2021/2022 (yr === 2022 em 01/01):
            // - Em todas as outras cidades da "Cidade Real", não aplica regra especial (Ano Novo normal).
            // - Na cidade/região onde está o Big Ben (Londres), tira o Modo Festival automático e troca pela
            //   Queima de Fogos Tradicional em Londres das 00:00:00 às 00:12:00, Gran Final Salute (00:12:00–00:12:30)
            //   e Boom Máximo às 00:12:31, mantendo a London Eye normal sem alterações.
            const isCovidYears = yr === 2021 || yr === 2022;
            const isLondonCovidTraditionalNye = isLondonBigBenCity && isCovidYears;
            const eyePods = realCityHandleRef.current.getLondonEyeShowPodTargets();
            const hasLondonEye = eyePods.length > 0 && !isCovidYears;
            const mm = lc.getUTCMinutes();
            const ss = lc.getUTCSeconds();
            const totalSec = mm * 60 + ss;
            const totalSecFloat = totalSec + lc.getUTCMilliseconds() / 1000;

            const isNyeEyeShowWindow =
              hasLondonEye &&
              isNyeMidnightHour &&
              (mm < 12 || (mm === 12 && ss <= 10)) &&
              autoNewYearShowEnabledRef.current;
            const isStrikeCountdownSec =
              hasLondonEye && isNyeMidnightHour && mm === 0 && ss <= 52;

            const isLondonCovidTraditionalShowWindow =
              isLondonCovidTraditionalNye &&
              isNyeMidnightHour &&
              totalSecFloat <= 752.5 &&
              autoNewYearShowEnabledRef.current;
            const isLondonCovidStrikeSec =
              isLondonCovidTraditionalShowWindow && mm === 0 && ss <= 52;

            const isLoudOk = fireworksAudioEnabledRef.current;
            const nyeColors = [0xef4444, 0xffffff, 0x3b82f6, 0xfbbf24, 0xe879f9];

            if (frameBigBenChime && isStrikeCountdownSec) {
              for (let ni = 0; ni < frameBigBenChime.newlyTriggered.length; ni++) {
                if (frameBigBenChime.newlyTriggered[ni].bellId === 4) {
                  realCityHandleRef.current.notifyLondonEyeStrikePulse(1.45);
                  const strikeNum = frameBigBenChime.hourStrikeNumber; // 1 to 12
                  // Array de cores configurado: Branco, Azul e Vermelho sincronizado precisamente com cada badalada
                  const whiteHex = 0xffffff;
                  const blueHex = 0x3b82f6;
                  const redHex = 0xef4444;
                  const primaryCol = strikeNum % 3 === 1 ? whiteHex : strikeNum % 3 === 2 ? blueHex : redHex;
                  const strikeColors = [whiteHex, blueHex, redHex, primaryCol];
                  const phaseOffset = (strikeNum % 2);
                  for (let pi = 0; pi < eyePods.length; pi++) {
                    const pod = eyePods[pi];
                    if (pod.isBarge || pi % 2 === phaseOffset) {
                      const altDirX = pod.dirX * (pi % 2 === 0 ? 1 : -1);
                      const altDirZ = pod.dirZ * (pi % 2 === 0 ? 1 : -1);
                      fireworksEngineRef.current.launchDirectionalMine(
                        pod.x,
                        pod.y,
                        pod.z,
                        altDirX,
                        pod.dirY,
                        altDirZ,
                        strikeColors,
                        'mega',
                        isLoudOk
                      );
                    }
                  }

                  // Big Ben Roof 4 points facing 180 degrees forward (2011/2012 style strictly for 2011/2012 NYE: yr === 2012)
                  const nyYear = localCivilDateRef.current.getUTCFullYear();
                  if (nyYear === 2012) {
                    const roofSites = realCityHandleRef.current.getBigBenRoofFireworkSites();
                    for (let ri = 0; ri < roofSites.length; ri++) {
                      const rs = roofSites[ri];
                      fireworksEngineRef.current.launchDirectionalMine(
                        rs.x,
                        rs.y,
                        rs.z,
                        rs.dirX * (ri % 2 === 0 ? 1 : -1),
                        rs.dirY,
                        rs.dirZ * (ri % 2 === 0 ? 1 : -1),
                        strikeColors,
                        'hiper',
                        isLoudOk
                      );
                    }
                  }
                }
              }
            } else if (isNyeEyeShowWindow && !isStrikeCountdownSec && eyePods.length > 0) {
              // Cronograma oficial London Eye + Bases (Tâmisa) — Sem giro da roda entre 00:00:48 e 00:02:00
              const rimPods = eyePods.filter((p) => !p.isBarge);
              const bargePods = eyePods.filter((p) => p.isBarge);

              if (totalSec < 118 || totalSec > 130) nyePart1FinaleTriggeredRef.current = false;
              if (totalSecFloat < 716 || totalSecFloat > 732) nye12mSalutTriggeredRef.current = false;

              nyeEyeShowTimerRef.current -= deltaSec;
              nyeEyeAerialTimerRef.current -= deltaSec;

              let phaseInterval = 0.24;
              let aerialInterval = 0.36;
              let eraColors = nyeColors;
              let caliber: FireworkCaliber = 'hiper';
              let aerialTypes: FireworkTypeId[] = ['peonia', 'crisantemo', 'strobe', 'crackle', 'crossette'];

              if (totalSec >= 48 && totalSec < 120) {
                // Parte 1 (00:00:48 a 00:02:00): Roda parada, Mines pra dentro em ciclo de 5s + vários fogos altos estourando e piscando nas Bases e na London Eye
                phaseInterval = 0.22;
                aerialInterval = 0.26;
                eraColors = [0xffffff, 0x3b82f6, 0xef4444, 0xfbbf24];
                caliber = 'mega';
                aerialTypes = ['strobe', 'peonia', 'crisantemo', 'crossette', 'crackle', 'salute', 'cometa'];
              } else if (totalSec >= 120 && totalSec < 240) {
                // Era Verde Amarelo (00:02:00 a 00:04:00)
                phaseInterval = 0.24;
                aerialInterval = 0.32;
                eraColors = [0x22c55e, 0xfacc15, 0xffffff];
                caliber = 'hiper';
                aerialTypes = ['peonia', 'crisantemo', 'strobe', 'palmeira', 'bouquet', 'crackle'];
              } else if (totalSec >= 240 && totalSec < 360) {
                // Momento Louco (00:04:00 a 00:06:00)
                phaseInterval = 0.16;
                aerialInterval = 0.2;
                eraColors = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899, 0x22c55e, 0xa855f7];
                caliber = 'super_hiper_mega';
                aerialTypes = ['crisantemo', 'crackle', 'crossette', 'salute', 'bouquet', 'rojao_16x1', 'dalia'];
              } else if (totalSec >= 360 && totalSec < 480) {
                // Momento Feminino (00:06:00 a 00:08:00 — Rosa estourando e piscando)
                phaseInterval = 0.22;
                aerialInterval = 0.28;
                eraColors = [0xec4899, 0xf43f5e, 0xffb7c5, 0xffffff];
                caliber = 'hiper';
                aerialTypes = ['strobe', 'peonia', 'chorao', 'coracao', 'flor_lotus'];
              } else if (totalSec >= 480 && totalSec < 600) {
                // Momento Gay (00:08:00 a 00:10:00 — Multicolorido)
                phaseInterval = 0.15;
                aerialInterval = 0.22;
                eraColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7, 0xec4899];
                caliber = 'super_hiper_mega';
                aerialTypes = ['bouquet', 'crisantemo', 'dalia', 'anel', 'borboleta', 'peonia'];
              } else if (totalSec >= 600 && totalSec < 630) {
                // Momento Paz (00:10:00 a 00:10:30 — Cascata prata e ouro)
                phaseInterval = 0.34;
                aerialInterval = 0.36;
                eraColors = [0xe2e8f0, 0xfbbf24, 0xffffff];
                caliber = 'hiper';
                aerialTypes = ['cascata', 'salgueiro', 'chuva_prata', 'chuva_ouro', 'coroa_brocade'];
              } else if (totalSec >= 630 && totalSec < 685) {
                // Grand Finale Parte 1 (00:10:30 a 00:11:25)
                phaseInterval = 0.12;
                aerialInterval = 0.16;
                eraColors = [0xffffff, 0xfbbf24, 0xef4444, 0x3b82f6, 0x22c55e, 0xec4899];
                caliber = 'super_hiper_mega';
                aerialTypes = ['peonia', 'crisantemo', 'coroa_brocade', 'salute', 'crackle', 'bouquet'];
              } else if (totalSec >= 685) {
                // Crescendo Final (00:11:25 a 00:12:00 — preparando o estouro simultâneo de Salutes às 00:12:00)
                phaseInterval = 0.11;
                aerialInterval = 0.15;
                eraColors = [0xffffff, 0xfacc15, 0x38bdf8, 0xef4444];
                caliber = 'super_hiper_mega';
                aerialTypes = ['crisantemo', 'coroa_brocade', 'crackle', 'peonia'];
              }

              // Encerramento exato da Parte 1 às 00:02:00: 5 fogos de estouro inclinados em no máximo 45° pro lado
              if (totalSec >= 120 && totalSec <= 123 && !nyePart1FinaleTriggeredRef.current) {
                nyePart1FinaleTriggeredRef.current = true;
                const fanBases = bargePods.length > 0 ? bargePods : eyePods;
                const anglesDeg = [-45, -22, 0, 22, 45];
                for (let fi = 0; fi < 5; fi++) {
                  const basePod = fanBases[fi % fanBases.length];
                  const rad = (anglesDeg[fi] * Math.PI) / 180;
                  const spd = 62;
                  fireworksEngineRef.current.launchCustomAerialShell(
                    'crisantemo',
                    basePod.x,
                    basePod.y + 1.2,
                    basePod.z,
                    Math.sin(rad) * spd,
                    Math.cos(rad) * spd,
                    (Math.random() - 0.5) * 6,
                    [0xffffff, 0xef4444, 0x3b82f6, 0xfbbf24],
                    'super_hiper_mega',
                    isLoudOk,
                    1.65
                  );
                }
              }

              // 00:12:00: Disparo calibrado para que os 10 Saluts de cada balsa estourem exatamente às 00:12:00
              if (
                totalSecFloat >= 718.65 &&
                totalSecFloat <= 725 &&
                !nye12mSalutTriggeredRef.current &&
                bargePods.length > 0
              ) {
                nye12mSalutTriggeredRef.current = true;
                const timeUntil12 = 720.0 - totalSecFloat;
                const baseFuse = timeUntil12 > 0.28 ? Math.min(1.45, timeUntil12) : 0.65;
                const spdBoost = baseFuse < 0.85 ? 1.32 : 1.0;
                for (let bi = 0; bi < bargePods.length; bi++) {
                  const bPod = bargePods[bi];
                  for (let si = 0; si < 10; si++) {
                    const spreadRad = ((si - 4.5) / 4.5) * 0.45;
                    const spd = (50 + (si % 3) * 8) * spdBoost;
                    fireworksEngineRef.current.launchCustomAerialShell(
                      'salute',
                      bPod.x,
                      bPod.y + 1.0,
                      bPod.z,
                      Math.sin(spreadRad) * spd + (Math.random() - 0.5) * 6,
                      Math.cos(spreadRad) * spd,
                      (Math.random() - 0.5) * 8,
                      [0xffffff, 0xfef9c3, 0xfacc15],
                      'super_hiper_mega',
                      si % 3 === 0 ? isLoudOk : false,
                      baseFuse + (si % 3) * 0.04
                    );
                  }
                }
              }

              // 1. Disparos de Mines (London Eye + Bases do Tâmisa)
              if (nyeEyeShowTimerRef.current <= 0 && totalSec >= 48 && totalSecFloat < 718.6) {
                nyeEyeShowTimerRef.current = phaseInterval;
                const cursor = nyeEyePodCursorRef.current++;

                // Na London Eye: varredura suave de cima para baixo e volta para cima em 5 segundos (sem girar a roda!)
                if (rimPods.length > 0) {
                  let rimPod = rimPods[cursor % rimPods.length];
                  if (totalSec < 120) {
                    const cycle5 = ((Date.now() % 5000) / 5000) * Math.PI * 2;
                    const targetNormY = Math.cos(cycle5); // +1 (topo) -> -1 (base) -> +1 em 5s
                    // Escolhe entre cápsulas próximas à altura alvo + aleatoriedade
                    const scored = rimPods
                      .map((rp, idx) => ({
                        rp,
                        score: Math.abs((rp.y - 68) / 54 - targetNormY) + Math.random() * 0.45,
                        idx,
                      }))
                      .sort((a, b) => a.score - b.score);
                    rimPod = scored[0].rp;
                  }
                  const colA = eraColors[cursor % eraColors.length];
                  const colB = eraColors[(cursor + 2) % eraColors.length];
                  const flipSide = cursor % 2 === 0 ? 1 : -1;
                  // Parte 1 (00:00:48-00:02:00): Mines da London Eye apontadas pra dentro alternando os lados
                  const mineDx = totalSec < 120 ? -rimPod.dirX * flipSide : rimPod.dirX * flipSide;
                  const mineDy = totalSec < 120 ? -rimPod.dirY : rimPod.dirY;
                  const mineDz = rimPod.dirZ * 0.35;

                  fireworksEngineRef.current.launchDirectionalMine(
                    rimPod.x,
                    rimPod.y,
                    rimPod.z,
                    mineDx,
                    mineDy,
                    mineDz,
                    [colA, 0xffffff, colB],
                    caliber,
                    isLoudOk
                  );
                }

                // Nas Bases (balsas em frente à London Eye): Mines simultâneas em leque para cima!
                if (bargePods.length > 0) {
                  const bPod = bargePods[cursor % bargePods.length];
                  const colA = eraColors[(cursor + 1) % eraColors.length];
                  const colB = eraColors[(cursor + 3) % eraColors.length];
                  fireworksEngineRef.current.launchDirectionalMine(
                    bPod.x,
                    bPod.y,
                    bPod.z,
                    (Math.random() - 0.5) * 0.42,
                    1.0,
                    (Math.random() - 0.5) * 0.25,
                    [colA, 0xffffff, colB],
                    caliber,
                    isLoudOk
                  );
                }
              }

              // 2. Fogos Altos Estourando e Piscando no Céu (TANTOS NAS BASES QUANTO NA LONDON EYE!)
              if (nyeEyeAerialTimerRef.current <= 0 && totalSec >= 48 && totalSecFloat < 718.6) {
                nyeEyeAerialTimerRef.current = aerialInterval * (0.75 + Math.random() * 0.5);
                const aerialCursor = nyeEyePodCursorRef.current;

                // Disparo de fogos altos estourando a partir das Bases (balsas)
                if (bargePods.length > 0) {
                  const bPod = bargePods[Math.floor(Math.random() * bargePods.length)];
                  const typeId = aerialTypes[Math.floor(Math.random() * aerialTypes.length)];
                  const c1 = eraColors[aerialCursor % eraColors.length];
                  const c2 = eraColors[(aerialCursor + 1) % eraColors.length];
                  const c3 = eraColors[(aerialCursor + 2) % eraColors.length];
                  fireworksEngineRef.current.launchCustomAerialShell(
                    typeId,
                    bPod.x + (Math.random() - 0.5) * 4,
                    bPod.y + 0.8,
                    bPod.z + (Math.random() - 0.5) * 3,
                    (Math.random() - 0.5) * 24,
                    54 + Math.random() * 20,
                    (Math.random() - 0.5) * 18,
                    [c1, c2, c3, 0xffffff],
                    caliber,
                    isLoudOk,
                    1.45 + Math.random() * 0.45
                  );
                }

                // Disparo de fogos altos estourando a partir da própria London Eye (aro/cápsulas)
                if (rimPods.length > 0) {
                  const rPod = rimPods[Math.floor(Math.random() * rimPods.length)];
                  const typeId = aerialTypes[Math.floor(Math.random() * aerialTypes.length)];
                  const c1 = eraColors[(aerialCursor + 1) % eraColors.length];
                  const c2 = eraColors[(aerialCursor + 3) % eraColors.length];
                  const outSpd = 26 + Math.random() * 14;
                  fireworksEngineRef.current.launchCustomAerialShell(
                    typeId,
                    rPod.x,
                    rPod.y,
                    rPod.z,
                    rPod.dirX * outSpd + (Math.random() - 0.5) * 14,
                    Math.max(22, rPod.dirY * outSpd + 30),
                    rPod.dirZ * outSpd + (Math.random() - 0.5) * 12,
                    [c1, 0xffffff, c2],
                    caliber,
                    isLoudOk,
                    1.15 + Math.random() * 0.45
                  );
                }
              }
            } else if (isLondonCovidTraditionalShowWindow) {
              // Viradas 2020/2021 e 2021/2022 na região do Big Ben (Londres):
              // London Eye continua normal (sem alteração nem fogos na roda).
              // Queima de fogos tradicional de Londres desde 00:00:00 + Gran Final Salute (00:12:00–00:12:30) + Boom Máximo (00:12:31).
              const roofSites = realCityHandleRef.current.getBigBenRoofFireworkSites();
              const bbCenter = bbScratchVecRef.current;
              const londonLaunchPool: FireworkLaunchSite[] = [];
              for (let ri = 0; ri < roofSites.length; ri++) {
                londonLaunchPool.push({
                  x: roofSites[ri].x,
                  y: roofSites[ri].y,
                  z: roofSites[ri].z,
                  kind: 'rooftop',
                });
              }
              if (hasBigBenLandmark) {
                londonLaunchPool.push(
                  { x: bbCenter.x + 36, y: 1.5, z: bbCenter.z - 12, kind: 'street' },
                  { x: bbCenter.x + 54, y: 1.5, z: bbCenter.z + 18, kind: 'street' },
                  { x: bbCenter.x + 24, y: 1.5, z: bbCenter.z + 32, kind: 'street' },
                  { x: bbCenter.x - 18, y: 1.5, z: bbCenter.z - 28, kind: 'street' }
                );
              }
              for (let si = 0; si < sites.length && londonLaunchPool.length < 22; si++) {
                const s = sites[si];
                if (!hasBigBenLandmark || Math.hypot(s.x - bbCenter.x, s.z - bbCenter.z) <= 320) {
                  londonLaunchPool.push(s);
                }
              }
              if (londonLaunchPool.length === 0 && sites.length > 0) {
                londonLaunchPool.push(...sites.slice(0, 10));
              }

              if (totalSecFloat < 746 || totalSecFloat > 758) {
                nyeCovidMaxBoomTriggeredRef.current = false;
              }

              // 1. Badaladas de 00:00:00 a 00:00:52: minas sincronizadas no topo do Big Ben + Westminster
              if (frameBigBenChime && isLondonCovidStrikeSec) {
                for (let ni = 0; ni < frameBigBenChime.newlyTriggered.length; ni++) {
                  if (frameBigBenChime.newlyTriggered[ni].bellId === 4) {
                    const strikeNum = frameBigBenChime.hourStrikeNumber;
                    const whiteHex = 0xffffff;
                    const blueHex = 0x3b82f6;
                    const redHex = 0xef4444;
                    const primaryCol = strikeNum % 3 === 1 ? whiteHex : strikeNum % 3 === 2 ? blueHex : redHex;
                    const strikeColors = [whiteHex, blueHex, redHex, primaryCol];
                    for (let ri = 0; ri < roofSites.length; ri++) {
                      const rs = roofSites[ri];
                      fireworksEngineRef.current.launchDirectionalMine(
                        rs.x,
                        rs.y,
                        rs.z,
                        rs.dirX * (ri % 2 === 0 ? 1 : -1),
                        rs.dirY,
                        rs.dirZ * (ri % 2 === 0 ? 1 : -1),
                        strikeColors,
                        'hiper',
                        isLoudOk
                      );
                    }
                    if (londonLaunchPool.length > 0) {
                      const sSite = londonLaunchPool[strikeNum % londonLaunchPool.length];
                      fireworksEngineRef.current.launchCustomAerialShell(
                        strikeNum % 2 === 0 ? 'crisantemo' : 'peonia',
                        sSite.x,
                        sSite.y + 0.8,
                        sSite.z,
                        (Math.random() - 0.5) * 14,
                        56 + Math.random() * 14,
                        (Math.random() - 0.5) * 14,
                        strikeColors,
                        'mega',
                        isLoudOk,
                        1.45
                      );
                    }
                  }
                }
              }

              nyeEyeShowTimerRef.current -= deltaSec;
              nyeEyeAerialTimerRef.current -= deltaSec;

              // Boom Máximo exato às 00:12:31
              if (
                totalSecFloat >= 751.0 &&
                totalSecFloat <= 754.5 &&
                !nyeCovidMaxBoomTriggeredRef.current
              ) {
                nyeCovidMaxBoomTriggeredRef.current = true;
                fireworksEngineRef.current.triggerMaxBoomSaluteFinale(londonLaunchPool, isLoudOk);
              } else if (totalSecFloat >= 720.0 && totalSecFloat < 751.0) {
                // GRAN FINAL COM FOGOS SALUTE (00:12:00 a 00:12:30)
                if (nyeEyeShowTimerRef.current <= 0 && londonLaunchPool.length > 0) {
                  nyeEyeShowTimerRef.current = 0.16;
                  const cur = nyeEyePodCursorRef.current++;
                  if (roofSites.length > 0) {
                    const rs = roofSites[cur % roofSites.length];
                    fireworksEngineRef.current.launchDirectionalMine(
                      rs.x,
                      rs.y,
                      rs.z,
                      rs.dirX * 0.65,
                      0.95,
                      rs.dirZ * 0.65,
                      [0xffffff, 0xfef9c3, 0xfacc15],
                      'super_hiper_mega',
                      isLoudOk
                    );
                  }
                  const gSite = londonLaunchPool[cur % londonLaunchPool.length];
                  fireworksEngineRef.current.launchDirectionalMine(
                    gSite.x,
                    gSite.y + 0.4,
                    gSite.z,
                    (Math.random() - 0.5) * 0.28,
                    1.0,
                    (Math.random() - 0.5) * 0.28,
                    [0xffffff, 0xfef9c3, 0xfacc15],
                    'super_hiper_mega',
                    isLoudOk
                  );
                }

                if (nyeEyeAerialTimerRef.current <= 0 && londonLaunchPool.length > 0) {
                  nyeEyeAerialTimerRef.current = 0.13;
                  for (let sb = 0; sb < 2; sb++) {
                    const sSite = londonLaunchPool[Math.floor(Math.random() * londonLaunchPool.length)];
                    fireworksEngineRef.current.launchCustomAerialShell(
                      'salute',
                      sSite.x + (Math.random() - 0.5) * 6,
                      sSite.y + 0.9,
                      sSite.z + (Math.random() - 0.5) * 6,
                      (Math.random() - 0.5) * 22,
                      58 + Math.random() * 20,
                      (Math.random() - 0.5) * 22,
                      [0xffffff, 0xfef9c3, 0xfacc15],
                      'super_hiper_mega',
                      sb === 0 ? isLoudOk : false,
                      1.15 + Math.random() * 0.35
                    );
                  }
                }
              } else if (totalSecFloat < 720.0) {
                // Queima de fogos tradicional de Londres (00:00:00 a 00:12:00)
                let phaseInterval = 0.36;
                let aerialInterval = 0.44;
                let eraColors = [0xffffff, 0x3b82f6, 0xef4444, 0xfbbf24];
                let caliber: FireworkCaliber = 'hiper';
                let aerialTypes: FireworkTypeId[] = ['peonia', 'crisantemo', 'strobe', 'crackle', 'crossette'];

                if (totalSec < 48) {
                  phaseInterval = 0.52;
                  aerialInterval = 0.48;
                  eraColors = [0xffffff, 0x3b82f6, 0xef4444, 0xfbbf24];
                  caliber = 'hiper';
                  aerialTypes = ['peonia', 'crisantemo', 'cometa', 'strobe'];
                } else if (totalSec < 120) {
                  phaseInterval = 0.28;
                  aerialInterval = 0.32;
                  eraColors = [0xffffff, 0x3b82f6, 0xef4444, 0xfbbf24];
                  caliber = 'mega';
                  aerialTypes = ['strobe', 'peonia', 'crisantemo', 'crossette', 'crackle', 'cometa'];
                } else if (totalSec < 240) {
                  phaseInterval = 0.3;
                  aerialInterval = 0.35;
                  eraColors = [0x22c55e, 0xfacc15, 0xffffff];
                  caliber = 'hiper';
                  aerialTypes = ['peonia', 'crisantemo', 'strobe', 'palmeira', 'bouquet', 'crackle'];
                } else if (totalSec < 360) {
                  phaseInterval = 0.22;
                  aerialInterval = 0.26;
                  eraColors = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899, 0x22c55e, 0xa855f7];
                  caliber = 'super_hiper_mega';
                  aerialTypes = ['crisantemo', 'crackle', 'crossette', 'bouquet', 'rojao_16x1', 'dalia'];
                } else if (totalSec < 480) {
                  phaseInterval = 0.28;
                  aerialInterval = 0.32;
                  eraColors = [0xec4899, 0xf43f5e, 0xffb7c5, 0xffffff];
                  caliber = 'hiper';
                  aerialTypes = ['strobe', 'peonia', 'chorao', 'coracao', 'flor_lotus'];
                } else if (totalSec < 600) {
                  phaseInterval = 0.22;
                  aerialInterval = 0.26;
                  eraColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7, 0xec4899];
                  caliber = 'super_hiper_mega';
                  aerialTypes = ['bouquet', 'crisantemo', 'dalia', 'anel', 'borboleta', 'peonia'];
                } else if (totalSec < 630) {
                  phaseInterval = 0.36;
                  aerialInterval = 0.38;
                  eraColors = [0xe2e8f0, 0xfbbf24, 0xffffff];
                  caliber = 'hiper';
                  aerialTypes = ['cascata', 'salgueiro', 'chuva_prata', 'chuva_ouro', 'coroa_brocade'];
                } else {
                  phaseInterval = 0.18;
                  aerialInterval = 0.22;
                  eraColors = [0xffffff, 0xfbbf24, 0xef4444, 0x3b82f6, 0x22c55e, 0xec4899];
                  caliber = 'super_hiper_mega';
                  aerialTypes = ['peonia', 'crisantemo', 'coroa_brocade', 'crackle', 'bouquet'];
                }

                if (nyeEyeShowTimerRef.current <= 0 && londonLaunchPool.length > 0) {
                  nyeEyeShowTimerRef.current = phaseInterval;
                  const cur = nyeEyePodCursorRef.current++;
                  const site = londonLaunchPool[cur % londonLaunchPool.length];
                  const colA = eraColors[cur % eraColors.length];
                  const colB = eraColors[(cur + 2) % eraColors.length];
                  fireworksEngineRef.current.launchDirectionalMine(
                    site.x,
                    site.y + 0.4,
                    site.z,
                    (Math.random() - 0.5) * 0.35,
                    1.0,
                    (Math.random() - 0.5) * 0.35,
                    [colA, 0xffffff, colB],
                    caliber,
                    isLoudOk
                  );
                }

                if (nyeEyeAerialTimerRef.current <= 0 && londonLaunchPool.length > 0) {
                  nyeEyeAerialTimerRef.current = aerialInterval * (0.8 + Math.random() * 0.4);
                  const cur = nyeEyePodCursorRef.current;
                  const site = londonLaunchPool[Math.floor(Math.random() * londonLaunchPool.length)];
                  const typeId = aerialTypes[Math.floor(Math.random() * aerialTypes.length)];
                  const c1 = eraColors[cur % eraColors.length];
                  const c2 = eraColors[(cur + 1) % eraColors.length];
                  const c3 = eraColors[(cur + 2) % eraColors.length];
                  fireworksEngineRef.current.launchCustomAerialShell(
                    typeId,
                    site.x + (Math.random() - 0.5) * 5,
                    site.y + 0.8,
                    site.z + (Math.random() - 0.5) * 5,
                    (Math.random() - 0.5) * 20,
                    54 + Math.random() * 18,
                    (Math.random() - 0.5) * 18,
                    [c1, c2, c3, 0xffffff],
                    caliber,
                    isLoudOk,
                    1.45 + Math.random() * 0.45
                  );
                }
              }
            }

            // Behind Big Ben SE Spectator Strip: Launch rolling XXxXX rojoes & rockets during NYE/celebrations
            const rearSites = realCityHandleRef.current.getBigBenRearCrowdSites();
            if (
              rearSites.length > 0 &&
              (isNyeEyeShowWindow ||
                isStrikeCountdownSec ||
                isLondonCovidTraditionalShowWindow ||
                baseSeasonalState.fireworksActive) &&
              !(isNyeEyeShowWindow && totalSecFloat >= 718.6) &&
              !(isLondonCovidTraditionalShowWindow && totalSecFloat >= 720)
            ) {
              rearCrowdRocketTimerRef.current -= deltaSec;
              if (rearCrowdRocketTimerRef.current <= 0) {
                rearCrowdRocketTimerRef.current =
                  isNyeEyeShowWindow || isStrikeCountdownSec || isLondonCovidTraditionalShowWindow
                    ? 0.52 + Math.random() * 0.45
                    : 1.35 + Math.random() * 1.1;
                const bursts = isNyeEyeShowWindow || isLondonCovidTraditionalShowWindow ? 2 : 1;
                for (let rb = 0; rb < bursts; rb++) {
                  const rSite = rearSites[Math.floor(Math.random() * rearSites.length)];
                  fireworksEngineRef.current.launchRearCrowdRocketBurst(rSite, isLoudOk);
                }
              }
            }

            // Suppress generic random shells while NYE choreographed show runs (manual 'festival' still allowed)
            const suppressGenericForChoreographedNye =
              (isNyeEyeShowWindow || isLondonCovidTraditionalShowWindow) &&
              fireworksFrequencyRef.current !== 'festival';
            const effectiveSeasonal = suppressGenericForChoreographedNye
              ? { ...baseSeasonalState, fireworksActive: false }
              : baseSeasonalState;

            const activeCam = cameraRef.current;
            if (activeCam) {
              camRightVecRef.current.set(1, 0, 0).applyQuaternion(activeCam.quaternion);
            }
            const allBuildingSites = realCityHandleRef.current.getAllBuildingRooftopSites
              ? realCityHandleRef.current.getAllBuildingRooftopSites()
              : realCityHandleRef.current.fireworkLaunchSites;

            fireworksEngineRef.current.update(
              deltaSec,
              effectiveSeasonal,
              suppressGenericForChoreographedNye
                ? []
                : effectiveSeasonal.frequencyPreset === 'festival'
                  ? allBuildingSites
                  : sites,
              weatherPhysicsRef.current.windSpeedKmh,
              weatherPhysicsRef.current.windDirectionDeg,
              solarAltitudeRef.current,
              true,
              activeCam ? activeCam.position : undefined,
              activeCam ? camRightVecRef.current : undefined,
              allBuildingSites
            );
            if (isBigBenInteriorActive) {
              // Hidden during isolated Big Ben interior pass, shown during offscreen TV render pass below
              fireworksEngineRef.current.group.visible = false;
            }
          }
          if (!isAnyBuildingInteriorActive) {
            ambientAudioRef.current?.setActiveScene(true);
            ambientAudioRef.current?.update(deltaSec, {
              active: true,
              biome: realCityHandleRef.current.geographyProfile.ambientBiome,
              windSpeedKmh: weatherPhysicsRef.current.windSpeedKmh,
              precipKind: weatherPhysicsRef.current.precipKind,
              hasLightning: Boolean(weatherPhysicsRef.current.hasLightning),
              solarAltitudeDeg: solarAltitudeRef.current,
              temperatureC: liveWeatherRef.current?.temperatureC ?? 23,
              cameraAltitudeM: cameraRef.current ? Math.max(0, cameraRef.current.position.y) : 1.7,
            });
          }
        } else if (!isBigBenInteriorActive && isInteractiveTheme(sceneThemeRef.current)) {
          if (sceneThemeRef.current === 'solar_time' && solarTimeHandleRef.current) {
            solarTimeHandleRef.current.updateSolarTimeScene({
              solarAltitudeDeg: solarAltitudeRef.current,
              solarAzimuthDeg: solarAzRef.current,
              lightVector3D: lightVectorRef.current,
              lstMinutes: lstMinutesRef.current,
              civilHours: civilHoursRef.current,
              localCivilTimeMs: localCivilDateRef.current.getTime(),
              civilOffsetHours: civilOffsetHoursRef.current,
              timezoneAbbrev: timezoneAbbrevRef.current,
              timeZoneId: timeZoneIdRef.current,
              isDst: isDstRef.current,
              equatorialMeridianMode: equatorialMeridianModeRef.current,
              digitalMeridianMode: digitalSolarMeridianModeRef.current,
              digitalTargetMeridianDeg: digitalSolarTargetMeridianDegRef.current,
              digitalMonumentSizeMeters: digitalSolarSizeMetersRef.current,
              eotMinutes: eotMinutesRef.current,
              latitude: solarLatRef.current,
              longitude: solarLngRef.current,
              declinationDeg: solarDeclinationRef.current,
              seasonName: seasonNameRef.current,
              eqCrowdEnabled: eqCrowdEnabledRef.current,
              version: solarClockVersionRef.current,
              wallAzimuthDeg: solarWallAzimuthRef.current,
              floorAzimuthDeg: solarFloorAzimuthRef.current,
              elapsedSec: skyMaterialRef.current.uniforms.time.value,
              deltaSec,
            });
            if (fireworksEngineRef.current) {
              const crowdSites = solarTimeHandleRef.current.getEquatorialFireworkSites();
              const isEqUniversal =
                solarClockVersionRef.current === 'equatorial_universal' &&
                eqCrowdEnabledRef.current;
              const showCrowdFireworks = isEqUniversal && crowdSites.length > 0;
              if (showCrowdFireworks) {
                eqCrowdFireworkTimerRef.current -= deltaSec;
                if (eqCrowdFireworkTimerRef.current <= 0) {
                  const bursts = crowdSites.length >= 20 ? 2 : 1;
                  for (let b = 0; b < bursts; b++) {
                    const site = crowdSites[Math.floor(Math.random() * crowdSites.length)];
                    fireworksEngineRef.current.launchCrowdCelebrationBurst(
                      site,
                      fireworksAudioEnabledRef.current
                    );
                  }
                  eqCrowdFireworkTimerRef.current =
                    crowdSites.length >= 20
                      ? 0.48 + Math.random() * 0.42
                      : 1.05 + Math.random() * 0.8;
                }
              }
              const fwStats = fireworksEngineRef.current.getStats();
              const hasLingeringEqFx =
                isEqUniversal && (fwStats.activeParticles > 0 || fwStats.activeRockets > 0);
              if (showCrowdFireworks || hasLingeringEqFx) {
                const activeCam = cameraRef.current;
                if (activeCam) {
                  camRightVecRef.current.set(1, 0, 0).applyQuaternion(activeCam.quaternion);
                }
                fireworksEngineRef.current.update(
                  deltaSec,
                  EQ_CROWD_FIREWORK_STATE,
                  [],
                  weatherPhysicsRef.current.windSpeedKmh,
                  weatherPhysicsRef.current.windDirectionDeg,
                  solarAltitudeRef.current,
                  true,
                  activeCam ? activeCam.position : undefined,
                  activeCam ? camRightVecRef.current : undefined
                );
              } else {
                fireworksEngineRef.current.group.visible = false;
              }
            }
          } else if (sceneThemeRef.current === 'stonehenge' && stonehengeHandleRef.current) {
            if (stonehengeReportRef.current) {
              stonehengeHandleRef.current.updateStonehengeScene({
                report: stonehengeReportRef.current,
                solarAltitudeDeg: solarAltitudeRef.current,
                solarAzimuthDeg: solarAzRef.current,
                elapsedSec: skyMaterialRef.current.uniforms.time.value,
                deltaSec,
              });
            }
          } else {
            const activeHandle =
              sceneThemeRef.current === 'city_cars'
                ? cityCarsHandleRef.current
                : sceneThemeRef.current === 'city_people'
                  ? cityPeopleHandleRef.current
                  : sceneThemeRef.current === 'farm'
                    ? farmHandleRef.current
                    : sceneThemeRef.current === 'geo_local'
                      ? geoLocalHandleRef.current
                      : null;

            if (activeHandle) {
              const signalState = activeHandle.updateCityState(
                solarAltitudeRef.current,
                skyMaterialRef.current.uniforms.time.value,
                deltaSec
              );
              if (
                onTrafficSignalChangeRef.current &&
                (signalState.ew !== lastSignalSentRef.current.ew ||
                  signalState.ns !== lastSignalSentRef.current.ns)
              ) {
                lastSignalSentRef.current = signalState;
                onTrafficSignalChangeRef.current(signalState);
              }
            } else if (sceneThemeRef.current === 'default') {
              if (defaultHouseWinMatRef.current) {
                defaultHouseWinMatRef.current.emissiveIntensity =
                  solarAltitudeRef.current <= -3.5 ? 1.35 : 0.0;
              }
              const elSec = skyMaterialRef.current.uniforms.time.value;
              const vDt = Math.max(0.001, Math.min(0.1, deltaSec || 0.016));
              for (let i = 0; i < defaultVisitors.length; i++) {
                const dv = defaultVisitors[i];
                if (dv.waypoints && dv.waypoints.length >= 2) {
                  const [tx, tz] = dv.waypoints[dv.wpIdx];
                  const dx = tx - dv.posX;
                  const dz = tz - dv.posZ;
                  const dist = Math.hypot(dx, dz);
                  if (dist < 0.25) {
                    dv.wpIdx = (dv.wpIdx + 1) % dv.waypoints.length;
                  } else {
                    const step = Math.min(dist, dv.speedMps * vDt);
                    dv.posX += (dx / dist) * step;
                    dv.posZ += (dz / dist) * step;
                    const targetYaw = Math.atan2(dx, dz);
                    let diff = (targetYaw - dv.yaw) % (Math.PI * 2);
                    if (diff > Math.PI) diff -= Math.PI * 2;
                    if (diff < -Math.PI) diff += Math.PI * 2;
                    dv.yaw += diff * Math.min(1, vDt * 6);
                    dv.walkPhase += dv.speedMps * vDt * 3.85;
                  }
                  dv.human.root.position.set(dv.posX, 0, dv.posZ);
                  dv.human.root.rotation.y = dv.yaw;
                  animateHyperRealisticHuman(dv.human, {
                    mode: 'walk',
                    elapsedSec: elSec,
                    walkPhase: dv.walkPhase,
                    phaseOffset: dv.phaseOffset,
                  });
                } else {
                  if (dv.human.phoneScreen) dv.human.phoneScreen.visible = dv.idleMode === 'record_camera';
                  animateHyperRealisticHuman(dv.human, {
                    mode: dv.idleMode,
                    elapsedSec: elSec,
                    walkPhase: 0,
                    phaseOffset: dv.phaseOffset,
                  });
                }
              }
            }
          }
        }

        if (isBigBenInteriorActive || (sceneThemeRef.current !== 'city_real' && !(sceneThemeRef.current === 'solar_time' && solarClockVersionRef.current === 'equatorial_universal' && eqCrowdEnabledRef.current))) {
          if (fireworksEngineRef.current) {
            fireworksEngineRef.current.group.visible = false;
          }
        }
        if (isAnyBuildingInteriorActive || sceneThemeRef.current !== 'city_real') {
          ambientAudioRef.current?.setActiveScene(false);
        }
      }

      // Keep sky dome & optical-infinity Sun anchored around active camera at any altitude (up to 11 km)
      if (cameraRef.current) {
        const camPos = cameraRef.current.position;
        const inLandscape = Boolean(landscapeGroupRef.current?.visible);
        if (inLandscape) {
          if (skyMeshRef.current) {
            skyMeshRef.current.position.copy(camPos);
          }
          if (sunMeshRef.current && sunMeshRef.current.visible) {
            const lv = lightVectorRef.current;
            sunMeshRef.current.position.set(
              camPos.x + lv.x * 11000,
              camPos.y + lv.y * 11000,
              camPos.z + lv.z * 11000
            );
          }
          if (moonMeshRef.current && moonMeshRef.current.visible && moonStateRef.current) {
            const mv = moonStateRef.current.lightVector3D;
            moonMeshRef.current.position.set(
              camPos.x + mv.x * 10500,
              camPos.y + mv.y * 10500,
              camPos.z + mv.z * 10500
            );
            moonMeshRef.current.lookAt(camPos);
          }
          // Animate Realistic 3D Weather Precipitation, Wind Vector & Double-Stroke Lightning
          const wp = weatherPhysicsRef.current;
          const elapsedWeatherSec = skyMaterialRef.current ? skyMaterialRef.current.uniforms.time.value : 0;
          const windRad = (wp.windDirectionDeg * Math.PI) / 180;
          // Meteorological wind_direction_from -> motion vector toward opposite azimuth
          const windSpeedMs = Math.max(0.5, wp.windSpeedKmh / 3.6);
          const windVecX = -Math.sin(windRad) * windSpeedMs;
          const windVecZ = -Math.cos(windRad) * windSpeedMs;

          const isLiquidRain =
            wp.precipKind === 'drizzle' || wp.precipKind === 'rain' || wp.precipKind === 'heavy_rain';
          const isParticlePrecip =
            wp.precipKind === 'snow' || wp.precipKind === 'hail' || wp.precipKind === 'sand';

          if (rainLinesRef.current) {
            if (isLiquidRain && wp.precipIntensity > 0.01) {
              rainLinesRef.current.visible = true;
              const rMat = rainLinesRef.current.material as THREE.LineBasicMaterial;
              const isDrizzle = wp.precipKind === 'drizzle';
              rMat.color.setHex(isDrizzle ? 0xe2e8f0 : 0xcbd5e1);
              rMat.opacity = Math.min(0.62, (isDrizzle ? 0.20 : 0.28) + wp.precipIntensity * 0.34);

              const rAttr = rainLinesRef.current.geometry.attributes.position as THREE.BufferAttribute;
              const rArr = rAttr.array as Float32Array;
              const fallSpeed = isDrizzle ? 13 : 24 + wp.precipIntensity * 14;
              const streakLen = isDrizzle ? 0.45 : 0.95 + wp.precipIntensity * 0.75;
              const dx = windVecX * 0.55;
              const dz = windVecZ * 0.55;
              const streakTiltX = (dx / fallSpeed) * streakLen;
              const streakTiltZ = (dz / fallSpeed) * streakLen;
              const activeDrops = Math.min(rArr.length / 6, Math.round(220 + wp.precipIntensity * 880));

              for (let i = 0; i < rArr.length / 6; i++) {
                if (i >= activeDrops) {
                  rArr[i * 6 + 1] = -999;
                  rArr[i * 6 + 4] = -999;
                  continue;
                }
                let x = rArr[i * 6] + dx * deltaSec;
                let y = rArr[i * 6 + 1] - fallSpeed * deltaSec;
                let z = rArr[i * 6 + 2] + dz * deltaSec;

                if (y < camPos.y - 5 || y < -100) y = camPos.y + 34 + Math.random() * 8;
                if (y > camPos.y + 44) y = camPos.y + 36;
                if (x > camPos.x + 42) x -= 84;
                if (x < camPos.x - 42) x += 84;
                if (z > camPos.z + 42) z -= 84;
                if (z < camPos.z - 42) z += 84;

                rArr[i * 6] = x;
                rArr[i * 6 + 1] = y;
                rArr[i * 6 + 2] = z;
                rArr[i * 6 + 3] = x + streakTiltX;
                rArr[i * 6 + 4] = y - streakLen;
                rArr[i * 6 + 5] = z + streakTiltZ;
              }
              rAttr.needsUpdate = true;
            } else {
              rainLinesRef.current.visible = false;
            }
          }

          if (weatherParticlesRef.current) {
            if (isParticlePrecip && wp.precipIntensity > 0.01) {
              weatherParticlesRef.current.visible = true;
              const pMat = weatherParticlesRef.current.material as THREE.PointsMaterial;
              const isSnow = wp.precipKind === 'snow';
              const isHail = wp.precipKind === 'hail';
              const isSand = wp.precipKind === 'sand';
              pMat.color.setHex(isSnow ? 0xffffff : isHail ? 0xe0f2fe : 0xeab308);
              pMat.size = isSnow ? 0.42 : isHail ? 0.30 : 0.38;
              pMat.opacity = isSand ? 0.25 + wp.precipIntensity * 0.45 : 0.35 + wp.precipIntensity * 0.55;

              const attr = weatherParticlesRef.current.geometry.attributes.position as THREE.BufferAttribute;
              const arr = attr.array as Float32Array;
              const fallSpeed = isSnow ? 2.4 : isHail ? 32 : 1.6;
              const windScale = isSand ? 1.35 : isSnow ? 0.48 : 0.35;
              const count = Math.min(arr.length / 3, Math.round(280 + wp.precipIntensity * 1320));

              for (let i = 0; i < count; i++) {
                const flutter = isSnow ? Math.sin(elapsedWeatherSec * 2.1 + i * 0.7) * 1.4 : 0;
                let x = arr[i * 3] + (windVecX * windScale + flutter) * deltaSec;
                let y = arr[i * 3 + 1] - fallSpeed * deltaSec;
                let z = arr[i * 3 + 2] + (windVecZ * windScale + flutter * 0.6) * deltaSec;

                if (y < camPos.y - 6) y = camPos.y + 38;
                if (y > camPos.y + 42) y = camPos.y + 38;
                if (x > camPos.x + 45) x -= 90;
                if (x < camPos.x - 45) x += 90;
                if (z > camPos.z + 45) z -= 90;
                if (z < camPos.z - 45) z += 90;

                arr[i * 3] = x;
                arr[i * 3 + 1] = y;
                arr[i * 3 + 2] = z;
              }
              attr.needsUpdate = true;
            } else {
              weatherParticlesRef.current.visible = false;
            }
          }

          // Realistic Double-Stroke Lightning Flash during Thunderstorm
          if (wp.hasLightning) {
            lightningTimerRef.current -= deltaSec;
            if (lightningTimerRef.current <= 0) {
              lightningTimerRef.current = 3.2 + Math.random() * 5.8;
              lightningFlashRef.current = 1.0;
            }
          }
          if (lightningFlashRef.current > 0.005) {
            lightningFlashRef.current = Math.max(0, lightningFlashRef.current - deltaSec * 4.2);
            const flash = lightningFlashRef.current > 0.55
              ? 1.0
              : lightningFlashRef.current > 0.38
                ? 0.25
                : lightningFlashRef.current * 1.8;
            if (skyMaterialRef.current) {
              skyMaterialRef.current.uniforms.uLightningFlash.value = flash;
            }
            if (sunLightRef.current) {
              sunLightRef.current.intensity = Math.max(sunLightRef.current.intensity, flash * 4.2);
            }
            if (hemiLightRef.current) {
              hemiLightRef.current.intensity = Math.max(hemiLightRef.current.intensity, 0.35 + flash * 1.35);
            }
          } else if (skyMaterialRef.current && skyMaterialRef.current.uniforms.uLightningFlash.value !== 0) {
            skyMaterialRef.current.uniforms.uLightningFlash.value = 0;
          }

          if (rainbowMeshRef.current) {
            const showRainbow = Boolean(wp.hasRainbow) && solarAltitudeRef.current > 0 && solarAltitudeRef.current < 42;
            rainbowMeshRef.current.visible = showRainbow;
            if (showRainbow) {
              const lv = lightVectorRef.current;
              rainbowMeshRef.current.position.set(
                camPos.x - lv.x * 260,
                Math.max(2, camPos.y - 12),
                camPos.z - lv.z * 260
              );
              rainbowMeshRef.current.lookAt(camPos.x, rainbowMeshRef.current.position.y, camPos.z);
            }
          }
          const camY = Math.max(0, camPos.y);
          const desiredNear = camY > 350 ? Math.min(2.5, Math.max(0.35, camY * 0.00028)) : 0.25;
          const desiredFar = Math.max(36000, camY * 3.0 + 26000);
          if (
            Math.abs(cameraRef.current.far - desiredFar) > 400 ||
            Math.abs(cameraRef.current.near - desiredNear) > 0.15
          ) {
            cameraRef.current.near = desiredNear;
            cameraRef.current.far = desiredFar;
            cameraRef.current.updateProjectionMatrix();
          }
          const inBigBenOnly = bigBenInteriorViewRef.current !== 'none';
          if (sceneRef.current?.fog) {
            (sceneRef.current.fog as THREE.FogExp2).density =
              inBigBenOnly
                ? 0
                : baseFogDensityRef.current / (1 + Math.max(0, camY - 120) * 0.022);
          }
          if (inBigBenOnly) {
            if (rainLinesRef.current) rainLinesRef.current.visible = false;
            if (weatherParticlesRef.current) weatherParticlesRef.current.visible = false;
          }
        } else {
          if (skyMeshRef.current) skyMeshRef.current.position.set(0, 0, 0);
          if (Math.abs(cameraRef.current.far - 1600) > 50 || Math.abs(cameraRef.current.near - 0.1) > 0.05) {
            cameraRef.current.near = 0.1;
            cameraRef.current.far = 1600;
            cameraRef.current.updateProjectionMatrix();
          }
          if (sceneRef.current?.fog) {
            (sceneRef.current.fog as THREE.FogExp2).density = 0;
          }
          if (realEarthHandleRef.current) {
            realEarthHandleRef.current.updateSunAndClouds(
              globeSunDirRef.current.x,
              globeSunDirRef.current.y,
              globeSunDirRef.current.z,
              deltaSec
            );
          }
        }
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        // Offscreen live broadcast render pass from Big Ben's NW rooftop camera toward London Eye
        const inInteriorTvPass =
          viewModeRef.current === 'landscape' &&
          bigBenInteriorViewRef.current !== 'none' &&
          sceneThemeRef.current === 'city_real' &&
          Boolean(realCityHandleRef.current) &&
          Boolean(bigBenInteriorHandleRef.current) &&
          Boolean(tvRenderTargetRef.current) &&
          Boolean(tvCameraRef.current);

        if (inInteriorTvPass && realCityHandleRef.current && bigBenInteriorHandleRef.current && tvRenderTargetRef.current && tvCameraRef.current) {
          tvRenderFrameCounter++;
          const curCivilMs = localCivilDateRef.current.getTime();
          if (
            !wasInInteriorQuadPass ||
            (!wasQuadPowered && frameTelao4Powered) ||
            (Number.isFinite(lastQuadCivilMs) && Math.abs(curCivilMs - lastQuadCivilMs) > 3500)
          ) {
            quadCamSeedMask = 0b1111;
          }
          wasInInteriorQuadPass = true;
          wasQuadPowered = frameTelao4Powered;
          lastQuadCivilMs = curCivilMs;

          const runRoofTv = !isSoftwareGl || tvRenderFrameCounter % 3 === 1;
          const runQuadCam =
            frameTelao4Powered &&
            Boolean(quadRenderTargetRef.current) &&
            Boolean(quadCameraRef.current) &&
            (!isSoftwareGl || tvRenderFrameCounter % 3 === 2 || quadCamSeedMask === 0b1111);

          if (!frameTelao4Powered) {
            quadHasAllFourOnce = false;
            quadCamSeedMask = 0b1111;
            bigBenInteriorHandleRef.current.setQuadBroadcastTexture(null);
          }

          if (runRoofTv || runQuadCam) {
            const prevCityVis = realCityHandleRef.current.cityGroup.visible;
            const prevIntVis = bigBenInteriorHandleRef.current.group.visible;
            const prevHorizVis = earthHorizonMeshRef.current?.visible ?? true;
            const prevFwVis = fireworksEngineRef.current?.group.visible ?? false;
            const fogObj = sceneRef.current.fog as THREE.FogExp2 | null;
            const prevFogDensity = fogObj ? fogObj.density : 0;
            const prevSkyX = skyMeshRef.current ? skyMeshRef.current.position.x : 0;
            const prevSkyY = skyMeshRef.current ? skyMeshRef.current.position.y : 0;
            const prevSkyZ = skyMeshRef.current ? skyMeshRef.current.position.z : 0;

            bigBenInteriorHandleRef.current.group.visible = false;
            realCityHandleRef.current.cityGroup.visible = true;
            if (earthHorizonMeshRef.current) earthHorizonMeshRef.current.visible = true;
            if (fireworksEngineRef.current) fireworksEngineRef.current.group.visible = true;
            if (fogObj) fogObj.density = baseFogDensityRef.current;

            if (runRoofTv) {
              const hasPose = realCityHandleRef.current.getBigBenRoofCameraPose(_tvCamPos, _tvCamTarget);
              if (hasPose) {
                tvCameraRef.current.position.copy(_tvCamPos);
                tvCameraRef.current.lookAt(_tvCamTarget);
                tvCameraRef.current.updateMatrixWorld(true);
                if (skyMeshRef.current) skyMeshRef.current.position.copy(_tvCamPos);

                rendererRef.current.setRenderTarget(tvRenderTargetRef.current);
                rendererRef.current.clear();
                rendererRef.current.render(sceneRef.current, tvCameraRef.current);
                rendererRef.current.setRenderTarget(null);

                bigBenInteriorHandleRef.current.setBroadcastTexture(tvRenderTargetRef.current.texture);
              }
            }

            if (runQuadCam && quadRenderTargetRef.current && quadCameraRef.current) {
              const quadRT = quadRenderTargetRef.current;
              const qCam = quadCameraRef.current;
              const rw = quadRT.width;
              const rh = quadRT.height;
              const qw = rw >> 1;
              const qh = rh >> 1;
              const prevQuadCamVis = realCityHandleRef.current.setBigBenQuadCamMeshesVisible(false);
              const passes = !isSoftwareGl && quadCamSeedMask !== 0 ? 4 : 1;
              let renderedAny = false;

              for (let p = 0; p < passes; p++) {
                const qIdx = (quadCamCursor % 4) as 0 | 1 | 2 | 3;
                quadCamCursor = (quadCamCursor + 1) % 4;

                const qFov = realCityHandleRef.current.getBigBenQuadCameraPose(
                  qIdx,
                  _tvCamPos,
                  _tvCamTarget
                );
                if (qFov !== null) {
                  renderedAny = true;
                  quadCamSeedMask &= ~(1 << qIdx);
                  if (Math.abs(qCam.fov - qFov) > 0.05) {
                    qCam.fov = qFov;
                    qCam.updateProjectionMatrix();
                  }
                  qCam.position.copy(_tvCamPos);
                  qCam.lookAt(_tvCamTarget);
                  qCam.updateMatrixWorld(true);
                  if (skyMeshRef.current) skyMeshRef.current.position.copy(_tvCamPos);

                  const vx = qIdx === 1 || qIdx === 3 ? qw : 0;
                  const vy = qIdx === 0 || qIdx === 1 ? qh : 0;
                  quadRT.scissorTest = true;
                  quadRT.viewport.set(vx, vy, qw, qh);
                  quadRT.scissor.set(vx, vy, qw, qh);

                  rendererRef.current.setRenderTarget(quadRT);
                  rendererRef.current.clear();
                  rendererRef.current.render(sceneRef.current, qCam);
                }
              }

              quadRT.scissorTest = false;
              quadRT.viewport.set(0, 0, rw, rh);
              quadRT.scissor.set(0, 0, rw, rh);
              rendererRef.current.setRenderTarget(null);
              realCityHandleRef.current.setBigBenQuadCamMeshesVisible(prevQuadCamVis);

              if (renderedAny && quadCamSeedMask === 0) {
                quadHasAllFourOnce = true;
              }
              if (quadHasAllFourOnce) {
                bigBenInteriorHandleRef.current.setQuadBroadcastTexture(quadRT.texture);
              }
            }

            bigBenInteriorHandleRef.current.group.visible = prevIntVis;
            realCityHandleRef.current.cityGroup.visible = prevCityVis;
            if (earthHorizonMeshRef.current) earthHorizonMeshRef.current.visible = prevHorizVis;
            if (fireworksEngineRef.current) fireworksEngineRef.current.group.visible = prevFwVis;
            if (skyMeshRef.current) skyMeshRef.current.position.set(prevSkyX, prevSkyY, prevSkyZ);
            if (fogObj) fogObj.density = prevFogDensity;
          }
        } else {
          wasInInteriorQuadPass = false;
          wasQuadPowered = false;
          quadHasAllFourOnce = false;
          quadCamSeedMask = 0b1111;
          bigBenInteriorHandleRef.current?.setBroadcastTexture(null);
          bigBenInteriorHandleRef.current?.setQuadBroadcastTexture(null);
        }

        if (!isSoftwareGl && visualStyleRef.current === 'gta_vice_city') {
          if (!composerRef.current) {
            const cw = container?.clientWidth || window.innerWidth;
            const ch = container?.clientHeight || window.innerHeight;
            const composer = new EffectComposer(rendererRef.current);
            composer.addPass(new RenderPass(sceneRef.current, cameraRef.current));
            const bloomPass = new UnrealBloomPass(
              new THREE.Vector2(cw, ch),
              0.34,
              0.72,
              0.78
            );
            bloomPassRef.current = bloomPass;
            composer.addPass(bloomPass);
            composer.addPass(new OutputPass());
            const vicePass = new ShaderPass(ViceCityGradeShader);
            viceCityPassRef.current = vicePass;
            composer.addPass(vicePass);
            composerRef.current = composer;
          }
          if (viceCityPassRef.current && skyMaterialRef.current) {
            viceCityPassRef.current.uniforms.uTime.value =
              skyMaterialRef.current.uniforms.time.value;
          }
          composerRef.current.render();
        } else if (comparisonSlotsRef.current && comparisonSlotsRef.current.length === 4) {
          const w = rendererRef.current.domElement.width;
          const h = rendererRef.current.domElement.height;
          // Cada um dos 4 vídeos ocupa exatamente 48% da escala horizontal e 48% vertical
          const qW = Math.round(w * 0.48);
          const qH = Math.round(h * 0.48);
          const padX = Math.max(2, Math.floor((w - 2 * qW) * 0.2));
          const padY = Math.max(2, Math.floor((h - 2 * qH) * 0.2));

          // Limpa toda a tela em preto/slate antes de renderizar os 4 quadros de 48%
          rendererRef.current.setScissorTest(false);
          rendererRef.current.setViewport(0, 0, w, h);
          rendererRef.current.setClearColor(0x020617, 1);
          rendererRef.current.clear();

          cameraRef.current.aspect = qW / Math.max(1, qH);
          cameraRef.current.updateProjectionMatrix();

          rendererRef.current.setScissorTest(true);

          // WebGL viewport coordinates: y=0 é a borda inferior
          // Slot 0 (Superior Esquerdo), Slot 1 (Superior Direito), Slot 2 (Inferior Esquerdo), Slot 3 (Inferior Direito)
          const quadVps = [
            { x: padX, y: h - padY - qH, w: qW, h: qH },
            { x: w - padX - qW, y: h - padY - qH, w: qW, h: qH },
            { x: padX, y: padY, w: qW, h: qH },
            { x: w - padX - qW, y: padY, w: qW, h: qH },
          ];

          for (let i = 0; i < 4; i++) {
            const slot = comparisonSlotsRef.current[i];
            const vp = quadVps[i];
            applySlotSolarState(slot.solarResults);
            rendererRef.current.setViewport(vp.x, vp.y, vp.w, vp.h);
            rendererRef.current.setScissor(vp.x, vp.y, vp.w, vp.h);
            rendererRef.current.render(sceneRef.current, cameraRef.current);
          }

          rendererRef.current.setScissorTest(false);
          rendererRef.current.setViewport(0, 0, w, h);
          applySlotSolarState(solarResultsLatestRef.current);
        } else {
          rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
      }

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        animFrameIdRef.current = requestAnimationFrame(animate);
      }
    }

    renderImmediateFrameRef.current = () => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
      applySlotSolarState(solarResultsLatestRef.current);
      if (!isSoftwareGl && visualStyleRef.current === 'gta_vice_city' && composerRef.current) {
        if (viceCityPassRef.current && skyMaterialRef.current) {
          viceCityPassRef.current.uniforms.uTime.value =
            skyMaterialRef.current.uniforms.time.value;
        }
        composerRef.current.render();
      } else if (comparisonSlotsRef.current && comparisonSlotsRef.current.length === 4) {
        const w = rendererRef.current.domElement.width;
        const h = rendererRef.current.domElement.height;
        const qW = Math.round(w * 0.48);
        const qH = Math.round(h * 0.48);
        const padX = Math.max(2, Math.floor((w - 2 * qW) * 0.2));
        const padY = Math.max(2, Math.floor((h - 2 * qH) * 0.2));
        rendererRef.current.setScissorTest(false);
        rendererRef.current.setViewport(0, 0, w, h);
        rendererRef.current.setClearColor(0x020617, 1);
        rendererRef.current.clear();
        cameraRef.current.aspect = qW / Math.max(1, qH);
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setScissorTest(true);
        const quadVps = [
          { x: padX, y: h - padY - qH, w: qW, h: qH },
          { x: w - padX - qW, y: h - padY - qH, w: qW, h: qH },
          { x: padX, y: padY, w: qW, h: qH },
          { x: w - padX - qW, y: padY, w: qW, h: qH },
        ];
        for (let i = 0; i < 4; i++) {
          const slot = comparisonSlotsRef.current[i];
          const vp = quadVps[i];
          applySlotSolarState(slot.solarResults);
          rendererRef.current.setViewport(vp.x, vp.y, vp.w, vp.h);
          rendererRef.current.setScissor(vp.x, vp.y, vp.w, vp.h);
          rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
        rendererRef.current.setScissorTest(false);
        rendererRef.current.setViewport(0, 0, w, h);
        applySlotSolarState(solarResultsLatestRef.current);
      } else {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    animate();

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      if (isVideoRecordingRef.current) {
        cameraRef.current.aspect = 16 / 9;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setPixelRatio(1);
        rendererRef.current.setSize(1920, 1080, false);
        composerRef.current?.setSize(1920, 1080);
        bloomPassRef.current?.setSize(1920, 1080);
        return;
      }
      const newW = container.clientWidth || window.innerWidth;
      const newH = container.clientHeight || window.innerHeight;
      cameraRef.current.aspect = newW / newH;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(newW, newH, false);
      if (composerRef.current) {
        composerRef.current.setSize(newW, newH);
      }
      if (bloomPassRef.current) {
        bloomPassRef.current.setSize(newW, newH);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      isMounted = false;
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('pointerup', handlePointerUpOrCancel);
      domEl.removeEventListener('pointercancel', handlePointerUpOrCancel);
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
        clearTimeout(animFrameIdRef.current);
      }
      if (composerRef.current) {
        composerRef.current.dispose();
        composerRef.current = null;
      }
      viceCityPassRef.current = null;
      bloomPassRef.current = null;
      if (cityCarsHandleRef.current) {
        cityCarsHandleRef.current.dispose();
        cityCarsHandleRef.current = null;
      }
      if (cityPeopleHandleRef.current) {
        cityPeopleHandleRef.current.dispose();
        cityPeopleHandleRef.current = null;
      }
      if (farmHandleRef.current) {
        farmHandleRef.current.dispose();
        farmHandleRef.current = null;
      }
      if (realCityHandleRef.current) {
        realCityHandleRef.current.dispose();
        realCityHandleRef.current = null;
      }
      if (solarTimeHandleRef.current) {
        solarTimeHandleRef.current.dispose();
        solarTimeHandleRef.current = null;
      }
      if (geoLocalHandleRef.current) {
        geoLocalHandleRef.current.dispose();
        geoLocalHandleRef.current = null;
      }
      defaultHumanPool.dispose();
      defDisposables.forEach((d) => d.dispose());
      if (stonehengeHandleRef.current) {
        stonehengeHandleRef.current.dispose();
        stonehengeHandleRef.current = null;
      }
      if (buildingInteriorHandleRef.current) {
        buildingInteriorHandleRef.current.dispose();
        buildingInteriorHandleRef.current = null;
      }
      if (fireworksEngineRef.current) {
        fireworksEngineRef.current.dispose();
        fireworksEngineRef.current = null;
      }
      if (ambientAudioRef.current) {
        ambientAudioRef.current.dispose();
        ambientAudioRef.current = null;
      }
      if (bigBenInteriorHandleRef.current) {
        bigBenInteriorHandleRef.current.dispose();
        bigBenInteriorHandleRef.current = null;
      }
      if (tvRenderTargetRef.current) {
        tvRenderTargetRef.current.dispose();
        tvRenderTargetRef.current = null;
      }
      tvCameraRef.current = null;
      if (quadRenderTargetRef.current) {
        quadRenderTargetRef.current.dispose();
        quadRenderTargetRef.current = null;
      }
      quadCameraRef.current = null;
      if (bigBenAudioRef.current) {
        bigBenAudioRef.current.dispose();
        bigBenAudioRef.current = null;
      }
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
      if (mountRef.current && rendererRef.current?.domElement) {
        mountRef.current.removeChild(rendererRef.current.domElement);
      }
    };
  }, []);

  // Build / Swap Geographic Landform 3D World dynamically whenever geoFeatureId or sceneTheme changes
  useEffect(() => {
    const landscapeGroup = landscapeGroupRef.current;
    if (!landscapeGroup) return;

    if (sceneTheme !== 'geo_local') {
      if (geoLocalHandleRef.current) {
        geoLocalHandleRef.current.cityGroup.visible = false;
      }
      return;
    }

    if (geoLocalHandleRef.current?.featureId === geoFeatureId) {
      geoLocalHandleRef.current.cityGroup.visible = true;
      return;
    }

    if (geoLocalHandleRef.current) {
      landscapeGroup.remove(geoLocalHandleRef.current.cityGroup);
      geoLocalHandleRef.current.dispose();
      geoLocalHandleRef.current = null;
    }

    const handle = buildGeoLocationScene(
      geoFeatureId,
      maxAnisotropyRef.current,
      isSoftwareGlRef.current
    );
    handle.cityGroup.visible = true;
    geoLocalHandleRef.current = handle;
    landscapeGroup.add(handle.cityGroup);

    if (isPersonModeRef.current) {
      const [sx, sy, sz] = handle.spawnPoint;
      personStateRef.current.pos.set(sx, sy + 1.72, sz);
      personStateRef.current.yaw = Math.atan2(sx, sz);
    }
  }, [geoFeatureId, sceneTheme]);

  // Build / Swap Real City 3D World dynamically whenever realCityData or customTerrainManifest updates
  useEffect(() => {
    const landscapeGroup = landscapeGroupRef.current;
    if (!landscapeGroup) return;

    if (realCityHandleRef.current) {
      landscapeGroup.remove(realCityHandleRef.current.cityGroup);
      realCityHandleRef.current.dispose();
      realCityHandleRef.current = null;
    }

    if (!realCityData) return;

    const handle = buildRealCityScene(
      realCityData,
      maxAnisotropyRef.current,
      isSoftwareGlRef.current,
      {
        customTerrainManifest,
        onTerrainLoadStateChange: (state) => {
          onTerrainLoadStateChangeRef.current?.(state);
        },
      }
    );
    handle.cityGroup.visible = sceneThemeRef.current === 'city_real';
    realCityHandleRef.current = handle;
    landscapeGroup.add(handle.cityGroup);

    liveGeoRef.current.lat = realCityData.latitude;
    liveGeoRef.current.lng = realCityData.longitude;

    const [sx, sz] = handle.data.spawnPoint;
    const spawnGroundY = Math.max(0, handle.terrainHeightAt(sx, sz));
    personStateRef.current.pos.set(sx, spawnGroundY + 1.72, sz);
    personStateRef.current.floorY = spawnGroundY;
    personStateRef.current.onBuildingName = null;
    personStateRef.current.yaw = 0;

    vehicleStateRef.current.dronePos.set(sx + 2.4, spawnGroundY + 10.0, sz);
    vehicleStateRef.current.droneVel.set(0, 0, 0);
    vehicleStateRef.current.droneYaw = 0;
    if (!planeFlightPlanRef.current?.active) {
      vehicleStateRef.current.planePos.set(sx, spawnGroundY + 65.0, sz + 26);
      vehicleStateRef.current.planeYaw = 0;
      vehicleStateRef.current.planePitch = 0;
      vehicleStateRef.current.planeBank = 0;
      vehicleStateRef.current.planeSpeed = 32;
    }
    vehicleStateRef.current.carPos.set(sx - 2.6, spawnGroundY + 0.03, sz + 1.5);
    vehicleStateRef.current.carYaw = 0;
    vehicleStateRef.current.carSpeed = 0;
    vehicleStateRef.current.carSteer = 0;
    vehicleStateRef.current.chaseYawOffset = 0;
    onRealCityTvCamerasChangeRef.current?.(handle.getRealCityTvCameras());
  }, [realCityData, customTerrainManifest]);

  // Update Camera Presets (360° Free, Modo Pessoa, Ground, Zenith, North, South, East, West, Custom)
  useEffect(() => {
    if (!cameraRef.current || !controlsRef.current) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    if (customCameraPose) {
      isPersonModeRef.current = false;
      isDroneCamModeRef.current = false;
      camera.rotation.order = 'XYZ';
      const prevDamp = controls.enableDamping;
      controls.enableDamping = false;
      camera.position.set(
        customCameraPose.position[0],
        customCameraPose.position[1],
        customCameraPose.position[2]
      );
      controls.target.set(
        customCameraPose.target[0],
        customCameraPose.target[1],
        customCameraPose.target[2]
      );
      controls.update();
      controls.enableDamping = prevDamp;
      controls.enabled = false;
      controls.enableRotate = false;
      controls.enableZoom = false;
      controls.enablePan = false;
      return;
    }

    const inBigBenInterior = viewMode === 'landscape' && bigBenInteriorView !== 'none';
    const inGenericInterior =
      viewMode === 'landscape' && !inBigBenInterior && Boolean(enteredBuildingTarget);
    const personActive =
      !inBigBenInterior &&
      !inGenericInterior &&
      viewMode === 'landscape' &&
      isInteractiveTheme(sceneTheme) &&
      cameraPreset === 'person';
    const droneCamActive =
      !inBigBenInterior && !inGenericInterior && viewMode === 'landscape' && cameraPreset === 'drone';
    const isOrbitAllowed = inBigBenInterior || (!inGenericInterior && cameraPreset === 'free360');
    isPersonModeRef.current = personActive;
    isDroneCamModeRef.current = droneCamActive;

    const prevDamping = controls.enableDamping;

    if (inGenericInterior && buildingInteriorHandleRef.current) {
      const h = buildingInteriorHandleRef.current;
      controls.enabled = false;
      controls.enableRotate = false;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = prevDamping;

      const requestedFloor = pendingTvStudioFloorJumpRef.current;
      pendingTvStudioFloorJumpRef.current = null;
      const fs =
        requestedFloor !== null
          ? h.getFloorSpawn(requestedFloor)
          : h.target.archetype === 'tv_studio'
            ? h.getFloorSpawn(1)
            : null;
      if (fs) {
        personStateRef.current.pos.set(fs.x, fs.floorY + 1.68, fs.z);
        personStateRef.current.floorY = fs.floorY;
        personStateRef.current.yaw = fs.yaw;
      } else {
        personStateRef.current.pos.copy(h.spawnPos);
        personStateRef.current.floorY = 0;
        personStateRef.current.yaw = h.spawnYaw;
      }
      personStateRef.current.pitch = 0.03;
      personStateRef.current.velocityY = 0;
      const off = interiorAnchorOffsetRef.current;
      camera.position.set(
        off.x + personStateRef.current.pos.x,
        off.y + personStateRef.current.pos.y,
        off.z + personStateRef.current.pos.z
      );
      camera.rotation.set(personStateRef.current.pitch, personStateRef.current.yaw, 0, 'YXZ');
      return;
    }

    if (inBigBenInterior && bigBenInteriorHandleRef.current) {
      const h = bigBenInteriorHandleRef.current;
      if (bigBenWalkMode) {
        controls.enabled = false;
        controls.enableRotate = false;
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.enableDamping = false;
        controls.update();
        controls.enableDamping = prevDamping;

        if (bigBenInteriorView === 'clock_room') {
          personStateRef.current.pos.copy(h.clockRoomWalkSpawn);
          personStateRef.current.floorY = -12.0;
          personStateRef.current.yaw = 0.45;
          personStateRef.current.pitch = 0.14;
          bigBenFloorLabelRef.current = '⚙️ Sala do Relógio (-12,0 m)';
        } else {
          personStateRef.current.pos.copy(h.belfryWalkSpawn);
          personStateRef.current.floorY = 0.0;
          personStateRef.current.yaw = 0.48;
          personStateRef.current.pitch = 0.08;
          bigBenFloorLabelRef.current = '🔔 Sala dos Sinos (0,0 m)';
        }
        personStateRef.current.velocityY = 0;
        personStateRef.current.onBuildingName = null;
        camera.position.copy(personStateRef.current.pos);
        camera.rotation.set(personStateRef.current.pitch, personStateRef.current.yaw, 0, 'YXZ');
        bigBenAudioRef.current?.unlock();
        return;
      }

      camera.rotation.order = 'XYZ';
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = prevDamping;
      controls.minDistance = 1.2;
      controls.maxDistance = 14.5;
      if (bigBenInteriorView === 'clock_room') {
        camera.position.copy(h.clockRoomCameraPos);
        controls.target.copy(h.clockRoomCameraTarget);
      } else {
        camera.position.copy(h.belfryCameraPos);
        controls.target.copy(h.belfryCameraTarget);
      }
      controls.enabled = true;
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.enablePan = true;
      controls.update();
      bigBenAudioRef.current?.unlock();
      return;
    }

    if (droneCamActive) {
      controls.enabled = false;
      controls.enableRotate = false;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = prevDamping;

      // Launch camera drone from elevated aerial viewpoint preserving current horizontal direction
      const euler = droneEulerRef.current;
      euler.setFromQuaternion(camera.quaternion, 'YXZ');
      const startPos = droneCamStateRef.current.pos;
      startPos.copy(camera.position);
      if (startPos.y < 3.5) {
        startPos.set(0, 14, 24);
        droneCamStateRef.current.yaw = 0;
        droneCamStateRef.current.pitch = -0.32;
      } else {
        droneCamStateRef.current.yaw = euler.y;
        droneCamStateRef.current.pitch = Math.max(-1.4, Math.min(1.4, euler.x));
      }
      droneCamStateRef.current.vel.set(0, 0, 0);
      droneCamStateRef.current.roll = 0;
      camera.position.copy(droneCamStateRef.current.pos);
      camera.rotation.set(droneCamStateRef.current.pitch, droneCamStateRef.current.yaw, 0, 'YXZ');
      return;
    }

    if (personActive) {
      controls.enabled = false;
      controls.enableRotate = false;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = prevDamping;

      // Spawn safely inside the chosen scenario overlooking key landmarks
      if (sceneTheme === 'city_cars') {
        personStateRef.current.pos.set(-12.2, 1.80, 12.2);
        personStateRef.current.yaw = Math.atan2(12.2, -12.2);
      } else if (sceneTheme === 'farm') {
        personStateRef.current.pos.set(-5.2, 1.72, 9.8);
        personStateRef.current.yaw = Math.atan2(5.2, -9.8);
      } else if (sceneTheme === 'city_real' && realCityHandleRef.current) {
        const [sx, sz] = realCityHandleRef.current.data.spawnPoint;
        personStateRef.current.pos.set(sx, 1.72, sz);
        personStateRef.current.floorY = 0;
        personStateRef.current.onBuildingName = null;
        personStateRef.current.yaw = 0;
      } else if (sceneTheme === 'solar_time') {
        if (solarClockVersion === 'floor_horizontal') {
          personStateRef.current.pos.set(0, 1.72, 14.5);
          personStateRef.current.yaw = 0;
        } else if (solarClockVersion === 'digital_civil_solar') {
          personStateRef.current.pos.set(-10.5, 1.72, 13.5);
          personStateRef.current.yaw = Math.atan2(-10.5, 13.5);
        } else {
          const effAz =
            solarWallAzimuthRef.current !== null
              ? ((solarWallAzimuthRef.current % 360) + 360) % 360
              : solarLatRef.current < 0
                ? 0
                : 180;
          const azRad = (effAz * Math.PI) / 180;
          const dirX = Math.sin(azRad);
          const dirZ = -Math.cos(azRad);
          personStateRef.current.pos.set(dirX * 15.0, 1.72, dirZ * 15.0);
          personStateRef.current.yaw = Math.atan2(dirX, dirZ);
        }
      } else if (sceneTheme === 'geo_local' && geoLocalHandleRef.current) {
        const [sx, sy, sz] = geoLocalHandleRef.current.spawnPoint;
        personStateRef.current.pos.set(sx, sy + 1.72, sz);
        personStateRef.current.yaw = Math.atan2(sx, sz);
      } else if (sceneTheme === 'stonehenge') {
        personStateRef.current.pos.set(0, 1.72, 22);
        personStateRef.current.yaw = 0;
      } else if (sceneTheme === 'default') {
        personStateRef.current.pos.set(-6.5, 1.72, 11.5);
        personStateRef.current.yaw = Math.atan2(-6.5, 11.5);
      } else {
        personStateRef.current.pos.set(-6.8, 1.72, 10.5);
        personStateRef.current.yaw = Math.atan2(6.8, -10.5);
      }

      if (prevExitedBuildingRef.current) {
        const ex = prevExitedBuildingRef.current;
        prevExitedBuildingRef.current = null;
        personStateRef.current.pos.set(ex.doorWorldX, ex.doorWorldY + 1.72, ex.doorWorldZ);
        personStateRef.current.floorY = ex.doorWorldY;
        personStateRef.current.yaw = ex.doorYaw;
      }
      personStateRef.current.pitch = 0.04;
      camera.position.copy(personStateRef.current.pos);
      camera.rotation.set(personStateRef.current.pitch, personStateRef.current.yaw, 0, 'YXZ');
      return;
    }

    // Ensure standard rotation order is restored when exiting Modo Pessoa
    camera.rotation.order = 'XYZ';

    // Clear any leftover damping inertia before applying new preset
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = prevDamping;

    if (viewMode === 'landscape') {
      controls.minDistance =
        sceneTheme === 'solar_time' && solarClockVersion === 'digital_civil_solar' ? 0.12 : 1;
      controls.maxDistance = 240;
      controls.target.set(0, 0.5, 0);

      switch (cameraPreset) {
        case 'ground': // Visão Solo Olhando para o Céu
          camera.position.set(0, 0.8, 0.1);
          controls.target.set(0, 10, 0);
          break;
        case 'zenith': // Visão de Cima (Topo/Zênite 360°)
          camera.position.set(0, 25, 0.001);
          controls.target.set(0, 0, 0);
          break;

        // --- CÂMERA 360° ELEVADA / PANORÂMICA (8 DIREÇÕES) ---
        case 'north': // Olhar para o Norte (0°)
          camera.position.set(0, 5.5, 16);
          controls.target.set(0, 1.2, -8);
          break;
        case 'northeast': // Olhar para o Nordeste (45°)
          camera.position.set(-11.31, 5.5, 11.31);
          controls.target.set(5.66, 1.2, -5.66);
          break;
        case 'east': // Olhar para o Leste (90°)
          camera.position.set(-16, 5.5, 0);
          controls.target.set(8, 1.2, 0);
          break;
        case 'southeast': // Olhar para o Sudeste (135°)
          camera.position.set(-11.31, 5.5, -11.31);
          controls.target.set(5.66, 1.2, 5.66);
          break;
        case 'south': // Olhar para o Sul (180°)
          camera.position.set(0, 5.5, -16);
          controls.target.set(0, 1.2, 8);
          break;
        case 'southwest': // Olhar para o Sudoeste (225°)
          camera.position.set(11.31, 5.5, -11.31);
          controls.target.set(-5.66, 1.2, 5.66);
          break;
        case 'west': // Olhar para o Oeste (270°)
          camera.position.set(16, 5.5, 0);
          controls.target.set(-8, 1.2, 0);
          break;
        case 'northwest': // Olhar para o Noroeste (315°)
          camera.position.set(11.31, 5.5, 11.31);
          controls.target.set(-5.66, 1.2, -5.66);
          break;

        // --- CÂMERA 360° LIVRE EXATAMENTE NO CHÃO A 30 METROS (8 DIREÇÕES) ---
        // Posicionada exatamente no chão (Y = 0.35m) a 30 metros de distância, virada para o centro para ver tudo
        case 'ground_north': // Exatamente no chão a 30m olhando para o Norte
          camera.position.set(0, 0.35, 30);
          controls.target.set(0, 1.1, 0);
          break;
        case 'ground_northeast': // Exatamente no chão a 30m olhando para o Nordeste
          camera.position.set(-21.21, 0.35, 21.21);
          controls.target.set(0, 1.1, 0);
          break;
        case 'ground_east': // Exatamente no chão a 30m olhando para o Leste
          camera.position.set(-30, 0.35, 0);
          controls.target.set(0, 1.1, 0);
          break;
        case 'ground_southeast': // Exatamente no chão a 30m olhando para o Sudeste
          camera.position.set(-21.21, 0.35, -21.21);
          controls.target.set(0, 1.1, 0);
          break;
        case 'ground_south': // Exatamente no chão a 30m olhando para o Sul
          camera.position.set(0, 0.35, -30);
          controls.target.set(0, 1.1, 0);
          break;
        case 'ground_southwest': // Exatamente no chão a 30m olhando para o Sudoeste
          camera.position.set(21.21, 0.35, -21.21);
          controls.target.set(0, 1.1, 0);
          break;
        case 'ground_west': // Exatamente no chão a 30m olhando para o Oeste
          camera.position.set(30, 0.35, 0);
          controls.target.set(0, 1.1, 0);
          break;
        case 'ground_northwest': // Exatamente no chão a 30m olhando para o Noroeste
          camera.position.set(21.21, 0.35, 21.21);
          controls.target.set(0, 1.1, 0);
          break;

        case 'free360':
        default:
          if (sceneTheme === 'solar_time') {
            if (solarClockVersion === 'floor_horizontal') {
              camera.position.set(0, 22, 16);
              controls.target.set(0, 0, 0);
            } else if (solarClockVersion === 'digital_civil_solar') {
              const clampedS = Math.max(0.1, Math.min(10.0, digitalSolarSizeMetersRef.current));
              const d = Math.max(0.42, clampedS);
              camera.position.set(-1.45 * d, 1.05 * d, 1.62 * d);
              controls.target.set(0, Math.max(0.05, clampedS * 0.28), 0);
            } else if (solarClockVersion === 'equatorial_universal') {
              const zSign = solarLatRef.current < 0 ? -1 : 1;
              camera.position.set(0, 11.5, zSign * 24.5);
              controls.target.set(0, 2.0, 0);
            } else {
              const effAz =
                solarWallAzimuthRef.current !== null
                  ? ((solarWallAzimuthRef.current % 360) + 360) % 360
                  : solarLatRef.current < 0
                    ? 0
                    : 180;
              const azRad = (effAz * Math.PI) / 180;
              camera.position.set(Math.sin(azRad) * 18.5, 7.2, -Math.cos(azRad) * 18.5);
              controls.target.set(0, solarClockVersion === 'wall_tilted_45' ? 4.4 : 5.4, 0);
            }
          }
          break;
      }
    } else {
      controls.minDistance = 6.15;
      controls.maxDistance = 42;
      controls.target.set(0, 0, 0);
      if (cameraPreset === 'zenith') {
        camera.position.set(0, 18, 0.001);
      } else {
        const obsPhi = Math.max(0.15, Math.min(Math.PI - 0.15, (90 - solarLatRef.current) * (Math.PI / 180)));
        const obsTheta = (solarLngRef.current + 180) * (Math.PI / 180);
        const orbitR = 13.5;
        camera.position.set(
          -orbitR * Math.sin(obsPhi) * Math.cos(obsTheta),
          orbitR * Math.cos(obsPhi),
          orbitR * Math.sin(obsPhi) * Math.sin(obsTheta)
        );
      }
    }

    if (prevExitedBuildingRef.current && viewMode === 'landscape') {
      const ex = prevExitedBuildingRef.current;
      prevExitedBuildingRef.current = null;
      const dist = 8.5;
      camera.position.set(
        ex.doorWorldX + Math.sin(ex.doorYaw) * dist,
        ex.doorWorldY + 4.8,
        ex.doorWorldZ + Math.cos(ex.doorYaw) * dist
      );
      controls.target.set(
        ex.doorWorldX - Math.sin(ex.doorYaw) * 2.0,
        ex.doorWorldY + 1.8,
        ex.doorWorldZ - Math.cos(ex.doorYaw) * 2.0
      );
    }

    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = prevDamping;

    // Camera movement is ONLY valid in Órbita ('free360') or Cidade Modo Pessoa ('person').
    // Fixed viewpoints (Zênite, N, NE, L, SE, S, SO, O, NO, Céu, Chão 30m) stay strictly locked.
    controls.enabled = isOrbitAllowed;
    controls.enableRotate = isOrbitAllowed;
    controls.enableZoom = isOrbitAllowed;
    controls.enablePan = isOrbitAllowed;
  }, [
    cameraPreset,
    customCameraPose,
    viewMode,
    sceneTheme,
    solarClockVersion,
    digitalSolarSizeMeters,
    bigBenInteriorView,
    bigBenWalkMode,
    bigBenCameraResetSeq,
    enteredBuildingTarget,
  ]);

  // Direct camera framing toward the 100-inch borderless London Eye TV inside Clock Room
  useEffect(() => {
    if (
      !bigBenTvViewSeq ||
      !cameraRef.current ||
      !controlsRef.current ||
      !bigBenInteriorHandleRef.current ||
      viewMode !== 'landscape' ||
      bigBenInteriorView === 'none'
    ) {
      return;
    }
    const h = bigBenInteriorHandleRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    h.getTvCameraPose(_tvFocusPos, _tvFocusTarget, localCivilDateRef.current);
    if (bigBenWalkModeRef.current) {
      personStateRef.current.pos.copy(_tvFocusPos);
      personStateRef.current.floorY = -12.0;
      personStateRef.current.yaw = Math.PI / 2; // Facing -X toward West wall 100" TV
      personStateRef.current.pitch = 0.0;
      personStateRef.current.velocityY = 0;
      bigBenFloorLabelRef.current = '📺 Sala do Relógio — Tela 100″ (-12,0 m)';
      camera.position.copy(personStateRef.current.pos);
      camera.rotation.set(0, Math.PI / 2, 0, 'YXZ');
    } else {
      const prevDamping = controls.enableDamping;
      controls.enableDamping = false;
      camera.rotation.order = 'XYZ';
      camera.position.copy(_tvFocusPos);
      controls.target.copy(_tvFocusTarget);
      controls.update();
      controls.enableDamping = prevDamping;
    }
    bigBenAudioRef.current?.unlock();
  }, [bigBenTvViewSeq, bigBenInteriorView, viewMode]);

  // Direct camera framing toward "Telão Dos 4 Relógios" (4 m × 2.25 m) inside Clock Room
  useEffect(() => {
    if (
      !bigBenQuadTvViewSeq ||
      !cameraRef.current ||
      !controlsRef.current ||
      !bigBenInteriorHandleRef.current ||
      viewMode !== 'landscape' ||
      bigBenInteriorView === 'none'
    ) {
      return;
    }
    const h = bigBenInteriorHandleRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    h.getQuadTvCameraPose(_tvFocusPos, _tvFocusTarget, localCivilDateRef.current);
    if (bigBenWalkModeRef.current) {
      personStateRef.current.pos.copy(_tvFocusPos);
      personStateRef.current.floorY = -12.0;
      personStateRef.current.yaw = Math.PI / 2; // Facing -X toward Telão Dos 4 Relógios
      personStateRef.current.pitch = 0.0;
      personStateRef.current.velocityY = 0;
      bigBenFloorLabelRef.current = '🖥️ Sala do Relógio — Telão Dos 4 Relógios (-12,0 m)';
      camera.position.copy(personStateRef.current.pos);
      camera.rotation.set(0, Math.PI / 2, 0, 'YXZ');
    } else {
      const prevDamping = controls.enableDamping;
      controls.enableDamping = false;
      camera.rotation.order = 'XYZ';
      camera.position.copy(_tvFocusPos);
      controls.target.copy(_tvFocusTarget);
      controls.update();
      controls.enableDamping = prevDamping;
    }
    bigBenAudioRef.current?.unlock();
  }, [bigBenQuadTvViewSeq, bigBenInteriorView, viewMode]);

  // Direct camera / TV Studio switching triggered by realCityTvViewSeq state
  useEffect(() => {
    if (
      !realCityTvViewSeq ||
      !cameraRef.current ||
      !controlsRef.current ||
      !realCityHandleRef.current ||
      viewMode !== 'landscape' ||
      sceneTheme !== 'city_real'
    ) {
      return;
    }
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const handle = realCityHandleRef.current;

    if (realCityTvCameraIndex >= 0) {
      if (enteredBuildingTargetRef.current !== null) {
        onChangeEnteredBuildingRef.current?.(null);
      }
      if (handle.getRealCityTvCameraPose(realCityTvCameraIndex, _tvFocusPos, _tvFocusTarget)) {
        const prevDamping = controls.enableDamping;
        controls.enableDamping = false;
        camera.rotation.order = 'XYZ';
        camera.position.copy(_tvFocusPos);
        controls.target.copy(_tvFocusTarget);
        controls.update();
        controls.enableDamping = prevDamping;
      }
      renderImmediateFrameRef.current?.();
      return;
    }

    const tvBldg = handle.getRealCityTvStudioBuilding();
    if (tvBldg) {
      if (enteredBuildingTargetRef.current?.id !== tvBldg.id) {
        pendingTvStudioFloorJumpRef.current = 1;
        onChangeEnteredBuildingRef.current?.(tvBldg);
      } else if (buildingInteriorHandleRef.current) {
        const curFloorIdx = Math.round(
          personStateRef.current.floorY / buildingInteriorHandleRef.current.floorHeight
        );
        if (curFloorIdx !== 1) {
          const fs = buildingInteriorHandleRef.current.getFloorSpawn(1);
          personStateRef.current.pos.set(fs.x, fs.floorY + 1.68, fs.z);
          personStateRef.current.floorY = fs.floorY;
          personStateRef.current.yaw = fs.yaw;
          personStateRef.current.pitch = 0.03;
          const off = interiorAnchorOffsetRef.current;
          camera.position.set(off.x + fs.x, off.y + fs.floorY + 1.68, off.z + fs.z);
          camera.rotation.set(0.03, fs.yaw, 0, 'YXZ');
        }
        const elapsedInt = skyMaterialRef.current?.uniforms.time.value ?? 0;
        const lc = localCivilDateRef.current;
        const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0');
        buildingInteriorHandleRef.current.update(solarAltitudeRef.current, elapsedInt, 0, {
          mode: realCityTvContentMode,
          cityName: realCityDataRef.current?.cityName || 'Cidade Real',
          tempC: liveWeatherRef.current?.temperatureC ?? 24.5,
          weatherLabel: getWeatherMeta(weatherPhysicsRef.current?.conditionId || liveWeatherRef.current?.conditionId || 'clear').label,
          humidityPct: liveWeatherRef.current?.humidityPct ?? 64,
          windKmh: weatherPhysicsRef.current?.windSpeedKmh ?? 12,
          solarAltitudeDeg: solarAltitudeRef.current,
          moonIllumPct: moonStateRef.current?.illuminationPct ?? 50,
          activeCameraLabel: 'Estúdio Central · Norte 0°',
          localTimeStr: lc
            ? `${pad2(lc.getUTCHours())}:${pad2(lc.getUTCMinutes())}:${pad2(lc.getUTCSeconds())}`
            : '12:00:00',
          customReport: realCityTvCustomReport,
        });
        renderImmediateFrameRef.current?.();
      }
    } else if (handle.getRealCityTvStudioPose(_tvFocusPos, _tvFocusTarget)) {
      const prevDamping = controls.enableDamping;
      controls.enableDamping = false;
      camera.rotation.order = 'XYZ';
      camera.position.copy(_tvFocusPos);
      controls.target.copy(_tvFocusTarget);
      controls.update();
      controls.enableDamping = prevDamping;
      renderImmediateFrameRef.current?.();
    }
  }, [
    realCityTvViewSeq,
    realCityTvContentMode,
    realCityTvCameraIndex,
    realCityTvCameraSurround,
    realCityTvCustomReport,
    viewMode,
    sceneTheme,
  ]);

  useEffect(() => {
    bigBenInteriorHandleRef.current?.setExplodedTarget(
      bigBenDioramaMode ? bigBenDioramaFactor : 0
    );
  }, [bigBenDioramaMode, bigBenDioramaFactor]);

  const solarHemisphereIsSouth = solarParams.latitude < 0;
  useEffect(() => {
    if (
      !cameraRef.current ||
      !controlsRef.current ||
      viewMode !== 'landscape' ||
      sceneTheme !== 'solar_time' ||
      solarClockVersion === 'floor_horizontal' ||
      solarClockVersion === 'digital_civil_solar' ||
      solarWallAzimuthDeg !== null ||
      cameraPreset !== 'free360'
    ) {
      return;
    }
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const prevDamping = controls.enableDamping;
    controls.enableDamping = false;
    if (solarClockVersion === 'equatorial_universal') {
      camera.position.set(0, 11.5, solarHemisphereIsSouth ? -24.5 : 24.5);
      controls.target.set(0, 2.0, 0);
    } else {
      camera.position.set(0, 7.2, solarHemisphereIsSouth ? -18.5 : 18.5);
      controls.target.set(0, solarClockVersion === 'wall_tilted_45' ? 4.4 : 5.4, 0);
    }
    controls.update();
    controls.enableDamping = prevDamping;
  }, [solarHemisphereIsSouth]);

  // Update Dynamic Scene Parameters (Sun Vector, Sky Color, Globe Pins)
  // Update Dynamic Scene Parameters (Sun Vector, Sky Color, Horizon Glow, Starfield, Globe Pins)
  useEffect(() => {
    if (!sceneRef.current) return;

    const {
      lightVector3D,
      sunColorHex,
      sunIntensity,
      skyColorHex,
      horizonColorHex,
      sunHorizonGlowColorHex,
      sunHorizonIntensity,
      beltOfVenusIntensity,
      starsIntensity,
      solarAltitudeDeg,
      subsolarLatitude,
      subsolarLongitude,
      twilightPhase,
    } = solarResults;
    const { latitude, longitude, axialTilt } = solarParams;

    const smoothStep = (edge0: number, edge1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    const dayFactor = smoothStep(-2, 18, solarAltitudeDeg);
    const highSunFactor = smoothStep(8, 58, solarAltitudeDeg);
    const twilightMidFactor = Math.exp(-Math.pow((solarAltitudeDeg + 2.5) / 4.2, 2));
    const nightFactor = smoothStep(-2, -16, solarAltitudeDeg);
    const localCityProfile =
      visualStyle === 'local_city'
        ? resolveLocalCityVisualProfile(
            latitude,
            longitude,
            solarParams.timeZoneId,
            realCityData?.cityName
          )
        : null;

    if (viewMode === 'globe') {
      // In Globe 3D view, illuminate Earth along the true Subsolar Point vector
      const subPhi = (90 - subsolarLatitude) * (Math.PI / 180);
      const subTheta = (subsolarLongitude + 180) * (Math.PI / 180);
      const sx = -Math.sin(subPhi) * Math.cos(subTheta);
      const sy = Math.cos(subPhi);
      const sz = Math.sin(subPhi) * Math.sin(subTheta);
      globeSunDirRef.current.set(sx, sy, sz).normalize();

      if (sunLightRef.current) {
        sunLightRef.current.target.position.set(0, 0, 0);
        sunLightRef.current.target.updateMatrixWorld();
        sunLightRef.current.position.set(sx * 48, sy * 48, sz * 48);
        sunLightRef.current.color.setHex(0xfff7e6);
        sunLightRef.current.intensity = 2.85;
      }
      if (moonLightRef.current) {
        moonLightRef.current.intensity = 0;
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.color.setHex(0x7fb4ff);
        hemiLightRef.current.groundColor.setHex(0x050914);
        hemiLightRef.current.intensity = 0.18;
      }
      sceneRef.current.environmentIntensity = 0.08;
      sceneRef.current.background = new THREE.Color(0x02050d);
      if (rendererRef.current) {
        rendererRef.current.toneMappingExposure = 1.06;
      }
    } else {
      sceneRef.current.background = null;
      // Landscape mode: Real-world atmospheric lighting valid across ALL maps
      const targetRange =
        sceneTheme === 'city_real'
          ? 155
          : sceneTheme === 'geo_local'
            ? 78
            : sceneTheme === 'city_cars' || sceneTheme === 'city_people' || sceneTheme === 'farm'
              ? 68
              : sceneTheme === 'solar_time'
                ? 36
                : 42;
      const sunDist = sceneTheme === 'city_real' ? 220 : targetRange >= 68 ? 120 : targetRange === 36 ? 95 : 80;

      if (sunLightRef.current) {
        let tx = 0;
        let tz = 0;
        if (sceneTheme === 'city_real' && cameraRef.current) {
          tx = Math.round(cameraRef.current.position.x / 12) * 12;
          tz = Math.round(cameraRef.current.position.z / 12) * 12;
        }
        sunLightRef.current.target.position.set(tx, 0, tz);
        sunLightRef.current.target.updateMatrixWorld();

        if (lastShadowRangeRef.current !== targetRange) {
          lastShadowRangeRef.current = targetRange;
          sunLightRef.current.shadow.camera.left = -targetRange;
          sunLightRef.current.shadow.camera.right = targetRange;
          sunLightRef.current.shadow.camera.top = targetRange;
          sunLightRef.current.shadow.camera.bottom = -targetRange;
          sunLightRef.current.shadow.camera.far = sunDist * 2.4;
          sunLightRef.current.shadow.camera.updateProjectionMatrix();
        }

        sunLightRef.current.position.set(
          tx + lightVector3D.x * sunDist,
          lightVector3D.y * sunDist,
          tz + lightVector3D.z * sunDist
        );
        const wp = weatherPhysicsRef.current;
        const eclipseDimFactor = moonState ? 1 - moonState.solarEclipseObscuration * 0.92 : 1;
        sunLightRef.current.color.set(sunColorHex);
        if (visualStyle === 'gta_vice_city') {
          sunLightRef.current.color.lerp(new THREE.Color(0xffd068), 0.25 + 0.55 * dayFactor);
          sunLightRef.current.intensity = sunIntensity * (1.0 + 0.22 * dayFactor) * wp.sunAttenuation * eclipseDimFactor;
        } else if (localCityProfile) {
          sunLightRef.current.color.lerp(
            new THREE.Color(localCityProfile.sunTintHex),
            localCityProfile.sunTintBlend * dayFactor
          );
          sunLightRef.current.intensity =
            sunIntensity * (1.0 + (localCityProfile.sunIntensityMult - 1.0) * dayFactor) * wp.sunAttenuation * eclipseDimFactor;
        } else {
          sunLightRef.current.intensity = sunIntensity * wp.sunAttenuation * eclipseDimFactor;
        }
      }

      if (moonLightRef.current) {
        const mv = moonState?.lightVector3D || {
          x: -lightVector3D.x * 0.72,
          y: 0.65,
          z: -lightVector3D.z * 0.72,
        };
        const mLen = Math.hypot(mv.x, mv.y, mv.z) || 1;
        moonLightRef.current.position.set(
          (mv.x / mLen) * 90,
          (mv.y / mLen) * 90,
          (mv.z / mLen) * 90
        );
        const illumScale = moonState ? (moonState.illuminationPct / 100) : 0.6;
        const aboveHorizonMoon = moonState ? (moonState.isAboveHorizon ? Math.min(1, Math.max(0.15, mv.y * 2)) : 0) : 1;
        const wpMoon = weatherPhysicsRef.current;
        moonLightRef.current.intensity = nightFactor * aboveHorizonMoon * (0.06 + illumScale * 0.28) * Math.max(0.25, 1 - wpMoon.cloudCover * 0.72);
      }

      if (hemiLightRef.current) {
        const wp = weatherPhysicsRef.current;
        const biomeDayBounceHex =
          sceneTheme === 'geo_local' && geoLocalHandleRef.current
            ? geoLocalHandleRef.current.horizonHex
            : sceneTheme === 'city_cars' || sceneTheme === 'city_real'
              ? 0x3b414c
              : sceneTheme === 'city_people'
                ? 0x4d473d
                : sceneTheme === 'farm'
                  ? 0x425b2d
                  : sceneTheme === 'solar_time'
                    ? 0x3d434f
                    : 0x2e4228;
        hemiLightRef.current.color.set(skyColorHex);
        if (wp.cloudCover > 0.45 && dayFactor > 0.05) {
          hemiLightRef.current.color.lerp(new THREE.Color(wp.fogColorHex), (wp.cloudCover - 0.35) * 0.55 * dayFactor);
        }
        if (visualStyle === 'gta_vice_city') {
          hemiLightRef.current.color.lerp(new THREE.Color(0x22d3ee), 0.62 * dayFactor + 0.15);
          hemiLightRef.current.groundColor
            .setHex(0x06202a)
            .lerp(new THREE.Color(0x0d5c66), 0.22 + dayFactor * 0.78);
          hemiLightRef.current.intensity =
            (0.08 + twilightMidFactor * 0.30 + dayFactor * 0.64 + highSunFactor * 0.18) * wp.diffuseSkyBoost;
        } else if (localCityProfile) {
          hemiLightRef.current.color.lerp(
            new THREE.Color(localCityProfile.skyTopTintHex),
            localCityProfile.skyTopBlend * dayFactor
          );
          hemiLightRef.current.groundColor
            .setHex(0x070b12)
            .lerp(new THREE.Color(localCityProfile.shadowBounceHex), 0.14 + dayFactor * 0.86);
          hemiLightRef.current.intensity =
            (0.055 + twilightMidFactor * 0.26 + dayFactor * 0.56 + highSunFactor * 0.16) *
            localCityProfile.hemiIntensityMult *
            wp.diffuseSkyBoost;
        } else {
          hemiLightRef.current.groundColor
            .setHex(0x070b12)
            .lerp(new THREE.Color(biomeDayBounceHex), 0.1 + dayFactor * 0.9);
          hemiLightRef.current.intensity =
            (0.055 + twilightMidFactor * 0.26 + dayFactor * 0.56 + highSunFactor * 0.16) * wp.diffuseSkyBoost;
        }
        if (wp.hasFrost) {
          hemiLightRef.current.groundColor.lerp(new THREE.Color(0xcbd5e1), 0.35 * (0.2 + 0.8 * dayFactor));
        }
      }

      // Suppress studio RoomEnvironment at night so real sky/sun/moon/streetlamps govern illumination;
      // Boost glossy specular reflections during wet weather, GTA Vice City or local city daylight profile.
      const wpEnv = weatherPhysicsRef.current;
      const baseEnv = (0.045 + twilightMidFactor * 0.14 + dayFactor * 0.72 + highSunFactor * 0.12) * (wpEnv.isWetGround ? 1.24 : 1.0);
      sceneRef.current.environmentIntensity =
        visualStyle === 'gta_vice_city'
          ? Math.min(1.42, baseEnv * 1.48 + 0.14 * dayFactor)
          : localCityProfile
            ? Math.min(1.32, baseEnv * localCityProfile.envIntensityMult)
            : Math.min(1.25, baseEnv);

      if (rendererRef.current) {
        const baseExp = 0.96 + twilightMidFactor * 0.16 + dayFactor * 0.04 - highSunFactor * 0.02;
        rendererRef.current.toneMappingExposure =
          visualStyle === 'gta_vice_city'
            ? baseExp + 0.09 * dayFactor
            : localCityProfile
              ? baseExp + localCityProfile.exposureOffset * dayFactor
              : baseExp;
      }
    }

    if (sunMeshRef.current) {
      if (viewMode === 'globe') {
        const gSunDist = 240;
        sunMeshRef.current.position.set(
          globeSunDirRef.current.x * gSunDist,
          globeSunDirRef.current.y * gSunDist,
          globeSunDirRef.current.z * gSunDist
        );
        sunMeshRef.current.visible = true;
        sunMeshRef.current.scale.set(0.046, 0.046, 0.046);
        (sunMeshRef.current.material as THREE.MeshBasicMaterial).color.setHex(0xfff6d6);
      } else {
        const sunDist = 11000;
        const cx = cameraRef.current ? cameraRef.current.position.x : 0;
        const cy = cameraRef.current ? cameraRef.current.position.y : 0;
        const cz = cameraRef.current ? cameraRef.current.position.z : 0;
        sunMeshRef.current.position.set(
          cx + lightVector3D.x * sunDist,
          cy + lightVector3D.y * sunDist,
          cz + lightVector3D.z * sunDist
        );

        // Atmospheric optical refraction: sun disk appears slightly magnified and flattened near horizon
        if (solarAltitudeDeg > -4.0) {
          sunMeshRef.current.visible = true;
          const isNearHorizon = solarAltitudeDeg >= -2.0 && solarAltitudeDeg <= 14.0;
          const horizonScale = isNearHorizon ? 1.0 + (1.0 - Math.max(0, solarAltitudeDeg) / 14.0) * 0.38 : 1.0;
          const verticalFlattening = isNearHorizon ? 1.0 - (1.0 - Math.max(0, solarAltitudeDeg) / 14.0) * 0.16 : 1.0;
          sunMeshRef.current.scale.set(horizonScale, horizonScale * verticalFlattening, horizonScale);
          (sunMeshRef.current.material as THREE.MeshBasicMaterial).color.set(sunColorHex);
          if (visualStyle === 'gta_vice_city') {
            (sunMeshRef.current.material as THREE.MeshBasicMaterial).color.lerp(new THREE.Color(0xffda75), 0.55);
          } else if (localCityProfile) {
            (sunMeshRef.current.material as THREE.MeshBasicMaterial).color.lerp(
              new THREE.Color(localCityProfile.sunTintHex),
              localCityProfile.sunTintBlend
            );
          }
        } else {
          sunMeshRef.current.visible = false;
        }
      }
    }

    if (moonMeshRef.current) {
      if (viewMode === 'globe') {
        const gMoonDist = 230;
        moonMeshRef.current.position.set(
          -globeSunDirRef.current.x * gMoonDist,
          -globeSunDirRef.current.y * gMoonDist,
          -globeSunDirRef.current.z * gMoonDist
        );
        moonMeshRef.current.scale.set(0.055, 0.055, 0.055);
        moonMeshRef.current.visible = true;
        if (moonMaterialRef.current) {
          moonMaterialRef.current.uniforms.uSunDir.value.copy(globeSunDirRef.current);
          moonMaterialRef.current.uniforms.uVisibilityAlpha.value = 1.0;
          moonMaterialRef.current.uniforms.uEclipseTint.value = 0.0;
        }
      } else {
        const moonDist = 10500;
        const cx = cameraRef.current ? cameraRef.current.position.x : 0;
        const cy = cameraRef.current ? cameraRef.current.position.y : 0;
        const cz = cameraRef.current ? cameraRef.current.position.z : 0;
        const mv = moonState?.lightVector3D || {
          x: -lightVector3D.x,
          y: Math.max(-0.5, -lightVector3D.y),
          z: -lightVector3D.z,
        };
        moonMeshRef.current.position.set(
          cx + mv.x * moonDist,
          cy + mv.y * moonDist,
          cz + mv.z * moonDist
        );
        const moonVis = moonState ? moonState.altitudeDeg > -3.5 : true;
        moonMeshRef.current.visible = moonVis;
        const superScale = moonState?.isSupermoon ? 1.16 : 1.0;
        moonMeshRef.current.scale.set(superScale, superScale, superScale);
        moonMeshRef.current.lookAt(cx, cy, cz);

        if (moonMaterialRef.current) {
          moonMaterialRef.current.uniforms.uSunDir.value.set(
            lightVector3D.x,
            lightVector3D.y,
            lightVector3D.z
          ).normalize();
          const isBloodMoon = Boolean(moonState?.activeEclipseNote?.includes('Lunar'));
          moonMaterialRef.current.uniforms.uEclipseTint.value = isBloodMoon ? 0.85 : 0.0;
          const daytimeSkyMask = Math.max(0.28, 1 - dayFactor * 0.68);
          moonMaterialRef.current.uniforms.uVisibilityAlpha.value = daytimeSkyMask;
        }
      }
    }

    if (skyMaterialRef.current) {
      const wp = weatherPhysicsRef.current;
      const windRad = (wp.windDirectionDeg * Math.PI) / 180;
      const driftSpeed = 0.002 + (wp.windSpeedKmh / 100) * 0.018;
      skyMaterialRef.current.uniforms.uWindVec.value.set(
        -Math.sin(windRad) * driftSpeed,
        -Math.cos(windRad) * driftSpeed
      );
      skyMaterialRef.current.uniforms.topColor.value.set(skyColorHex);
      skyMaterialRef.current.uniforms.bottomColor.value.set(horizonColorHex);
      skyMaterialRef.current.uniforms.sunHorizonGlowColor.value.set(sunHorizonGlowColorHex);
      skyMaterialRef.current.uniforms.viceCityMix.value = visualStyle === 'gta_vice_city' ? 1.0 : 0.0;
      skyMaterialRef.current.uniforms.uWeatherCloudCover.value = wp.cloudCover;

      if (wp.cloudCover > 0.55 && dayFactor > 0.05) {
        const overcastSlate = new THREE.Color(wp.fogColorHex);
        skyMaterialRef.current.uniforms.topColor.value.lerp(overcastSlate, (wp.cloudCover - 0.45) * 0.85 * dayFactor);
        skyMaterialRef.current.uniforms.bottomColor.value.lerp(overcastSlate, (wp.cloudCover - 0.35) * 0.72 * dayFactor);
      }

      if (visualStyle === 'gta_vice_city') {
        skyMaterialRef.current.uniforms.topColor.value.lerp(
          new THREE.Color(0x0088b8),
          0.74 * dayFactor + 0.16 * twilightMidFactor
        );
        skyMaterialRef.current.uniforms.bottomColor.value.lerp(
          new THREE.Color(0x2ce6e6),
          0.62 * dayFactor
        );
        skyMaterialRef.current.uniforms.bottomColor.value.lerp(
          new THREE.Color(0xff7ea8),
          0.42 * twilightMidFactor + 0.18 * dayFactor
        );
        skyMaterialRef.current.uniforms.sunHorizonGlowColor.value.lerp(
          new THREE.Color(0xff7b9c),
          0.45
        );
      } else if (localCityProfile) {
        skyMaterialRef.current.uniforms.topColor.value.lerp(
          new THREE.Color(localCityProfile.skyTopTintHex),
          localCityProfile.skyTopBlend * dayFactor
        );
        skyMaterialRef.current.uniforms.bottomColor.value.lerp(
          new THREE.Color(localCityProfile.horizonTintHex),
          localCityProfile.horizonBlend * dayFactor
        );
      }

      skyMaterialRef.current.uniforms.sunPosition.value.set(
        lightVector3D.x,
        lightVector3D.y,
        lightVector3D.z
      );
      skyMaterialRef.current.uniforms.sunHorizonIntensity.value =
        (visualStyle === 'gta_vice_city'
          ? Math.max(sunHorizonIntensity, 0.35 * dayFactor)
          : sunHorizonIntensity) * Math.max(0.25, 1 - wp.cloudCover * 0.65);
      skyMaterialRef.current.uniforms.beltOfVenusIntensity.value =
        beltOfVenusIntensity * Math.max(0.2, 1 - wp.cloudCover * 0.8);
      skyMaterialRef.current.uniforms.starsIntensity.value =
        starsIntensity * Math.max(0.03, 1 - wp.cloudCover * 0.94);
    }

    if (earthHorizonMatRef.current) {
      // Dynamic Earth ground horizon tint harmonized with real sun altitude & weather (frost, wet ground)
      const wp = weatherPhysicsRef.current;
      const baseDayHex =
        sceneTheme === 'geo_local' && geoLocalHandleRef.current
          ? geoLocalHandleRef.current.horizonHex
          : sceneTheme === 'city_cars' || sceneTheme === 'city_real'
            ? 0x28303b
            : sceneTheme === 'city_people'
              ? 0x3f3c33
              : sceneTheme === 'farm'
                ? 0x2e4a24
                : sceneTheme === 'solar_time'
                  ? 0x242c38
                  : 0x253825;
      const nightHex = 0x050810;
      earthHorizonMatRef.current.color.setHex(nightHex).lerp(new THREE.Color(baseDayHex), dayFactor);
      earthHorizonMatRef.current.roughness = wp.isWetGround ? 0.32 : wp.hasFrost ? 0.65 : 0.94;
      if (wp.hasFrost) {
        earthHorizonMatRef.current.color.lerp(new THREE.Color(0xe2e8f0), 0.55 * (0.35 + 0.65 * dayFactor));
      } else if (wp.isWetGround) {
        earthHorizonMatRef.current.color.multiplyScalar(0.76);
      } else if (visualStyle === 'gta_vice_city') {
        earthHorizonMatRef.current.color.lerp(new THREE.Color(0x1f5f68), 0.28 * dayFactor);
      } else if (localCityProfile) {
        earthHorizonMatRef.current.color.lerp(
          new THREE.Color(localCityProfile.shadowBounceHex),
          0.22 * dayFactor
        );
      }
    }

    if (sceneRef.current.fog) {
      const fog = sceneRef.current.fog as THREE.FogExp2;
      if (viewMode === 'globe') {
        baseFogDensityRef.current = 0;
        fog.density = 0;
      } else {
        const wp = weatherPhysicsRef.current;
        fog.color.set(horizonColorHex);
        if (wp.fogDensityMult > 1.15) {
          fog.color.lerp(new THREE.Color(wp.fogColorHex), Math.min(0.88, 0.25 + wp.fogDensityMult * 0.1) * (0.25 + 0.75 * dayFactor));
        } else if (visualStyle === 'gta_vice_city') {
          fog.color.lerp(new THREE.Color(0x45dce0), 0.45 * dayFactor);
          fog.color.lerp(new THREE.Color(0xff8eb4), 0.25 * twilightMidFactor + 0.12 * dayFactor);
        } else if (localCityProfile) {
          fog.color.lerp(
            new THREE.Color(localCityProfile.horizonTintHex),
            localCityProfile.horizonBlend * dayFactor
          );
        }
        const isWarmTwilight = twilightPhase === 'Golden Hour' || twilightPhase === 'Civil Twilight';
        const isRealCityView = sceneTheme === 'city_real';
        const baseFog = isRealCityView
          ? isWarmTwilight
            ? 0.00046
            : solarAltitudeDeg < -10
              ? 0.00052
              : 0.00032
          : isWarmTwilight
            ? 0.0046
            : solarAltitudeDeg < -10
              ? 0.0032
              : 0.0038;
        const computedFog = Math.max(
          isRealCityView ? 0.00022 : 0.0018,
          (baseFog + (localCityProfile ? localCityProfile.fogDensityOffset * dayFactor : 0)) * wp.fogDensityMult
        );
        baseFogDensityRef.current = computedFog;
        const camY = cameraRef.current ? Math.max(0, cameraRef.current.position.y) : 0;
        fog.density = computedFog / (1 + Math.max(0, camY - 120) * 0.022);
      }
    }

    if (sunBeamLineRef.current) {
      const positions = sunBeamLineRef.current.geometry.attributes.position;
      positions.setXYZ(0, 0, 0.5, 0);
      positions.setXYZ(1, lightVector3D.x * 25, lightVector3D.y * 25, lightVector3D.z * 25);
      positions.needsUpdate = true;
      sunBeamLineRef.current.visible = showVectors;
    }

    sceneThemeRef.current = sceneTheme;
    solarAltitudeRef.current = solarAltitudeDeg;
    const inBigBenInterior = viewMode === 'landscape' && bigBenInteriorView !== 'none';
    const inGenericInterior =
      viewMode === 'landscape' && !inBigBenInterior && Boolean(enteredBuildingTarget);
    const inAnyInterior = inBigBenInterior || inGenericInterior;
    activeInteractiveRef.current =
      viewMode === 'landscape' && !inAnyInterior && isInteractiveTheme(sceneTheme);

    // Mount / Dispose Realistic Building Interior Scene synchronously with enteredBuildingTarget
    // Positioned at the entered building's true 3D coordinates with outer shell hidden so
    // the entire surrounding 3D city/landscape stays visible through the panoramic windows!
    const restoreHiddenBuildingMeshes = () => {
      const prev = interiorAnchorOffsetRef.current.hiddenObjs;
      for (let i = 0; i < prev.length; i++) {
        prev[i].visible = true;
      }
      interiorAnchorOffsetRef.current.hiddenObjs = [];
    };

    const landscapeGroup = landscapeGroupRef.current;
    if (inGenericInterior && enteredBuildingTarget && landscapeGroup) {
      if (
        !buildingInteriorHandleRef.current ||
        buildingInteriorHandleRef.current.target.id !== enteredBuildingTarget.id
      ) {
        restoreHiddenBuildingMeshes();
        if (buildingInteriorHandleRef.current) {
          landscapeGroup.remove(buildingInteriorHandleRef.current.group);
          buildingInteriorHandleRef.current.dispose();
          buildingInteriorHandleRef.current = null;
        }
        const intHandle = buildBuildingInteriorScene(enteredBuildingTarget, maxAnisotropyRef.current);
        buildingInteriorHandleRef.current = intHandle;

        const hiddenObjs: THREE.Object3D[] = [];
        const sceneRoots: Array<THREE.Object3D | null | undefined> = [
          defaultSceneGroupRef.current,
          cityCarsHandleRef.current?.cityGroup,
          cityPeopleHandleRef.current?.cityGroup,
          farmHandleRef.current?.cityGroup,
          realCityHandleRef.current?.cityGroup,
          geoLocalHandleRef.current?.cityGroup,
          solarTimeHandleRef.current?.cityGroup,
          stonehengeHandleRef.current?.cityGroup,
        ];
        for (let ri = 0; ri < sceneRoots.length; ri++) {
          const root = sceneRoots[ri];
          if (!root) continue;
          root.traverse((obj) => {
            if (obj.userData?.enterableBuildingId === enteredBuildingTarget.id && obj.visible) {
              obj.visible = false;
              hiddenObjs.push(obj);
            }
          });
        }

        const anchorX = enteredBuildingTarget.cx ?? enteredBuildingTarget.doorWorldX;
        const anchorZ = enteredBuildingTarget.cz ?? (enteredBuildingTarget.doorWorldZ - 4);
        const groundAnchorY = enteredBuildingTarget.cy ?? enteredBuildingTarget.doorWorldY;
        // If GPU-instanced Real City outer box has no individual mesh to hide, mount cleanly on its roof deck
        const anchorY =
          sceneTheme === 'city_real' && hiddenObjs.length === 0
            ? groundAnchorY +
              Math.max(4, enteredBuildingTarget.height ?? enteredBuildingTarget.floors * 3.2) +
              0.12
            : groundAnchorY;

        intHandle.group.position.set(anchorX, anchorY, anchorZ);
        interiorAnchorOffsetRef.current = {
          x: anchorX,
          y: anchorY,
          z: anchorZ,
          hiddenObjs,
        };

        landscapeGroup.add(intHandle.group);
        const startFloorIdx =
          pendingTvStudioFloorJumpRef.current !== null
            ? pendingTvStudioFloorJumpRef.current
            : enteredBuildingTarget.archetype === 'tv_studio'
              ? 1
              : 0;
        const fs = intHandle.getFloorSpawn(startFloorIdx);
        const initWalk = intHandle.sampleInteriorWalk(fs.x, fs.floorY, fs.z, fs.x, fs.z);
        onBuildingInteriorTelemetryRef.current?.(initWalk.telemetry);
      }
      buildingInteriorHandleRef.current.group.visible = true;
      const elapsedNow = skyMaterialRef.current ? skyMaterialRef.current.uniforms.time.value : 0;
      const lcNow = localCivilDateRef.current;
      const pad2Now = (n: number) => String(Math.floor(n)).padStart(2, '0');
      const cityCamsNow = realCityHandleRef.current?.getRealCityTvCameras() ?? [];
      buildingInteriorHandleRef.current.update(solarAltitudeDeg, elapsedNow, 0, {
        mode: realCityTvContentMode,
        cityName: realCityData?.cityName || 'Cidade Real',
        tempC: liveWeather?.temperatureC ?? 24.5,
        weatherLabel: getWeatherMeta(weatherPhysicsRef.current?.conditionId || liveWeather?.conditionId || 'clear').label,
        humidityPct: liveWeather?.humidityPct ?? 64,
        windKmh: weatherPhysicsRef.current?.windSpeedKmh ?? 12,
        solarAltitudeDeg,
        moonIllumPct: moonState?.illuminationPct ?? 50,
        activeCameraLabel:
          realCityTvCameraIndex >= 0 && cityCamsNow[realCityTvCameraIndex]
            ? cityCamsNow[realCityTvCameraIndex].label
            : 'Estúdio Central · Norte 0°',
        localTimeStr: lcNow
          ? `${pad2Now(lcNow.getUTCHours())}:${pad2Now(lcNow.getUTCMinutes())}:${pad2Now(lcNow.getUTCSeconds())}`
          : '12:00:00',
        customReport: realCityTvCustomReport,
      });
    } else if (buildingInteriorHandleRef.current) {
      restoreHiddenBuildingMeshes();
      interiorAnchorOffsetRef.current.x = 0;
      interiorAnchorOffsetRef.current.y = 0;
      interiorAnchorOffsetRef.current.z = 0;
      const exitedTarget = buildingInteriorHandleRef.current.target;
      if (landscapeGroup) {
        landscapeGroup.remove(buildingInteriorHandleRef.current.group);
      }
      buildingInteriorHandleRef.current.dispose();
      buildingInteriorHandleRef.current = null;
      if (viewMode === 'landscape' && !inBigBenInterior) {
        prevExitedBuildingRef.current = exitedTarget;
      }
      onBuildingInteriorTelemetryRef.current?.(null);
    }

    const landscapeObj = sceneRef.current.getObjectByName('landscapeGroup');
    const globeObj = sceneRef.current.getObjectByName('globeGroup');

    if (viewMode === 'landscape') {
      if (landscapeObj) landscapeObj.visible = true;
      if (globeObj) globeObj.visible = false;
      if (earthHorizonMeshRef.current) {
        earthHorizonMeshRef.current.visible = !inBigBenInterior;
      }
      if (defaultSceneGroupRef.current) {
        defaultSceneGroupRef.current.visible = !inBigBenInterior && sceneTheme === 'default';
      }

      const elapsedSec = skyMaterialRef.current ? skyMaterialRef.current.uniforms.time.value : 0;

      if (bigBenInteriorHandleRef.current) {
        bigBenInteriorHandleRef.current.group.visible = inBigBenInterior;
        if (inBigBenInterior) {
          const bigBenProtocol = evaluateCivilClockTransitionProtocol(
            solarParams.referenceDate,
            solarResults.historicalTimezoneInfo?.timeZoneId ?? solarParams.timeZoneId,
            solarResults.timezoneSystemMode,
            solarParams.autoHistoricalTimezone ?? true,
            solarParams.customOwnTimezone,
            { lat: latitude, lon: longitude }
          );
          const chimeState = bigBenChimeTrackerRef.current.evaluate(
            solarResults.localCivilTimeDate,
            bigBenProtocol,
            performance.now(),
            false,
            bigBenNewYearConfigModeRef.current
          );
          bigBenInteriorHandleRef.current.setExplodedTarget(
            bigBenDioramaMode ? bigBenDioramaFactor : 0
          );
          bigBenInteriorHandleRef.current.update(
            chimeState,
            bigBenProtocol,
            solarResults.localCivilTimeDate,
            solarAltitudeDeg,
            elapsedSec,
            0,
            bigBenPostTransitionErrorMin
          );
        }
      }

      if (cityCarsHandleRef.current) {
        const show = !inBigBenInterior && sceneTheme === 'city_cars';
        cityCarsHandleRef.current.cityGroup.visible = show;
        if (show) cityCarsHandleRef.current.updateCityState(solarAltitudeDeg, elapsedSec, 0);
      }
      if (cityPeopleHandleRef.current) {
        const show = !inBigBenInterior && sceneTheme === 'city_people';
        cityPeopleHandleRef.current.cityGroup.visible = show;
        if (show) cityPeopleHandleRef.current.updateCityState(solarAltitudeDeg, elapsedSec, 0);
      }
      if (farmHandleRef.current) {
        const show = !inBigBenInterior && sceneTheme === 'farm';
        farmHandleRef.current.cityGroup.visible = show;
        if (show) farmHandleRef.current.updateCityState(solarAltitudeDeg, elapsedSec, 0);
      }
      if (realCityHandleRef.current) {
        const show = !inBigBenInterior && sceneTheme === 'city_real';
        realCityHandleRef.current.cityGroup.visible = show;
        if (show) {
          const seasonalState = evaluateSeasonalLightingAndFireworks({
            localCivilDate: solarResults.localCivilTimeDate,
            solarAltitudeDeg,
            latitude,
            longitude,
            cityName: realCityData?.cityName,
            country: realCityData?.country,
            frequencyPreset: fireworksFrequency,
            autoNewYearShowEnabled,
          });
          const trafficState = evaluateRealCityTraffic({
            localCivilDate: solarResults.localCivilTimeDate,
            scheduleProfile: realCityTrafficProfile,
            override: realCityTrafficOverride,
          });
          const bigBenProtocol = evaluateCivilClockTransitionProtocol(
            solarParams.referenceDate,
            solarResults.historicalTimezoneInfo?.timeZoneId ?? solarParams.timeZoneId,
            solarResults.timezoneSystemMode,
            solarParams.autoHistoricalTimezone ?? true,
            solarParams.customOwnTimezone,
            { lat: latitude, lon: longitude }
          );
          const chimeState = bigBenChimeTrackerRef.current.evaluate(
            solarResults.localCivilTimeDate,
            bigBenProtocol,
            performance.now(),
            false,
            bigBenNewYearConfigModeRef.current
          );
          realCityHandleRef.current.updateRealCityState(
            solarAltitudeDeg,
            elapsedSec,
            0,
            isPersonMode ? realCityVehicleMode : 'walk',
            0,
            false,
            seasonalState,
            solarResults.localCivilTimeDate,
            trafficState,
            bigBenProtocol,
            chimeState,
            bigBenPostTransitionErrorMin
          );
        }
      }
      if (geoLocalHandleRef.current) {
        const show = !inBigBenInterior && sceneTheme === 'geo_local';
        geoLocalHandleRef.current.cityGroup.visible = show;
        if (show) geoLocalHandleRef.current.updateCityState(solarAltitudeDeg, elapsedSec, 0);
      }
      if (solarTimeHandleRef.current) {
        const show = !inBigBenInterior && sceneTheme === 'solar_time';
        solarTimeHandleRef.current.cityGroup.visible = show;
        if (show) {
          solarTimeHandleRef.current.updateSolarTimeScene({
            solarAltitudeDeg,
            solarAzimuthDeg: solarResults.solarAzimuthDeg,
            lightVector3D,
            lstMinutes: solarResults.lstLocalMinutes,
            civilHours: solarResults.localCivilHourFraction,
            localCivilTimeMs: solarResults.localCivilTimeDate.getTime(),
            civilOffsetHours:
              solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset,
            timezoneAbbrev: solarResults.historicalTimezoneInfo?.timezoneAbbrev ?? '',
            timeZoneId:
              solarResults.historicalTimezoneInfo?.timeZoneId ?? solarParams.timeZoneId ?? '',
            isDst: Boolean(solarResults.historicalTimezoneInfo?.isDst),
            equatorialMeridianMode,
            digitalMeridianMode: digitalSolarMeridianMode,
            digitalTargetMeridianDeg: digitalSolarTargetMeridianDeg,
            digitalMonumentSizeMeters: digitalSolarSizeMeters,
            eotMinutes: solarResults.equationOfTimeMinutes,
            latitude,
            longitude,
            declinationDeg: solarResults.declinationDeg,
            seasonName: solarResults.seasonInfo.seasonName,
            eqCrowdEnabled,
            version: solarClockVersion,
            wallAzimuthDeg: solarWallAzimuthDeg,
            floorAzimuthDeg: solarFloorAzimuthDeg,
            elapsedSec,
            deltaSec: 0,
          });
        }
      }
      if (stonehengeHandleRef.current) {
        const show = !inBigBenInterior && sceneTheme === 'stonehenge';
        stonehengeHandleRef.current.cityGroup.visible = show;
        if (show && stonehengeReport) {
          stonehengeHandleRef.current.updateStonehengeScene({
            report: stonehengeReport,
            solarAltitudeDeg,
            solarAzimuthDeg: solarResults.solarAzimuthDeg,
            elapsedSec,
            deltaSec: 0,
          });
        }
      }
      if (fireworksEngineRef.current) {
        const eqCrowdFwActive =
          sceneTheme === 'solar_time' &&
          solarClockVersion === 'equatorial_universal' &&
          Boolean(eqCrowdEnabled) &&
          (solarTimeHandleRef.current?.getEquatorialFireworkSites().length ?? 0) > 0;
        fireworksEngineRef.current.group.visible =
          !inBigBenInterior && (sceneTheme === 'city_real' || eqCrowdFwActive);
      }
    } else {
      if (landscapeObj) landscapeObj.visible = false;
      if (globeObj) globeObj.visible = true;

      // Keep Earth strictly in true equatorial geographic coordinates (solarEngine already incorporates axialTilt into subsolarLatitude)
      if (earthMeshRef.current) {
        earthMeshRef.current.rotation.set(0, 0, 0);
      }
      if (realEarthHandleRef.current) {
        realEarthHandleRef.current.updateSunAndClouds(
          globeSunDirRef.current.x,
          globeSunDirRef.current.y,
          globeSunDirRef.current.z,
          0
        );
      }

      if (observerPinRef.current) {
        const earthR = 5.015;
        const phi = (90 - latitude) * (Math.PI / 180);
        const theta = (longitude + 180) * (Math.PI / 180);

        const px = -earthR * Math.sin(phi) * Math.cos(theta);
        const py = earthR * Math.cos(phi);
        const pz = earthR * Math.sin(phi) * Math.sin(theta);

        observerPinRef.current.position.set(px, py, pz);
        observerPinRef.current.lookAt(0, 0, 0);
      }

      if (subsolarPinRef.current) {
        const earthR = 5.025;
        const phi = (90 - subsolarLatitude) * (Math.PI / 180);
        const theta = (subsolarLongitude + 180) * (Math.PI / 180);

        const px = -earthR * Math.sin(phi) * Math.cos(theta);
        const py = earthR * Math.cos(phi);
        const pz = earthR * Math.sin(phi) * Math.sin(theta);

        subsolarPinRef.current.position.set(px, py, pz);
        subsolarPinRef.current.lookAt(0, 0, 0);
      }
    }
  }, [solarParams, solarResults, viewMode, sceneTheme, geoFeatureId, solarClockVersion, equatorialMeridianMode, digitalSolarMeridianMode, digitalSolarTargetMeridianDeg, digitalSolarSizeMeters, solarWallAzimuthDeg, solarFloorAzimuthDeg, visualStyle, realCityData?.cityName, realCityTrafficProfile, realCityTrafficOverride, bigBenInteriorView, bigBenDioramaMode, bigBenDioramaFactor, bigBenPostTransitionErrorMin, showShadowRing, showVectors, weatherMode, liveWeather, activeWeatherCondition, moonState, fireworksFrequency, autoNewYearShowEnabled, stonehengeReport, enteredBuildingTarget]);

  useEffect(() => {
    fireworksEngineRef.current?.setAudioEnabled(Boolean(fireworksAudioEnabled));
  }, [fireworksAudioEnabled]);

  useEffect(() => {
    fireworksEngineRef.current?.setVolume(fireworksVolume);
  }, [fireworksVolume]);

  useEffect(() => {
    ambientAudioRef.current?.setEnabled(Boolean(ambientAudioEnabled));
    bigBenAudioRef.current?.setEnabled(Boolean(ambientAudioEnabled));
  }, [ambientAudioEnabled]);

  useEffect(() => {
    ambientAudioRef.current?.setVolume(ambientVolume);
    bigBenAudioRef.current?.setVolume((bigBenBellVolume ?? 0.85) * ambientVolume);
  }, [ambientVolume, bigBenBellVolume]);

  useEffect(() => {
    bigBenAudioRef.current?.setTimbre(bigBenBellTimbre);
  }, [bigBenBellTimbre]);

  useEffect(() => {
    bigBenAudioRef.current?.setQuarterIntensity(bigBenQuarterIntensity ?? 1.0);
  }, [bigBenQuarterIntensity]);

  useEffect(() => {
    bigBenAudioRef.current?.setGreatBellIntensity(bigBenGreatBellIntensity ?? 1.25);
  }, [bigBenGreatBellIntensity]);

  useEffect(() => {
    bigBenAudioRef.current?.setReverbAmount(bigBenReverbAmount ?? 0.42);
  }, [bigBenReverbAmount]);

  useEffect(() => {
    bigBenAudioRef.current?.setReverbDecaySec(bigBenReverbDecaySec ?? 3.4);
  }, [bigBenReverbDecaySec]);

  useEffect(() => {
    bigBenAudioRef.current?.setEchoAmount(bigBenEchoAmount ?? 0.28);
  }, [bigBenEchoAmount]);

  useEffect(() => {
    bigBenAudioRef.current?.setEchoDelayMs(bigBenEchoDelayMs ?? 320);
  }, [bigBenEchoDelayMs]);

  useEffect(() => {
    bigBenAudioRef.current?.setEchoFeedback(bigBenEchoFeedback ?? 0.34);
  }, [bigBenEchoFeedback]);

  useEffect(() => {
    bigBenAudioRef.current?.setGreatBellReverbBoost(bigBenGreatBellReverbBoost ?? 1.45);
  }, [bigBenGreatBellReverbBoost]);

  useEffect(() => {
    if (bigBenAudioPreviewSeq > 0 && bigBenAudioPreviewSeq !== lastHandledAudioPreviewSeqRef.current) {
      lastHandledAudioPreviewSeqRef.current = bigBenAudioPreviewSeq;
      bigBenAudioRef.current?.unlock();
      const bId = bigBenAudioPreviewBellIdRef.current ?? 4;
      bigBenAudioRef.current?.strikeBell(bId, 1.0, bId === 4 ? undefined : 2.0);
    }
  }, [bigBenAudioPreviewSeq]);

  useEffect(() => {
    if (bigBenInteriorView === 'none' || bigBenInteractionMode !== 'tocavel') {
      bigBenInteriorHandleRef.current?.setHighlightedInteractive(null);
      lastHoveredBigBenLabelRef.current = null;
      setHoveredBigBenLabel(null);
      if (rendererRef.current?.domElement) {
        rendererRef.current.domElement.style.cursor = '';
      }
    }
  }, [bigBenInteriorView, bigBenInteractionMode]);

  const isInteriorWalkEnabled =
    viewMode === 'landscape' &&
    ((bigBenInteriorView !== 'none' && Boolean(bigBenWalkMode)) ||
      (bigBenInteriorView === 'none' && Boolean(enteredBuildingTarget)));
  const isFreeFlight =
    ((isPersonMode || isDroneCamMode) && bigBenInteriorView === 'none' && !enteredBuildingTarget) ||
    isInteriorWalkEnabled;
  const isCameraMovable =
    isFreeFlight || cameraPreset === 'free360' || bigBenInteriorView !== 'none' || Boolean(enteredBuildingTarget);
  const useSoftwareViceOverlay = isSoftwareGlRef.current && visualStyle === 'gta_vice_city';

  useEffect(() => {
    if (!rendererRef.current || !mountRef.current || !cameraRef.current) return;
    if (isVideoRecording || isPhotoCaptureActive) {
      cameraRef.current.aspect = 16 / 9;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setPixelRatio(1);
      rendererRef.current.setSize(1920, 1080, false);
      composerRef.current?.setSize(1920, 1080);
      bloomPassRef.current?.setSize(1920, 1080);
      return;
    }
    const isSw = isSoftwareGlRef.current;
    let ratio = isSw ? 1 : Math.min(window.devicePixelRatio, 2);
    if (cameraQualityEra === '1980s') ratio = 0.38;
    else if (cameraQualityEra === '1990s') ratio = 0.52;
    else if (cameraQualityEra === '2000s') ratio = 0.78;
    else if (cameraQualityEra === '2030s') ratio = 1.35;
    const w = mountRef.current.clientWidth || window.innerWidth;
    const h = mountRef.current.clientHeight || window.innerHeight;
    cameraRef.current.aspect = w / h;
    cameraRef.current.updateProjectionMatrix();
    rendererRef.current.setPixelRatio(ratio);
    rendererRef.current.setSize(w, h, false);
    composerRef.current?.setSize(w, h);
    bloomPassRef.current?.setSize(w, h);
  }, [cameraQualityEra, isVideoRecording, isPhotoCaptureActive]);

  const getCameraEraFilter = (era?: CameraQualityEra) => {
    switch (era) {
      case '1980s':
        return 'sepia(0.28) saturate(1.5) contrast(1.18) brightness(1.04)';
      case '1990s':
        return 'contrast(1.12) saturate(0.88) brightness(0.98) hue-rotate(4deg)';
      case '2000s':
        return 'contrast(1.18) saturate(1.25) brightness(1.04)';
      case '2010s':
        return 'contrast(1.04) saturate(1.02)';
      case '2020s':
        return 'contrast(1.12) saturate(1.18) brightness(1.06)';
      case '2030s':
        return 'contrast(1.25) saturate(1.45) brightness(1.1) hue-rotate(-10deg)';
      case 'standard':
      default:
        return undefined;
    }
  };
  const eraFilter = getCameraEraFilter(cameraQualityEra);
  const combinedFilter = [
    useSoftwareViceOverlay ? 'saturate(1.28) contrast(1.05) brightness(1.04)' : '',
    eraFilter || '',
  ].filter(Boolean).join(' ') || undefined;

  const isPixelatedEra = cameraQualityEra === '1980s' || cameraQualityEra === '1990s';

  return (
    <div
      className={`relative w-full h-full ${
        isVideoRecording || isPhotoCaptureActive ? 'min-h-0' : 'min-h-[500px]'
      } overflow-hidden bg-slate-950`}
    >
      <div
        ref={mountRef}
        style={{
          touchAction: isFreeFlight ? 'none' : isCameraMovable ? 'auto' : 'pan-y',
          filter: combinedFilter,
          imageRendering: isPixelatedEra ? 'pixelated' : 'auto',
        }}
        className={`w-full h-full ${
          isFreeFlight
            ? 'cursor-crosshair'
            : isCameraMovable
              ? 'cursor-grab active:cursor-grabbing'
              : 'cursor-default'
        }`}
      />
      {useSoftwareViceOverlay && (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-screen opacity-35"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(255, 206, 118, 0.35), rgba(255, 118, 168, 0.16) 45%, rgba(20, 184, 166, 0.12) 100%)',
          }}
        />
      )}
      {cameraQualityEra === '1980s' && (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-overlay opacity-45"
          style={{
            background:
              'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.45) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.04), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.04))',
            backgroundSize: '100% 3px, 3px 100%',
          }}
        />
      )}
      {cameraQualityEra === '1990s' && (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-overlay opacity-30"
          style={{
            background: 'linear-gradient(rgba(0,0,0,0) 50%, rgba(0,0,0,0.3) 50%)',
            backgroundSize: '100% 4px',
          }}
        />
      )}
      {cameraQualityEra === '2030s' && (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-screen opacity-25"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(14, 165, 233, 0.35), rgba(236, 72, 153, 0.18) 60%, transparent 100%)',
          }}
        />
      )}
      {hoveredBigBenLabel &&
        viewMode === 'landscape' &&
        bigBenInteriorView !== 'none' &&
        bigBenInteractionMode === 'tocavel' && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-xl bg-amber-950/95 border border-amber-400/60 text-amber-100 text-xs font-semibold shadow-xl">
            ✋ {hoveredBigBenLabel}
          </div>
        )}
    </div>
  );
});
