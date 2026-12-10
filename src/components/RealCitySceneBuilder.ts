import * as THREE from 'three';
import {
  BuildingInteriorArchetype,
  CustomTerrainAssetManifest,
  EnterableBuildingTarget,
  LoadedTerrainAssetSummary,
  RealCityBuilding,
  RealCityData,
  RealCityTvCameraPreset,
  RealCityVehicleMode,
  TerrainAssetLoadState,
} from '../types/solar';
import { createExteriorFireEscapeGroup } from './BuildingInteriorBuilder';
import { FireworkLaunchSite } from './FireworksEngine3D';
import {
  isBigBenSouthEastOnlyWindow,
  isLondonEyeShowStopWindow,
  SeasonalAtmosphereState,
} from '../services/seasonalFestivalsService';
import {
  RealCityGeographyProfile,
  RealCityLandmarkPlacement,
  resolveRealCityGeographyProfile,
} from '../services/realCityGeographyService';
import {
  CustomTerrainAssetLoader,
  CustomTerrainRuntimeRig,
  IntegratedTerrainHeightSampler,
} from '../services/customTerrainAssetLoader';
import { RealCityTrafficState } from '../services/realCityTrafficService';
import { buildRealCityLivingTraffic } from './RealCityLivingTraffic';
import {
  RealCityClimateCrowdContext,
  RealCityPopulationSnapshot,
} from '../services/realCityPopulationService';
import { CivilClockTransitionProtocolState } from '../engine/solarEngine';
import {
  BigBenMechanicalState,
  evaluateBigBenRenovationState,
  evaluateTelao4RelogiosState,
} from '../services/bigBenChimeService';
import {
  buildLondonThamesAndWestminsterBridge,
  LondonWaterfrontController,
  prepareLondonWaterfrontData,
} from './LondonThamesWaterfront';
import {
  buildSantosCoastWaterfront,
  createSantosCoastBuildingTextures,
  prepareSantosCoastData,
  SantosCoastWaterfrontController,
} from './SantosCoastWaterfront';
import {
  buildWorldCityRealismLayer,
  createWaterRippleNormalTexture,
  WorldCityRealismHandle,
} from './WorldCityRealismLayer';
import {
  computeOrientedFootprintBox,
  localENUToLatLng,
  REAL_CITY_RADIUS_M,
} from '../services/geoProjection';
import { fetchRealCityChunk, RealCityChunkData } from '../services/realCityService';

export interface LondonEyeShowPodTarget {
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  isBarge: boolean;
}

export interface RealCityClickableBuilding {
  building: RealCityBuilding;
  mesh: THREE.Mesh;
}

export interface RealCityActorRig {
  droneGroup: THREE.Group;
  droneRotors: THREE.Mesh[];
  planeGroup: THREE.Group;
  planePropeller: THREE.Group;
  carGroup: THREE.Group;
  carWheelMeshes: THREE.Mesh[];
  carFrontLeftPivot: THREE.Group;
  carFrontRightPivot: THREE.Group;
  carHeadlightMats: THREE.MeshStandardMaterial[];
  carBrakeMat: THREE.MeshStandardMaterial;
}

export interface BuildRealCitySceneOptions {
  customTerrainManifest?: CustomTerrainAssetManifest | null;
  onTerrainLoadStateChange?: (state: TerrainAssetLoadState) => void;
}

export interface RoofFireworkSite {
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirY: number;
  dirZ: number;
}

export interface RealCitySceneHandle {
  cityGroup: THREE.Group;
  data: RealCityData;
  geographyProfile: RealCityGeographyProfile;
  buildings: RealCityBuilding[];
  clickableBuildings: RealCityClickableBuilding[];
  buildingMeshes: THREE.Object3D[];
  enterableBuildings: EnterableBuildingTarget[];
  enterableMeshes: THREE.Object3D[];
  fireworkLaunchSites: FireworkLaunchSite[];
  allBuildingRooftopSites: FireworkLaunchSite[];
  getAllBuildingRooftopSites: () => FireworkLaunchSite[];
  actors: RealCityActorRig;
  terrainHeightAt: (x: number, z: number) => number;
  realAltitudeAslAt: (x: number, z: number) => number;
  getLoadedTerrainAssets: () => LoadedTerrainAssetSummary[];
  getBigBenRoofCameraPose: (outPos: THREE.Vector3, outTarget: THREE.Vector3) => boolean;
  getRealCityTvStudioBuilding: () => EnterableBuildingTarget | null;
  getRealCityTvStudioPose: (outPos: THREE.Vector3, outTarget: THREE.Vector3) => boolean;
  getRealCityTvCameras: () => RealCityTvCameraPreset[];
  getRealCityTvCameraPose: (camIndex: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) => boolean;
  getBigBenQuadCameraPose: (
    quadIdx: 0 | 1 | 2 | 3,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3
  ) => number | null;
  setBigBenQuadCamMeshesVisible: (visible: boolean) => boolean;
  getLondonEyeShowPodTargets: () => LondonEyeShowPodTarget[];
  getBigBenRearCrowdSites: () => FireworkLaunchSite[];
  getBigBenRoofFireworkSites: () => RoofFireworkSite[];
  notifyLondonEyeStrikePulse: (intensity: number) => void;
  getBigBenWorldPosition: (outPos: THREE.Vector3) => boolean;
  getPopulationSnapshot: () => RealCityPopulationSnapshot;
  updateRealCityState: (
    solarAltitudeDeg: number,
    elapsedSec: number,
    deltaSec: number,
    activeVehicleMode: RealCityVehicleMode,
    carSpeedRatio?: number,
    isBraking?: boolean,
    seasonalState?: SeasonalAtmosphereState,
    localCivilDate?: Date,
    trafficState?: RealCityTrafficState,
    bigBenProtocol?: CivilClockTransitionProtocolState,
    bigBenChime?: BigBenMechanicalState,
    postTransitionErrorMin?: number,
    climateCtx?: RealCityClimateCrowdContext
  ) => void;
  streamNeighborhoodChunkAt?: (x: number, z: number) => void;
  dispose: () => void;
}

function createFacadeTextures(maxAnisotropy: number) {
  const styles = [
    {
      kind: 'curtain_glass' as const,
      wall: '#1e293b',
      spandrel: '#2b394d',
      frame: '#475569',
      glassTop: '#60a5fa',
      glassBot: '#1e3a5f',
      lit: '#fef08a',
    },
    {
      kind: 'modern_concrete' as const,
      wall: '#9aa3ad',
      spandrel: '#7c8591',
      frame: '#3f4752',
      glassTop: '#4b657d',
      glassBot: '#293847',
      lit: '#fde68a',
    },
    {
      kind: 'historic_brick' as const,
      wall: '#8c4c38',
      spandrel: '#6f3a29',
      frame: '#d6cfc2',
      glassTop: '#3c5064',
      glassBot: '#1e293b',
      lit: '#fed7aa',
    },
    {
      kind: 'residential_balcony' as const,
      wall: '#cbd5e1',
      spandrel: '#94a3b8',
      frame: '#475569',
      glassTop: '#38bdf8',
      glassBot: '#0c4a6e',
      lit: '#fef9c3',
    },
  ];

  const dayMaps: THREE.CanvasTexture[] = [];
  const emissiveMaps: THREE.CanvasTexture[] = [];

  for (let s = 0; s < styles.length; s++) {
    const st = styles[s];
    const size = 512;
    const dayCanvas = document.createElement('canvas');
    dayCanvas.width = size;
    dayCanvas.height = size;
    const dctx = dayCanvas.getContext('2d')!;

    const emCanvas = document.createElement('canvas');
    emCanvas.width = size;
    emCanvas.height = size;
    const ectx = emCanvas.getContext('2d')!;

    dctx.fillStyle = st.wall;
    dctx.fillRect(0, 0, size, size);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, size, size);

    // Subtle stone / brick / concrete wall micro-texture
    if (st.kind === 'historic_brick') {
      const brickH = 8;
      const brickW = 24;
      for (let by = 0; by < size; by += brickH) {
        dctx.fillStyle = 'rgba(235, 225, 210, 0.14)';
        dctx.fillRect(0, by, size, 1);
        const offset = (Math.floor(by / brickH) % 2) * (brickW * 0.5);
        for (let bx = -offset; bx < size; bx += brickW) {
          const v = Math.abs(Math.sin(bx * 0.17 + by * 0.31));
          dctx.fillStyle = v > 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(255,210,180,0.06)';
          dctx.fillRect(bx + 1, by + 1, brickW - 2, brickH - 2);
        }
      }
    } else if (st.kind === 'modern_concrete' || st.kind === 'residential_balcony') {
      for (let i = 0; i < 1600; i++) {
        const px = (i * 97) % size;
        const py = (i * 53) % size;
        dctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.05)';
        dctx.fillRect(px, py, 2, 2);
      }
    }

    const cols = 4; // 12m width -> 3.0m structural bay
    const rows = 8; // 27m height -> 3.375m floor-to-floor
    const cellW = size / cols;
    const cellH = size / rows;

    for (let r = 0; r < rows; r++) {
      // Floor slab / spandrel band
      dctx.fillStyle = st.spandrel;
      dctx.fillRect(0, r * cellH, size, st.kind === 'curtain_glass' ? 14 : 7);

      if (st.kind === 'curtain_glass') {
        dctx.fillStyle = 'rgba(255,255,255,0.12)';
        dctx.fillRect(0, r * cellH + 14, size, 2);
      }

      for (let c = 0; c < cols; c++) {
        const padX = st.kind === 'curtain_glass' ? 6 : 16;
        const padTop = st.kind === 'curtain_glass' ? 16 : 11;
        const padBot = st.kind === 'curtain_glass' ? 4 : 9;
        const wx = c * cellW + padX;
        const wy = r * cellH + padTop;
        const ww = cellW - padX * 2;
        const wh = cellH - padTop - padBot;

        // Window recess + architectural frame / sill
        dctx.fillStyle = st.frame;
        dctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        if (st.kind === 'historic_brick') {
          dctx.fillStyle = '#e2d9c8';
          dctx.fillRect(wx - 4, wy + wh + 1, ww + 8, 4);
        }

        // Glazing gradient with subtle sky reflection
        const glassGrad = dctx.createLinearGradient(wx, wy, wx, wy + wh);
        glassGrad.addColorStop(0, st.glassTop);
        glassGrad.addColorStop(1, st.glassBot);
        dctx.fillStyle = glassGrad;
        dctx.fillRect(wx, wy, ww, wh);

        // Diagonal sky glare streak & central mullion
        dctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        dctx.beginPath();
        dctx.moveTo(wx + 2, wy + wh);
        dctx.lineTo(wx + ww * 0.45, wy);
        dctx.lineTo(wx + ww * 0.65, wy);
        dctx.lineTo(wx + ww * 0.2, wy + wh);
        dctx.closePath();
        dctx.fill();

        dctx.fillStyle = st.frame;
        dctx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);

        // Partial lowered interior blinds on random rooms
        const blindHash = Math.abs(Math.sin((s + 2) * 31.7 + r * 11.3 + c * 5.9));
        if (blindHash > 0.48) {
          const blindH = wh * (0.28 + (blindHash - 0.48) * 0.9);
          dctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
          dctx.fillRect(wx, wy, ww, Math.min(wh * 0.72, blindH));
        }

        // Residential balcony guardrail
        if (st.kind === 'residential_balcony') {
          dctx.fillStyle = '#64748b';
          dctx.fillRect(wx - 6, wy + wh - 13, ww + 12, 3);
          dctx.fillStyle = 'rgba(148, 163, 184, 0.48)';
          dctx.fillRect(wx - 5, wy + wh - 10, ww + 10, 10);
        }

        // Nighttime emissive illumination variance (warm lit rooms vs unlit)
        const hash = Math.abs(Math.sin((s + 1) * 19.3 + r * 7.1 + c * 13.7));
        if (hash > 0.34) {
          ectx.fillStyle = st.lit;
          ectx.globalAlpha = 0.68 + 0.32 * Math.abs(Math.cos(r * 4.1 + c * 8.3));
          ectx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
          ectx.globalAlpha = 1;
          ectx.fillStyle = 'rgba(0,0,0,0.45)';
          ectx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
        }
      }
    }

    const dayTex = new THREE.CanvasTexture(dayCanvas);
    dayTex.wrapS = THREE.RepeatWrapping;
    dayTex.wrapT = THREE.RepeatWrapping;
    dayTex.colorSpace = THREE.SRGBColorSpace;
    dayTex.anisotropy = maxAnisotropy;
    dayMaps.push(dayTex);

    const emTex = new THREE.CanvasTexture(emCanvas);
    emTex.wrapS = THREE.RepeatWrapping;
    emTex.wrapT = THREE.RepeatWrapping;
    emTex.colorSpace = THREE.SRGBColorSpace;
    emTex.anisotropy = maxAnisotropy;
    emissiveMaps.push(emTex);
  }

  return { dayMaps, emissiveMaps };
}

function createTintableFacadeTexture(maxAnisotropy: number) {
  const size = 512;
  const dayCanvas = document.createElement('canvas');
  dayCanvas.width = size;
  dayCanvas.height = size;
  const dctx = dayCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const ectx = emCanvas.getContext('2d')!;

  dctx.fillStyle = '#f3f5f8';
  dctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1400; i++) {
    const px = (i * 83) % size;
    const py = (i * 47) % size;
    dctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.06)';
    dctx.fillRect(px, py, 2, 2);
  }

  const cols = 4;
  const rows = 8;
  const cellW = size / cols;
  const cellH = size / rows;
  for (let r = 0; r < rows; r++) {
    dctx.fillStyle = 'rgba(0,0,0,0.08)';
    dctx.fillRect(0, r * cellH, size, 4);

    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 15;
      const wy = r * cellH + 10;
      const ww = cellW - 30;
      const wh = cellH - 19;

      dctx.fillStyle = '#94a3b8';
      dctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      const glassGrad = dctx.createLinearGradient(wx, wy, wx, wy + wh);
      glassGrad.addColorStop(0, '#475569');
      glassGrad.addColorStop(1, '#1e293b');
      dctx.fillStyle = glassGrad;
      dctx.fillRect(wx, wy, ww, wh);
      dctx.fillStyle = '#94a3b8';
      dctx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);

      const hash = Math.abs(Math.sin((r + 1) * 9.7 + (c + 1) * 14.3));
      if (hash > 0.3) {
        ectx.fillStyle = '#fef08a';
        ectx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
      }
    }
  }

  const dayTex = new THREE.CanvasTexture(dayCanvas);
  dayTex.wrapS = THREE.RepeatWrapping;
  dayTex.wrapT = THREE.RepeatWrapping;
  dayTex.colorSpace = THREE.SRGBColorSpace;
  dayTex.anisotropy = maxAnisotropy;

  const emTex = new THREE.CanvasTexture(emCanvas);
  emTex.wrapS = THREE.RepeatWrapping;
  emTex.wrapT = THREE.RepeatWrapping;
  emTex.colorSpace = THREE.SRGBColorSpace;
  emTex.anisotropy = maxAnisotropy;

  return { dayTex, emTex };
}

function applyInstancedWorldUvScale(mat: THREE.MeshStandardMaterial) {
  mat.customProgramCacheKey = () => 'instanced_world_facade_uv_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 _instScale = vec3(
          length(instanceMatrix[0].xyz),
          length(instanceMatrix[1].xyz),
          length(instanceMatrix[2].xyz)
        );
        float _hSpan = abs(objectNormal.x) > 0.5 ? _instScale.z : _instScale.x;
        vec2 _worldTile = vec2(max(0.5, _hSpan / 12.0), max(0.35, _instScale.y / 27.0));
        #ifdef USE_MAP
          vMapUv *= _worldTile;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv *= _worldTile;
        #endif
      #endif`
    );
  };
  return mat;
}

function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#222730';
  ctx.fillRect(0, 0, size, size);

  // Subtle worn tire lanes
  ctx.fillStyle = 'rgba(15, 19, 25, 0.24)';
  ctx.fillRect(size * 0.16, 0, size * 0.22, size);
  ctx.fillRect(size * 0.62, 0, size * 0.22, size);

  // Mineral aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const px = (i * 157 + ((i * 13) % 7)) % size;
    const py = (i * 263 + ((i * 29) % 11)) % size;
    ctx.fillStyle =
      i % 5 === 0
        ? 'rgba(148, 163, 184, 0.12)'
        : i % 2 === 0
          ? 'rgba(0, 0, 0, 0.16)'
          : 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(px, py, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSidewalkPaverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#64707d';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const shade = 104 + Math.round(Math.abs(Math.sin(r * 9.1 + c * 17.3)) * 18);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 9})`;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
    }
  }
  for (let i = 0; i < 2200; i++) {
    const px = (i * 113) % size;
    const py = (i * 197) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(px, py, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDashedLaneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 128);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(2, 12, 12, 54);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTerrainDetailTexture(maxAnisotropy: number, repeatCount: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  // Neutral bright base so Three.js vertexColors preserve authentic terrain hues cleanly
  ctx.fillStyle = '#eceff2';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 5200; i++) {
    const px = (i * 139) % size;
    const py = (i * 227) % size;
    const sz = 2 + (i % 4);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(30,41,59,0.12)';
    ctx.fillRect(px, py, sz, sz);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatCount, repeatCount);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createParkGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2d5c34';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 5600; i++) {
    const px = (i * 127) % size;
    const py = (i * 241) % size;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(134, 239, 172, 0.11)'
        : i % 2 === 0
          ? 'rgba(20, 83, 45, 0.22)'
          : 'rgba(74, 222, 128, 0.08)';
    ctx.fillRect(px, py, 2, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // ShapeGeometry UVs are in meters -> 1 tile = 14m x 14m lawn patch
  tex.repeat.set(1 / 14, 1 / 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function pointArrayToThreeShape(poly: Array<[number, number]>): THREE.Shape | null {
  if (!Array.isArray(poly) || poly.length < 3) return null;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const [x, z] = poly[i];
    // Avoid duplicate consecutive closing point
    if (i > 0 && Math.hypot(x - poly[i - 1][0], z - poly[i - 1][1]) < 0.05) continue;
    // Shape uses (x, -z) so geo.rotateX(-PI/2) maps back cleanly to (x, y_up, +z)
    pts.push(new THREE.Vector2(x, -z));
  }
  if (pts.length < 3) return null;
  if (THREE.ShapeUtils.isClockWise(pts)) {
    pts.reverse();
  }
  const shape = new THREE.Shape(pts);
  shape.closePath();
  return shape;
}

function createCopacabanaCalcadaoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 256);

  // Authentic Copacabana Portuguese stone wave mosaic (Burle Marx)
  ctx.fillStyle = '#111827';
  const rows = 4;
  const bandH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    ctx.beginPath();
    const yBase = r * bandH + bandH * 0.25;
    ctx.moveTo(0, yBase);
    for (let x = 0; x <= 256; x += 8) {
      const y = yBase + Math.sin((x / 256) * Math.PI * 2) * (bandH * 0.28);
      ctx.lineTo(x, y);
    }
    for (let x = 256; x >= 0; x -= 8) {
      const y = yBase + bandH * 0.42 + Math.sin((x / 256) * Math.PI * 2) * (bandH * 0.28);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function sampleElevationGridHeight(data: RealCityData, x: number, z: number): number {
  const grid = data.elevationGrid;
  if (!grid || !grid.values || grid.values.length === 0 || grid.size < 2) return 0;
  const gs = grid.size;
  const span = grid.spanMeters;
  const u = Math.max(0, Math.min(1, (x + span) / (2 * span)));
  const v = Math.max(0, Math.min(1, (z + span) / (2 * span)));
  const gx = u * (gs - 1);
  const gz = v * (gs - 1);
  const ix = Math.min(gs - 2, Math.floor(gx));
  const iz = Math.min(gs - 2, Math.floor(gz));
  const fx = gx - ix;
  const fz = gz - iz;
  const idx00 = iz * gs + ix;
  const idx10 = iz * gs + (ix + 1);
  const idx01 = (iz + 1) * gs + ix;
  const idx11 = (iz + 1) * gs + (ix + 1);
  const h00 = (grid.values[idx00] ?? grid.baseElevationM) - grid.baseElevationM;
  const h10 = (grid.values[idx10] ?? grid.baseElevationM) - grid.baseElevationM;
  const h01 = (grid.values[idx01] ?? grid.baseElevationM) - grid.baseElevationM;
  const h11 = (grid.values[idx11] ?? grid.baseElevationM) - grid.baseElevationM;
  const h0 = h00 * (1 - fx) + h10 * fx;
  const h1 = h01 * (1 - fx) + h11 * fx;
  return h0 * (1 - fz) + h1 * fz;
}

function getOceanSignedDist(profile: RealCityGeographyProfile, x: number, z: number): number {
  const d = profile.oceanDistanceM;
  if (profile.oceanSide === 'south') return z - d;
  if (profile.oceanSide === 'north') return -d - z;
  if (profile.oceanSide === 'east') return x - d;
  if (profile.oceanSide === 'west') return -d - x;
  if (profile.oceanSide === 'bay') return Math.max(z - d, x - d);
  return -9999;
}

interface BigBenClockFaceHands {
  hourPivot: THREE.Group;
  minutePivot: THREE.Group;
  dialMesh: THREE.Mesh;
  bezelMesh: THREE.Mesh;
  handMeshes: THREE.Mesh[];
  prussianDialMat: THREE.MeshStandardMaterial;
  blackDialMat: THREE.MeshStandardMaterial;
}

interface BigBenFaceFloodRig {
  spotLight: THREE.SpotLight;
  lensMat: THREE.MeshStandardMaterial;
  washMat: THREE.MeshBasicMaterial;
  beamMat: THREE.MeshBasicMaterial;
  overlays: THREE.Mesh[];
}

interface ExteriorBelfryRig {
  bellMesh: THREE.Mesh;
  hammerPivot: THREE.Group;
}

interface BigBenScaffoldWorkerRig {
  group: THREE.Group;
  baseY: number;
  phase: number;
  minProgress: number;
  dialIdx?: number;
}

interface LandmarkAnimRefs {
  bondinhoCabin?: THREE.Group;
  bondinhoStart?: THREE.Vector3;
  bondinhoEnd?: THREE.Vector3;
  londonEyeWheel?: THREE.Group;
  londonEyeHubAnchor?: THREE.Object3D;
  londonEyeRimShowMat?: THREE.MeshStandardMaterial;
  londonEyePodShowMat?: THREE.MeshStandardMaterial;
  londonEyeSpokeShowMat?: THREE.MeshStandardMaterial;
  londonEyePodsGroup?: THREE.Group;
  londonEyeRimPodAnchors?: Array<{ anchor: THREE.Object3D; dirLocal: THREE.Vector3 }>;
  londonEyeBargePodAnchors?: THREE.Object3D[];
  bigBenFaces?: BigBenClockFaceHands[];
  bigBenDialMat?: THREE.MeshStandardMaterial;
  bigBenDialBlackMat?: THREE.MeshStandardMaterial;
  bigBenBlackHandMat?: THREE.MeshStandardMaterial;
  bigBenPrussianHandMat?: THREE.MeshStandardMaterial;
  bigBenBlackBezelMat?: THREE.MeshStandardMaterial;
  bigBenGoldBezelMat?: THREE.MeshStandardMaterial;
  bigBenSpireMat?: THREE.MeshStandardMaterial;
  bigBenStGeorgeWhiteMat?: THREE.MeshStandardMaterial;
  bigBenStGeorgeRedMat?: THREE.MeshStandardMaterial;
  bigBenAyrtonBeaconMat?: THREE.MeshStandardMaterial;
  bigBenScaffoldGroup?: THREE.Group;
  bigBenScaffoldTiers?: Array<{ threshold: number; group: THREE.Group }>;
  bigBenClockCornerScaffolds?: THREE.Group;
  bigBenClockFaceScaffolds?: THREE.Group[];
  bigBenBelfrySpireScaffold?: THREE.Group;
  bigBenExtWorkersGroup?: THREE.Group;
  bigBenExtWorkerRigs?: BigBenScaffoldWorkerRig[];
  bigBenFloodLightsSE?: THREE.SpotLight[];
  bigBenFloodLightsNW?: THREE.SpotLight[];
  bigBenFaceFloodRigs?: Array<BigBenFaceFloodRig | undefined>;
  bigBenRoofCamAnchor?: THREE.Object3D;
  bigBenRoofCamRig?: THREE.Group;
  bigBenQuadCamGroup?: THREE.Group;
  bigBenQuadCamAnchors?: Array<{
    camAnchor: THREE.Object3D;
    targetAnchor: THREE.Object3D;
    fov: number;
  }>;
  bigBenWorldCenter?: THREE.Vector3;
  exteriorBelfryRigs?: ExteriorBelfryRig[];
  exteriorBelfryGlowMat?: THREE.MeshStandardMaterial;
  exteriorBelfryLight?: THREE.PointLight;
  oceanFoamMat?: THREE.MeshStandardMaterial;
  landmarkBeaconMats: THREE.MeshStandardMaterial[];
}

function createBigBenUplightTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 256);

  // Soft vertical floodlight fade from ground uplight projectors up toward the clock cornices
  const vertGrad = ctx.createLinearGradient(0, 256, 0, 0);
  vertGrad.addColorStop(0.0, 'rgba(255, 224, 150, 0.92)');
  vertGrad.addColorStop(0.28, 'rgba(253, 200, 102, 0.62)');
  vertGrad.addColorStop(0.68, 'rgba(251, 185, 80, 0.28)');
  vertGrad.addColorStop(1.0, 'rgba(251, 185, 80, 0.04)');
  ctx.fillStyle = vertGrad;
  ctx.fillRect(0, 0, 128, 256);

  // Three warm overlapping ground-projector scalloped cones along facade width
  [26, 64, 102].forEach((cx) => {
    const beam = ctx.createRadialGradient(cx, 252, 4, cx, 195, 76);
    beam.addColorStop(0, 'rgba(255, 248, 214, 0.85)');
    beam.addColorStop(0.45, 'rgba(253, 214, 122, 0.38)');
    beam.addColorStop(1, 'rgba(253, 214, 122, 0.0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(cx, 225, 76, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBigBenClockDialTexture(variant: 'prussian' | 'black_1930s' = 'prussian'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.47;
  const isPrussian = variant === 'prussian';

  // Opal cream backlit glass background (slightly soot-aged before 2019–2022 restoration)
  const bg = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
  bg.addColorStop(0, isPrussian ? '#fffdf6' : '#f7efd9');
  bg.addColorStop(0.7, isPrussian ? '#fbf2d6' : '#e6d8b3');
  bg.addColorStop(1, isPrussian ? '#ecd9a4' : '#cbb98b');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Outer bezel ring (Gold restored vs 1930s blackened iron)
  ctx.strokeStyle = isPrussian ? '#c59b27' : '#262b33';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isPrussian ? '#16325b' : '#111827';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 18, 0, Math.PI * 2);
  ctx.stroke();

  // Minute track outer & inner rings
  const trackOuter = r * 0.87;
  const trackInner = r * 0.80;
  ctx.strokeStyle = isPrussian ? '#16325b' : '#111827';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, trackOuter, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, trackInner, 0, Math.PI * 2);
  ctx.stroke();

  // 60 minute ticks
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2;
    const isHour = m % 5 === 0;
    const r0 = isHour ? trackInner - 4 : trackInner + 2;
    const r1 = trackOuter;
    ctx.strokeStyle = isPrussian ? '#16325b' : '#0f172a';
    ctx.lineWidth = isHour ? 5.5 : 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0);
    ctx.lineTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1);
    ctx.stroke();
  }

  // Inner Gothic Roman chapter ring
  ctx.strokeStyle = isPrussian ? '#c59b27' : '#334155';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.50, 0, Math.PI * 2);
  ctx.stroke();

  // Central Tudor rose filigree circle
  ctx.fillStyle = isPrussian ? '#e8cf86' : '#bfa773';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isPrussian ? '#9a7414' : '#1e293b';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 12 Roman numerals (I - XII): Prussian Blue (#16325b) vs 1930s Black (#0f172a)
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = isPrussian ? '#16325b' : '#0f172a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const numR = r * 0.65;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const nx = cx + Math.sin(a) * numR;
    const ny = cy - Math.cos(a) * numR;
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(a);
    ctx.fillText(numerals[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ReliefBuildResult {
  animRefs: LandmarkAnimRefs;
  sampler: IntegratedTerrainHeightSampler;
  terrainGeo: THREE.BufferGeometry;
}

function buildGeographicReliefAndOcean(
  cityGroup: THREE.Group,
  data: RealCityData,
  profile: RealCityGeographyProfile,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): ReliefBuildResult {
  const animRefs: LandmarkAnimRefs = { landmarkBeaconMats: [] };

  // Compute urban core envelope so terrain blends cleanly to y = -0.05 under city streets/buildings
  let maxUrbanR = 230;
  for (let i = 0; i < data.buildings.length; i++) {
    const b = data.buildings[i];
    const dist = Math.hypot(b.cx, b.cz) + Math.max(b.maxX - b.minX, b.maxZ - b.minZ) * 0.6;
    if (dist < 420 && dist > maxUrbanR) maxUrbanR = dist;
  }
  const innerFlatR = Math.min(265, Math.max(200, maxUrbanR * 0.92));
  const outerBlendR = innerFlatR + 165;

  const sampler = new IntegratedTerrainHeightSampler(data, profile, innerFlatR, outerBlendR);

  // Build sculpted terrain relief skirt outside the central urban grid (higher mesh density for iconic monoliths)
  const segs = isSoftwareGl ? 52 : 96;
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(3400, 3400, segs, segs));
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const col = new THREE.Color();

  const isDesert = profile.ambientBiome === 'desert_dunes';
  const isSubpolar = profile.ambientBiome === 'polar_fjord';
  const isRainforest = profile.ambientBiome === 'rainforest_river';

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const r = Math.hypot(x, z);
    const y = sampler.sampleSceneY(x, z);
    posAttr.setY(i, y);

    // Vertex biome coloring
    const absElev = sampler.sampleElevationAslM(x, z);
    const oceanDist = getOceanSignedDist(profile, x, z);
    if (oceanDist > -28 && oceanDist <= 18 && profile.hasBeach && y < 6) {
      col.setHex(0xe2c385); // Sandy beach
    } else if (isDesert) {
      col.setHex(y > 14 ? 0xd9a76a : 0xc89355);
    } else if (absElev >= profile.snowLineElevationM || (isSubpolar && y > 32)) {
      col.setHex(0xf1f5f9); // Alpine / subpolar snow
    } else if (y > 55) {
      col.setHex(0x6b7280); // Granite peaks
    } else if (y > 16) {
      col.setHex(isRainforest ? 0x16532e : 0x2d5a34); // Forested slopes
    } else if (r < innerFlatR) {
      col.setHex(0x28303b); // City foundation
    } else {
      col.setHex(isSubpolar ? 0x475569 : isRainforest ? 0x1d4d2c : 0x325236);
    }
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainTex = trackTex(createTerrainDetailTexture(maxAnisotropy, 220));
  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: terrainTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.03,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = !isSoftwareGl;
  cityGroup.add(terrainMesh);

  // Real OSM beaches (skip for Santos since SantosCoastWaterfront renders graded wet/dry sand & waves)
  if (data.beaches && data.beaches.length > 0 && profile.profileId !== 'santos_litoral_50km') {
    const sandMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe6c88a, roughness: 0.94, side: THREE.DoubleSide })
    );
    data.beaches.forEach((b) => {
      const shape = pointArrayToThreeShape(b.polygon);
      if (!shape) return;
      const geo = trackGeo(new THREE.ShapeGeometry(shape));
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, sandMat);
      m.position.y = 0.022;
      m.receiveShadow = !isSoftwareGl;
      cityGroup.add(m);
    });
  }

  // Coastal Ocean / Bay + Sandy Beach + Copacabana Calçadão
  if (profile.oceanSide !== 'none' && profile.profileId !== 'santos_litoral_50km') {
    const d = profile.oceanDistanceM;
    const coastalWaterNorm = trackTex(createWaterRippleNormalTexture(maxAnisotropy));
    coastalWaterNorm.repeat.set(60, 30);
    const oceanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: profile.ambientBiome === 'polar_fjord' ? 0x0f3b57 : 0x075985,
        normalMap: coastalWaterNorm,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.14,
        metalness: 0.78,
        transparent: true,
        opacity: 0.94,
      })
    );
    const foamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        roughness: 0.55,
        transparent: true,
        opacity: 0.65,
      })
    );
    animRefs.oceanFoamMat = foamMat;

    const addCoastalStrip = (w: number, len: number, px: number, pz: number, rotY: number) => {
      const seaMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, len)), oceanMat);
      seaMesh.rotation.order = 'YXZ';
      seaMesh.rotation.y = rotY;
      seaMesh.rotation.x = -Math.PI / 2;
      seaMesh.position.set(px, -0.18, pz);
      cityGroup.add(seaMesh);

      const foamMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, 6.5)), foamMat);
      foamMesh.rotation.order = 'YXZ';
      foamMesh.rotation.y = rotY;
      foamMesh.rotation.x = -Math.PI / 2;
      // Edge closest to city
      const edgeOffset = len * 0.5 - 3.2;
      foamMesh.position.set(
        px - Math.sin(rotY) * edgeOffset,
        -0.12,
        pz - Math.cos(rotY) * edgeOffset
      );
      cityGroup.add(foamMesh);

      if (profile.hasBeach) {
        const beachMesh = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(w, 46)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xe7ca8f, roughness: 0.94 }))
        );
        beachMesh.rotation.order = 'YXZ';
        beachMesh.rotation.y = rotY;
        beachMesh.rotation.x = -Math.PI / 2;
        const beachOffset = len * 0.5 + 18;
        beachMesh.position.set(
          px - Math.sin(rotY) * beachOffset,
          0.018,
          pz - Math.cos(rotY) * beachOffset
        );
        beachMesh.receiveShadow = !isSoftwareGl;
        cityGroup.add(beachMesh);
      }

      if (profile.hasCopacabanaCalcadao) {
        const calcTex = trackTex(createCopacabanaCalcadaoTexture(maxAnisotropy));
        const calcMat = trackMat(
          new THREE.MeshStandardMaterial({ map: calcTex, roughness: 0.72, metalness: 0.05 })
        );
        const calcMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, 14)), calcMat);
        calcMesh.rotation.order = 'YXZ';
        calcMesh.rotation.y = rotY;
        calcMesh.rotation.x = -Math.PI / 2;
        const calcOffset = len * 0.5 + 46;
        calcMesh.position.set(
          px - Math.sin(rotY) * calcOffset,
          0.036,
          pz - Math.cos(rotY) * calcOffset
        );
        calcMesh.receiveShadow = !isSoftwareGl;
        cityGroup.add(calcMesh);
      }
    };

    if (profile.oceanSide === 'south') {
      addCoastalStrip(3600, 1800, 0, d + 900, 0);
    } else if (profile.oceanSide === 'north') {
      addCoastalStrip(3600, 1800, 0, -(d + 900), Math.PI);
    } else if (profile.oceanSide === 'east') {
      addCoastalStrip(3600, 1800, d + 900, 0, Math.PI / 2);
    } else if (profile.oceanSide === 'west') {
      addCoastalStrip(3600, 1800, -(d + 900), 0, -Math.PI / 2);
    } else if (profile.oceanSide === 'bay') {
      addCoastalStrip(3600, 1600, 0, d + 800, 0);
      addCoastalStrip(3600, 1600, d + 800, 0, Math.PI / 2);
    }
  }

  return { animRefs, sampler, terrainGeo };
}

function buildIconicLandmark(
  lm: RealCityLandmarkPlacement,
  cityGroup: THREE.Group,
  animRefs: LandmarkAnimRefs,
  sampler: IntegratedTerrainHeightSampler,
  isSoftwareGl: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
) {
  // Landmarks with dedicated terrain-integrated DEM assemblies in CustomTerrainAssetLoader
  if (
    lm.kind === 'pao_de_acucar' ||
    lm.kind === 'cristo_redentor' ||
    lm.kind === 'serra_da_estrela' ||
    lm.kind === 'table_mountain' ||
    lm.kind === 'acropolis_parthenon' ||
    lm.kind === 'pyramids_giza'
  ) {
    return;
  }

  const grp = new THREE.Group();
  const baseGroundY = Math.max(-0.05, sampler.sampleSceneY(lm.x, lm.z));
  grp.position.set(lm.x, baseGroundY, lm.z);
  if (lm.yawRad) grp.rotation.y = lm.yawRad;
  if (lm.scale) grp.scale.setScalar(lm.scale);

  const graniteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.92 }));
  const darkGraniteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.94 }));
  const whiteStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 }));

  if (lm.kind === 'copacabana_beach') {
    // Atlantic beachfront palm avenue, lifeguard postos & colorful parasols along Av. Atlântica
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5c3e, roughness: 0.9 }));
    const frondMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 }));
    const umbrellaColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xf97316];
    const umbMats = umbrellaColors.map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, side: THREE.DoubleSide }))
    );

    const palmCount = isSoftwareGl ? 10 : 18;
    for (let i = 0; i < palmCount; i++) {
      const px = -240 + (i / (palmCount - 1)) * 480;
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 8.5, 6)), trunkMat);
      trunk.position.set(px, 4.25, -45);
      grp.add(trunk);
      const crown = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 2.2, 6)), frondMat);
      crown.position.set(px, 8.8, -45);
      grp.add(crown);
    }

    const umbrellaCount = isSoftwareGl ? 16 : 30;
    for (let i = 0; i < umbrellaCount; i++) {
      const ux = -220 + (i / umbrellaCount) * 440 + Math.sin(i * 3.1) * 6;
      const uz = -24 + Math.cos(i * 1.9) * 10;
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5)), whiteStoneMat);
      pole.position.set(ux, 1.1, uz);
      grp.add(pole);
      const canopy = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.45, 0.65, 7)),
        umbMats[i % umbMats.length]
      );
      canopy.position.set(ux, 2.25, uz);
      grp.add(canopy);
    }

    // Iconic Copacabana Posto guard towers
    [-110, 110].forEach((px) => {
      const posto = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 4.2, 4.0)), whiteStoneMat);
      posto.position.set(px, 2.1, -40);
      grp.add(posto);
    });
  } else if (lm.kind === 'eiffel_tower') {
    const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x785d46, metalness: 0.55, roughness: 0.45 }));
    const tier1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(18, 34, 48, 4)), ironMat);
    tier1.rotation.y = Math.PI / 4;
    tier1.position.y = 24;
    grp.add(tier1);
    const tier2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9, 17, 58, 4)), ironMat);
    tier2.rotation.y = Math.PI / 4;
    tier2.position.y = 75;
    grp.add(tier2);
    const tier3 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 8, 72, 4)), ironMat);
    tier3.rotation.y = Math.PI / 4;
    tier3.position.y = 138;
    grp.add(tier3);
    const deck1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 3.5, 28)), ironMat);
    deck1.position.y = 48;
    grp.add(deck1);
    const deck2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 3, 16)), ironMat);
    deck2.position.y = 102;
    grp.add(deck2);
    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.8 })
    );
    animRefs.landmarkBeaconMats.push(beaconMat);
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.4, 10, 10)), beaconMat);
    beacon.position.y = 176;
    grp.add(beacon);
  } else if (lm.kind === 'statue_of_liberty') {
    const copperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5ea58d, roughness: 0.55, metalness: 0.25 }));
    const torchMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
    );
    animRefs.landmarkBeaconMats.push(torchMat);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(18, 22, 10, 10)), graniteMat);
    base.position.y = 5;
    grp.add(base);
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 34, 14)), whiteStoneMat);
    ped.position.y = 26;
    grp.add(ped);
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 6.2, 34, 10)), copperMat);
    body.position.y = 60;
    grp.add(body);
    const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.3, 16, 8)), copperMat);
    arm.position.set(4.5, 79, 0);
    arm.rotation.z = -0.18;
    grp.add(arm);
    const torch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.2, 8, 8)), torchMat);
    torch.position.set(6, 88, 0);
    grp.add(torch);
  } else if (lm.kind === 'golden_gate') {
    const ggMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc0392b, metalness: 0.45, roughness: 0.35 }));
    const roadDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(420, 3.2, 16)), darkGraniteMat);
    roadDeck.position.y = 32;
    grp.add(roadDeck);
    [-110, 110].forEach((tx) => {
      [-7, 7].forEach((tz) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 112, 4.2)), ggMat);
        leg.position.set(tx, 56, tz);
        grp.add(leg);
      });
      const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 4.5, 16)), ggMat);
      brace.position.set(tx, 96, 0);
      grp.add(brace);
    });
    // Main parabolic cables
    [-7, 7].forEach((cz) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const x = -210 + (i / 24) * 420;
        const y = i <= 6
          ? 34 + (i / 6) * 76
          : i >= 18
            ? 110 - ((i - 18) / 6) * 76
            : 36 + Math.pow((i - 12) / 6, 2) * 74;
        pts.push(new THREE.Vector3(x, y, cz));
      }
      grp.add(new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(pts)), trackMat(new THREE.LineBasicMaterial({ color: 0xc0392b }))));
    });
  } else if (lm.kind === 'burj_khalifa') {
    const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbae6fd, metalness: 0.85, roughness: 0.14 }));
    const tiers = [
      { r: 22, h: 68, y: 34 },
      { r: 16, h: 72, y: 98 },
      { r: 10, h: 68, y: 158 },
      { r: 5.5, h: 58, y: 212 },
      { r: 1.6, h: 52, y: 262 },
    ];
    tiers.forEach((t) => {
      const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(t.r * 0.72, t.r, t.h, 6)), glassMat);
      cyl.position.y = t.y;
      grp.add(cyl);
    });
    const tipMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x38bdf8, emissiveIntensity: 0.9 })
    );
    animRefs.landmarkBeaconMats.push(tipMat);
    const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.2, 8, 8)), tipMat);
    tip.position.y = 290;
    grp.add(tip);
  } else if (lm.kind === 'big_ben') {
    const clockStone = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6b47e, roughness: 0.78 }));
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.78, roughness: 0.28 })
    );
    const blackBezelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.65, roughness: 0.45 })
    );
    // Authentic Big Ben Prussian Blue hand color (restored 2019-2022) vs 1930s Black hands
    const prussianBlueHandMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x16325b, metalness: 0.42, roughness: 0.34 })
    );
    const black1930sHandMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.38, roughness: 0.48 })
    );
    const dialTex = trackTex(createBigBenClockDialTexture('prussian'));
    const dialBlackTex = trackTex(createBigBenClockDialTexture('black_1930s'));
    const bigBenDialMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: dialTex,
        emissiveMap: dialTex,
        emissive: new THREE.Color(0xfef3c7),
        emissiveIntensity: 0.34,
        roughness: 0.42,
      })
    );
    const bigBenDialBlackMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: dialBlackTex,
        emissiveMap: dialBlackTex,
        emissive: new THREE.Color(0xfde68a),
        emissiveIntensity: 0.30,
        roughness: 0.48,
      })
    );
    const bigBenSpireMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x263140, metalness: 0.55, roughness: 0.62 })
    );
    const bigBenStGeorgeWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    const bigBenStGeorgeRedMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 })
    );

    animRefs.bigBenDialMat = bigBenDialMat;
    animRefs.bigBenDialBlackMat = bigBenDialBlackMat;
    animRefs.bigBenBlackHandMat = black1930sHandMat;
    animRefs.bigBenPrussianHandMat = prussianBlueHandMat;
    animRefs.bigBenBlackBezelMat = blackBezelMat;
    animRefs.bigBenGoldBezelMat = goldMat;
    animRefs.bigBenSpireMat = bigBenSpireMat;
    animRefs.bigBenStGeorgeWhiteMat = bigBenStGeorgeWhiteMat;
    animRefs.bigBenStGeorgeRedMat = bigBenStGeorgeRedMat;
    if (!animRefs.bigBenFaces) animRefs.bigBenFaces = [];

    const ayrtonBeaconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.9 })
    );
    animRefs.bigBenAyrtonBeaconMat = ayrtonBeaconMat;

    // Elizabeth Tower (Big Ben) centered on real WGS84 coordinates (0, 0, 0)
    const towerGrp = new THREE.Group();

    // Elizabeth Tower Plaza / Parliament Precinct Terrace (off street, real Westminster geography)
    const plazaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8795a1, roughness: 0.82 }));
    const plazaLawnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b4320, roughness: 0.9 }));
    const plazaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 0.75, 40)), plazaMat);
    plazaBase.position.set(0, -0.36, 10);
    towerGrp.add(plazaBase);
    const lawnPlaza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(40, 0.65, 18)), plazaLawnMat);
    lawnPlaza.position.set(0, -0.28, 26);
    towerGrp.add(lawnPlaza);

    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.4, 6, 13.4)), darkGraniteMat);
    plinth.position.y = 3;
    towerGrp.add(plinth);

    const towerShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, 54, 11.6)), clockStone);
    towerShaft.position.y = 33;
    towerGrp.add(towerShaft);

    const clockStage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.4, 13.8, 12.4)), clockStone);
    clockStage.position.y = 66.8;
    towerGrp.add(clockStage);

    const lowerCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.6, 1.4, 13.6)), goldMat);
    lowerCornice.position.y = 60.0;
    towerGrp.add(lowerCornice);

    const upperCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.8, 1.6, 13.8)), goldMat);
    upperCornice.position.y = 73.8;
    towerGrp.add(upperCornice);

    // 4 Gothic corner pinnacles framing the clock stage
    const pinnacleGeo = trackGeo(new THREE.ConeGeometry(0.95, 7.5, 4));
    [
      [-6.1, -6.1],
      [6.1, -6.1],
      [-6.1, 6.1],
      [6.1, 6.1],
    ].forEach(([px, pz]) => {
      const pin = new THREE.Mesh(pinnacleGeo, goldMat);
      pin.rotation.y = Math.PI / 4;
      pin.position.set(px, 77.6, pz);
      towerGrp.add(pin);
    });

    // Open & Illuminated Exterior Belfry Lantern (Sala dos Sinos visible from all 4 sides, Y = 74.6 .. 82.6m)
    const belfryFloorPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10.6, 0.45, 10.6)),
      darkGraniteMat
    );
    belfryFloorPlate.position.y = 74.75;
    towerGrp.add(belfryFloorPlate);

    const belfryTopPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10.6, 0.72, 10.6)),
      darkGraniteMat
    );
    belfryTopPlate.position.y = 82.35;
    towerGrp.add(belfryTopPlate);

    // 4 Corner Limestone Piers + Low Stone Parapet + Upper Arched Lintel framing open viewing bays
    const belfryCornerGeo = trackGeo(new THREE.BoxGeometry(1.35, 7.6, 1.35));
    [
      [-4.45, -4.45],
      [4.45, -4.45],
      [-4.45, 4.45],
      [4.45, 4.45],
    ].forEach(([bx, bz]) => {
      const pier = new THREE.Mesh(belfryCornerGeo, clockStone);
      pier.position.set(bx, 78.55, bz);
      towerGrp.add(pier);
    });

    const belfrySillGeo = trackGeo(new THREE.BoxGeometry(7.6, 0.92, 0.52));
    const belfryLintelGeo = trackGeo(new THREE.BoxGeometry(7.6, 1.05, 0.56));
    const belfryMullionGeo = trackGeo(new THREE.BoxGeometry(0.28, 5.4, 0.28));
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
      const bay = new THREE.Group();
      bay.rotation.y = rotY;
      const sill = new THREE.Mesh(belfrySillGeo, clockStone);
      sill.position.set(0, 75.38, -4.55);
      bay.add(sill);
      const lintel = new THREE.Mesh(belfryLintelGeo, clockStone);
      lintel.position.set(0, 81.48, -4.55);
      bay.add(lintel);
      // Two slender Gothic tracery mullions far off-center so central bell & hammers stay unobstructed
      [-2.55, 2.55].forEach((mx) => {
        const mullion = new THREE.Mesh(belfryMullionGeo, clockStone);
        mullion.position.set(mx, 78.42, -4.55);
        bay.add(mullion);
      });
      towerGrp.add(bay);
    });

    // Warm Golden Interior Belfry Illumination (visible from outside day & night)
    const exteriorBelfryGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xffd166,
        emissiveIntensity: 1.15,
        roughness: 0.4,
      })
    );
    const belfryCeilingGlow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(8.2, 8.2)),
      exteriorBelfryGlowMat
    );
    belfryCeilingGlow.rotation.x = Math.PI / 2;
    belfryCeilingGlow.position.y = 81.92;
    towerGrp.add(belfryCeilingGlow);

    const belfryWarmLight = new THREE.PointLight(0xffdca0, 26, 36, 1.35);
    belfryWarmLight.position.set(0, 80.7, 0);
    towerGrp.add(belfryWarmLight);
    animRefs.exteriorBelfryGlowMat = exteriorBelfryGlowMat;
    animRefs.exteriorBelfryLight = belfryWarmLight;

    // Iron Bell Suspension Frame + Scaled Animated Great Bell & 4 Quarter Bells + 5 Hammers
    const extBronzeMainMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb07c3c, roughness: 0.34, metalness: 0.82 })
    );
    const extBronzeQuarterMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc28d4b, roughness: 0.32, metalness: 0.82 })
    );
    const extHammerSteelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.82 })
    );
    const extHammerHeadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.85,
      })
    );
    const extGirderMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.75 })
    );

    const extBeamH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.32, 0.32)), extGirderMat);
    extBeamH.position.set(0, 80.25, 0);
    towerGrp.add(extBeamH);
    const extBeamZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.32, 8.2)), extGirderMat);
    extBeamZ.position.set(0, 80.25, 0);
    towerGrp.add(extBeamZ);

    const createExtBellGeo = (rad: number, h: number) => {
      const pts = [
        new THREE.Vector2(0.01, 1.0),
        new THREE.Vector2(0.42, 0.96),
        new THREE.Vector2(0.55, 0.72),
        new THREE.Vector2(0.68, 0.38),
        new THREE.Vector2(0.95, 0.06),
        new THREE.Vector2(1.0, 0.0),
        new THREE.Vector2(0.84, 0.08),
        new THREE.Vector2(0.54, 0.45),
        new THREE.Vector2(0.01, 0.9),
      ].map((p) => new THREE.Vector2(p.x * rad, p.y * h));
      return trackGeo(new THREE.LatheGeometry(pts, 18));
    };

    const extBellSpecs: Array<{
      x: number;
      y: number;
      z: number;
      rad: number;
      h: number;
      hammerYaw: number;
      isMain: boolean;
    }> = [
      { x: -2.25, y: 76.95, z: 2.25, rad: 0.68, h: 1.25, hammerYaw: 0.75, isMain: false }, // Q1
      { x: -2.25, y: 77.05, z: -2.25, rad: 0.74, h: 1.32, hammerYaw: -2.35, isMain: false }, // Q2
      { x: 2.25, y: 77.10, z: -2.25, rad: 0.82, h: 1.44, hammerYaw: 2.35, isMain: false }, // Q3
      { x: 2.25, y: 77.00, z: 2.25, rad: 0.92, h: 1.56, hammerYaw: -0.75, isMain: false }, // Q4
      { x: 0.0, y: 76.35, z: 0.0, rad: 1.52, h: 2.38, hammerYaw: 0.0, isMain: true }, // Big Ben Great Bell
    ];

    const exteriorBelfryRigs: ExteriorBelfryRig[] = [];
    extBellSpecs.forEach((eb) => {
      const unit = new THREE.Group();
      unit.position.set(eb.x, eb.y, eb.z);

      const rodH = Math.max(0.4, 80.25 - (eb.y + eb.h));
      const rod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.11, rodH + 0.3, 8)),
        extGirderMat
      );
      rod.position.y = eb.h + rodH * 0.5;
      unit.add(rod);

      const bellMesh = new THREE.Mesh(
        createExtBellGeo(eb.rad, eb.h),
        eb.isMain ? extBronzeMainMat : extBronzeQuarterMat
      );
      unit.add(bellMesh);

      const hMount = new THREE.Group();
      hMount.rotation.y = eb.hammerYaw;

      const bDist = eb.rad + (eb.isMain ? 0.68 : 0.45);
      const hPivot = new THREE.Group();
      hPivot.position.set(0, -0.15, bDist);

      const armH = eb.isMain ? 0.95 : 0.68;
      const arm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(eb.isMain ? 0.14 : 0.10, armH, eb.isMain ? 0.14 : 0.10)),
        extHammerSteelMat
      );
      arm.position.set(0, armH * 0.5, -0.20);
      arm.rotation.x = 0.4;
      hPivot.add(arm);

      const hHead = new THREE.Mesh(
        trackGeo(
          eb.isMain
            ? new THREE.CylinderGeometry(0.22, 0.26, 0.56, 12)
            : new THREE.CylinderGeometry(0.13, 0.16, 0.36, 10)
        ),
        extHammerHeadMat
      );
      hHead.rotation.x = Math.PI / 2 - 0.15;
      hHead.position.set(0, armH - 0.16, -(bDist - eb.rad) + 0.08);
      hPivot.add(hHead);

      hMount.add(hPivot);
      unit.add(hMount);
      towerGrp.add(unit);

      exteriorBelfryRigs.push({ bellMesh, hammerPivot: hPivot });
    });
    animRefs.exteriorBelfryRigs = exteriorBelfryRigs;

    const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8.9, 22, 4)), bigBenSpireMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 93.2;
    towerGrp.add(spire);

    // Ayrton Light & golden spire finial
    const ayrton = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.1, 10, 10)), ayrtonBeaconMat);
    ayrton.position.y = 100.8;
    towerGrp.add(ayrton);

    const finial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.32, 4.4, 8)), goldMat);
    finial.position.y = 105.6;
    towerGrp.add(finial);

    // Build all 4 Big Ben clock faces (South +Z, North -Z, East +X, West -X)
    const dialGeo = trackGeo(new THREE.CircleGeometry(4.55, 40));
    const bezelGeo = trackGeo(new THREE.TorusGeometry(4.62, 0.25, 10, 40));
    const hourBladeGeo = trackGeo(new THREE.BoxGeometry(0.48, 2.65, 0.11));
    const hourTipGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.78, 4));
    const minBladeGeo = trackGeo(new THREE.BoxGeometry(0.28, 3.95, 0.09));
    const minTipGeo = trackGeo(new THREE.ConeGeometry(0.20, 0.74, 4));
    const centerBossGeo = trackGeo(new THREE.CylinderGeometry(0.35, 0.4, 0.26, 16));

    const faceConfigs: Array<{ x: number; z: number; rotY: number }> = [
      { x: 0, z: 6.28, rotY: 0 }, // South (+Z)
      { x: 0, z: -6.28, rotY: Math.PI }, // North (-Z)
      { x: 6.28, z: 0, rotY: Math.PI / 2 }, // East (+X)
      { x: -6.28, z: 0, rotY: -Math.PI / 2 }, // West (-X)
    ];

    const shieldBaseGeo = trackGeo(new THREE.BoxGeometry(1.35, 1.55, 0.22));
    const shieldCrossVGeo = trackGeo(new THREE.BoxGeometry(0.28, 1.38, 0.26));
    const shieldCrossHGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.28, 0.26));

    faceConfigs.forEach((fc) => {
      const faceGroup = new THREE.Group();
      faceGroup.position.set(fc.x, 66.9, fc.z);
      faceGroup.rotation.y = fc.rotY;

      const facePrussianMat = trackMat(bigBenDialMat.clone());
      const faceBlackMat = trackMat(bigBenDialBlackMat.clone());
      const dialMesh = new THREE.Mesh(dialGeo, facePrussianMat);
      faceGroup.add(dialMesh);

      const bezelMesh = new THREE.Mesh(bezelGeo, goldMat);
      bezelMesh.position.z = 0.05;
      faceGroup.add(bezelMesh);

      // St. George Cross Shield right above each clock dial (restored H2 2020)
      const shieldGrp = new THREE.Group();
      shieldGrp.position.set(0, 5.55, 0.14);
      shieldGrp.add(new THREE.Mesh(shieldBaseGeo, bigBenStGeorgeWhiteMat));
      shieldGrp.add(new THREE.Mesh(shieldCrossVGeo, bigBenStGeorgeRedMat));
      shieldGrp.add(new THREE.Mesh(shieldCrossHGeo, bigBenStGeorgeRedMat));
      faceGroup.add(shieldGrp);

      // Hour hand pivot
      const hourPivot = new THREE.Group();
      hourPivot.position.z = 0.14;
      const hourBlade = new THREE.Mesh(hourBladeGeo, prussianBlueHandMat);
      hourBlade.position.y = 0.94;
      hourPivot.add(hourBlade);
      const hourTip = new THREE.Mesh(hourTipGeo, prussianBlueHandMat);
      hourTip.position.y = 2.58;
      hourPivot.add(hourTip);
      faceGroup.add(hourPivot);

      // Minute hand pivot
      const minutePivot = new THREE.Group();
      minutePivot.position.z = 0.24;
      const minBlade = new THREE.Mesh(minBladeGeo, prussianBlueHandMat);
      minBlade.position.y = 1.52;
      minutePivot.add(minBlade);
      const minTip = new THREE.Mesh(minTipGeo, prussianBlueHandMat);
      minTip.position.y = 3.78;
      minutePivot.add(minTip);
      faceGroup.add(minutePivot);

      // Gold center hub boss
      const boss = new THREE.Mesh(centerBossGeo, goldMat);
      boss.rotation.x = Math.PI / 2;
      boss.position.z = 0.29;
      faceGroup.add(boss);

      towerGrp.add(faceGroup);
      animRefs.bigBenFaces!.push({
        hourPivot,
        minutePivot,
        dialMesh,
        bezelMesh,
        handMeshes: [hourBlade, hourTip, minBlade, minTip],
        prussianDialMat: facePrussianMat,
        blackDialMat: faceBlackMat,
      });
    });

    // =========================================================================
    // 2017–2022 ELIZABETH TOWER 96m RENOVATION SCAFFOLDING & EXTERIOR WORKERS
    // Modular tiers + corner piers + 4 removable front-of-dial square panels
    // =========================================================================
    const scaffoldSteelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.42 })
    );
    const scaffoldPlankMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.85 })
    );
    const scaffoldNetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.46,
        roughness: 0.78,
        side: THREE.DoubleSide,
      })
    );
    const scaffoldDialCoverMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.78,
        roughness: 0.72,
        side: THREE.DoubleSide,
      })
    );

    const scaffoldGroup = new THREE.Group();
    scaffoldGroup.visible = false;
    towerGrp.add(scaffoldGroup);
    animRefs.bigBenScaffoldGroup = scaffoldGroup;
    animRefs.bigBenScaffoldTiers = [];
    animRefs.bigBenClockFaceScaffolds = [];

    const scPoleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 6.2, 6));
    const scLedgerGeo = trackGeo(new THREE.BoxGeometry(13.6, 0.14, 0.14));
    const scDeckGeo = trackGeo(new THREE.BoxGeometry(13.8, 0.16, 1.35));
    const scNetGeo = trackGeo(new THREE.PlaneGeometry(13.2, 5.6));

    // 10 Shaft Tiers covering Y = 0 .. 60m (climbing progressively from 21/08 12:05)
    for (let t = 0; t < 10; t++) {
      const tierGrp = new THREE.Group();
      const yBase = 3 + t * 6.0;
      tierGrp.position.y = yBase;

      [
        [-6.65, -6.65],
        [6.65, -6.65],
        [-6.65, 6.65],
        [6.65, 6.65],
        [0, 6.75],
        [0, -6.75],
        [6.75, 0],
        [-6.75, 0],
      ].forEach(([px, pz]) => {
        const pole = new THREE.Mesh(scPoleGeo, scaffoldSteelMat);
        pole.position.set(px, 0, pz);
        tierGrp.add(pole);
      });

      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
        const side = new THREE.Group();
        side.rotation.y = rotY;
        const deck = new THREE.Mesh(scDeckGeo, scaffoldPlankMat);
        deck.position.set(0, -2.8, 6.55);
        side.add(deck);
        const rail = new THREE.Mesh(scLedgerGeo, scaffoldSteelMat);
        rail.position.set(0, -1.7, 6.85);
        side.add(rail);
        const topRail = new THREE.Mesh(scLedgerGeo, scaffoldSteelMat);
        topRail.position.set(0, 2.7, 6.85);
        side.add(topRail);
        const net = new THREE.Mesh(scNetGeo, scaffoldNetMat);
        net.position.set(0, 0, 6.82);
        side.add(net);
        tierGrp.add(side);
      });

      scaffoldGroup.add(tierGrp);
      animRefs.bigBenScaffoldTiers.push({
        threshold: (t / 10) * 0.62,
        group: tierGrp,
      });
    }

    // Clock-Stage Corner & Frame Scaffolding (Y = 60..74m, stays up during dial exceptions!)
    const cornerScaffGrp = new THREE.Group();
    const cPoleGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 14.5, 6));
    [
      [-6.95, -6.95],
      [6.95, -6.95],
      [-6.95, 6.95],
      [6.95, 6.95],
      [-5.3, 6.95],
      [5.3, 6.95],
      [-5.3, -6.95],
      [5.3, -6.95],
      [6.95, -5.3],
      [6.95, 5.3],
      [-6.95, -5.3],
      [-6.95, 5.3],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(cPoleGeo, scaffoldSteelMat);
      p.position.set(px, 67.0, pz);
      cornerScaffGrp.add(p);
    });
    // Top & bottom walkway planks framing clock stage perimeter
    const cWalkGeo = trackGeo(new THREE.BoxGeometry(14.6, 0.22, 1.3));
    [60.6, 73.6].forEach((wy) => {
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
        const wSide = new THREE.Group();
        wSide.rotation.y = rotY;
        const w = new THREE.Mesh(cWalkGeo, scaffoldPlankMat);
        w.position.set(0, wy, 6.9);
        wSide.add(w);
        cornerScaffGrp.add(wSide);
      });
    });
    scaffoldGroup.add(cornerScaffGrp);
    animRefs.bigBenClockCornerScaffolds = cornerScaffGrp;

    // 4 Independent Front-of-Dial Square+Circle Scaffolding Panels (South, North, East, West)
    // Removed ONLY on exception dates so the clock circle/square remains clearly visible!
    const dialCoverGeo = trackGeo(new THREE.PlaneGeometry(10.0, 10.2));
    const dialBarHGeo = trackGeo(new THREE.BoxGeometry(10.2, 0.14, 0.14));
    const dialBarVGeo = trackGeo(new THREE.BoxGeometry(0.14, 10.4, 0.14));
    faceConfigs.forEach((fc) => {
      const panelGrp = new THREE.Group();
      panelGrp.position.set(fc.x * 1.11, 66.9, fc.z * 1.11);
      panelGrp.rotation.y = fc.rotY;

      const sheet = new THREE.Mesh(dialCoverGeo, scaffoldDialCoverMat);
      panelGrp.add(sheet);

      [-3.5, 0, 3.5].forEach((hy) => {
        const hBar = new THREE.Mesh(dialBarHGeo, scaffoldSteelMat);
        hBar.position.set(0, hy, 0.12);
        panelGrp.add(hBar);
      });
      [-3.5, 0, 3.5].forEach((vx) => {
        const vBar = new THREE.Mesh(dialBarVGeo, scaffoldSteelMat);
        vBar.position.set(vx, 0, 0.12);
        panelGrp.add(vBar);
      });

      scaffoldGroup.add(panelGrp);
      animRefs.bigBenClockFaceScaffolds!.push(panelGrp);
    });

    // Belfry & Tapered Roof Spire + Finial Scaffolding (Y = 74 .. 108.8m = Top Finial 107.8m + 1.0m)
    const belfrySpireScaff = new THREE.Group();
    const bLowerPoleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 8.8, 6));
    [
      [-6.65, -6.65],
      [6.65, -6.65],
      [-6.65, 6.65],
      [6.65, 6.65],
      [-3.3, 6.65],
      [3.3, 6.65],
      [-3.3, -6.65],
      [3.3, -6.65],
      [6.65, -3.3],
      [6.65, 3.3],
      [-6.65, -3.3],
      [-6.65, 3.3],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(bLowerPoleGeo, scaffoldSteelMat);
      p.position.set(px, 78.2, pz);
      belfrySpireScaff.add(p);
    });

    // Tapered raker poles hugging the pyramid spire & finial contour up to Y = 108.8m (+1m above finial)
    const spireTopY = 108.8;
    const spireBaseY = 82.2;
    const spireBaseHw = 6.65;
    const spireTopHw = 1.15;
    const upVec = new THREE.Vector3(0, 1, 0);
    const rakerSpecs: Array<[number, number, number, number]> = [
      [-spireBaseHw, -spireBaseHw, -spireTopHw, -spireTopHw],
      [spireBaseHw, -spireBaseHw, spireTopHw, -spireTopHw],
      [-spireBaseHw, spireBaseHw, -spireTopHw, spireTopHw],
      [spireBaseHw, spireBaseHw, spireTopHw, spireTopHw],
      [0, -spireBaseHw, 0, -spireTopHw],
      [0, spireBaseHw, 0, spireTopHw],
      [-spireBaseHw, 0, -spireTopHw, 0],
      [spireBaseHw, 0, spireTopHw, 0],
    ];
    rakerSpecs.forEach(([x0, z0, x1, z1]) => {
      const p0 = new THREE.Vector3(x0, spireBaseY, z0);
      const p1 = new THREE.Vector3(x1, spireTopY, z1);
      const dir = p1.clone().sub(p0);
      const len = dir.length();
      const rakerGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.11, len, 6));
      const rakerMesh = new THREE.Mesh(rakerGeo, scaffoldSteelMat);
      rakerMesh.position.copy(p0).addScaledVector(dir, 0.5);
      rakerMesh.quaternion.setFromUnitVectors(upVec, dir.normalize());
      belfrySpireScaff.add(rakerMesh);
    });

    // Horizontal perimeter plank/ledger rings from belfry up to top cap (+1m above finial)
    [76.0, 82.2, 87.5, 92.8, 98.1, 103.4, 108.65].forEach((ry) => {
      const t = Math.max(0, Math.min(1, (ry - spireBaseY) / (spireTopY - spireBaseY)));
      const hw = spireBaseHw + (spireTopHw - spireBaseHw) * t;
      const span = hw * 2 + 0.35;
      const beamGeo = trackGeo(new THREE.BoxGeometry(span, 0.20, 0.65));
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
        const bSide = new THREE.Group();
        bSide.rotation.y = rotY;
        const bm = new THREE.Mesh(beamGeo, scaffoldPlankMat);
        bm.position.set(0, ry, hw);
        bSide.add(bm);
        belfrySpireScaff.add(bSide);
      });
    });

    // Tapered protective net shroud following pyramid shape all the way to Y = 108.8m (107.8m + 1m)
    const spireWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.62, 9.40, spireTopY - spireBaseY, 4, 1, true)),
      scaffoldNetMat
    );
    spireWrap.rotation.y = Math.PI / 4;
    spireWrap.position.y = (spireBaseY + spireTopY) * 0.5;
    belfrySpireScaff.add(spireWrap);

    // Top +1m safety cap grid frame above the golden finial
    const topCapSheet = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(spireTopHw * 2 + 0.2, spireTopHw * 2 + 0.2)),
      scaffoldNetMat
    );
    topCapSheet.rotation.x = -Math.PI / 2;
    topCapSheet.position.y = spireTopY;
    belfrySpireScaff.add(topCapSheet);

    scaffoldGroup.add(belfrySpireScaff);
    animRefs.bigBenBelfrySpireScaffold = belfrySpireScaff;

    // Exterior Renovation Workers ("Funcionários" in Hi-Vis Vests & Hardhats on Scaffolding)
    const workerVestMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }));
    const workerPantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.75 }));
    const workerHelmetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.35 }));
    const workerSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.72 }));
    const extWorkersGrp = new THREE.Group();
    extWorkersGrp.visible = false;
    towerGrp.add(extWorkersGrp);
    animRefs.bigBenExtWorkersGroup = extWorkersGrp;
    animRefs.bigBenExtWorkerRigs = [];

    const workerSpecs: Array<{ x: number; y: number; z: number; yaw: number; minP: number; dialIdx?: number }> = [
      { x: 0, y: 12.4, z: 6.7, yaw: Math.PI, minP: 0.14 },
      { x: 6.7, y: 24.4, z: 1.8, yaw: -Math.PI / 2, minP: 0.28 },
      { x: -1.8, y: 36.4, z: -6.7, yaw: 0, minP: 0.42 },
      { x: -6.7, y: 48.4, z: -1.5, yaw: Math.PI / 2, minP: 0.54 },
      { x: 2.2, y: 60.8, z: 7.0, yaw: Math.PI, minP: 0.62, dialIdx: 0 },
      { x: -2.0, y: 60.8, z: -7.0, yaw: 0, minP: 0.62, dialIdx: 1 },
      { x: 7.0, y: 60.8, z: 1.6, yaw: -Math.PI / 2, minP: 0.62, dialIdx: 2 },
      { x: -7.0, y: 60.8, z: -1.8, yaw: Math.PI / 2, minP: 0.62, dialIdx: 3 },
      { x: 0.8, y: 73.8, z: 6.9, yaw: Math.PI, minP: 0.72 },
      { x: 6.1, y: 76.2, z: 0.5, yaw: -Math.PI / 2, minP: 0.80 },
      { x: -5.4, y: 83.0, z: 1.1, yaw: Math.PI / 2, minP: 0.86 },
      { x: 0.4, y: 89.7, z: 4.5, yaw: Math.PI, minP: 0.92 },
    ];
    const wLegsGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.75, 0.24));
    const wTorsoGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.68, 0.28));
    const wHeadGeo = trackGeo(new THREE.SphereGeometry(0.18, 10, 10));
    const wHelmetGeo = trackGeo(new THREE.SphereGeometry(0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
    workerSpecs.forEach((ws, idx) => {
      const wg = new THREE.Group();
      wg.position.set(ws.x, ws.y, ws.z);
      wg.rotation.y = ws.yaw;
      const legs = new THREE.Mesh(wLegsGeo, workerPantsMat);
      legs.position.y = 0.375;
      wg.add(legs);
      const torso = new THREE.Mesh(wTorsoGeo, workerVestMat);
      torso.position.y = 1.08;
      wg.add(torso);
      const head = new THREE.Mesh(wHeadGeo, workerSkinMat);
      head.position.y = 1.58;
      wg.add(head);
      const helmet = new THREE.Mesh(wHelmetGeo, workerHelmetMat);
      helmet.position.y = 1.63;
      wg.add(helmet);
      extWorkersGrp.add(wg);
      animRefs.bigBenExtWorkerRigs!.push({
        group: wg,
        baseY: ws.y,
        phase: idx * 1.17,
        minProgress: ws.minP,
        dialIdx: ws.dialIdx,
      });
    });

    // Lower Ground Upward Floodlights ("Luzes de Baixo") on ALL 4 sides:
    // - South (+Z) & East (+X): always illuminated when solarAltitudeDeg <= -4.5° & !lightsOff
    // - North (-Z) & West (-X): illuminated when solarAltitudeDeg <= -4.5° & !lightsOff, EXCEPT OFF during 31/12 12:00 .. 01/01 12:00
    // - Transition maintenance (-5m..-1s): ALL 4 sides + dials + belfry 100% OFF, turning ON at exact changeover
    const floodTex = trackTex(createBigBenUplightTexture());
    animRefs.bigBenFloodLightsSE = [];
    animRefs.bigBenFloodLightsNW = [];
    animRefs.bigBenFaceFloodRigs = [undefined, undefined, undefined, undefined];

    const projHousingGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.55, 0.72));
    const projLensGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12));
    const washPlaneGeo = trackGeo(new THREE.PlaneGeometry(11.4, 54.0));
    const beamConeGeo = trackGeo(new THREE.ConeGeometry(4.4, 50.0, 14, 1, true));

    const allFloodSides: Array<{
      faceIdx: 0 | 1 | 2 | 3;
      group: 'SE' | 'NW';
      spotPos: [number, number, number];
      targetPos: [number, number, number];
      projCoords: Array<[number, number, number]>;
      projRotY: number;
      washPos: [number, number, number];
      washRotY: number;
      beamPos: [number, number, number];
      beamRotZ: number;
      beamRotX: number;
    }> = [
      {
        faceIdx: 0, // South (+Z)
        group: 'SE',
        spotPos: [0, 2.2, 16.5],
        targetPos: [0, 44, 5.5],
        projCoords: [
          [-3.6, 0.36, 8.2],
          [0, 0.36, 8.2],
          [3.6, 0.36, 8.2],
        ],
        projRotY: 0,
        washPos: [0, 33.0, 5.84],
        washRotY: 0,
        beamPos: [0, 29.0, 7.2],
        beamRotZ: 0,
        beamRotX: 0.06,
      },
      {
        faceIdx: 2, // East (+X)
        group: 'SE',
        spotPos: [16.5, 2.2, 0],
        targetPos: [5.5, 44, 0],
        projCoords: [
          [8.2, 0.36, -3.6],
          [8.2, 0.36, 0],
          [8.2, 0.36, 3.6],
        ],
        projRotY: Math.PI / 2,
        washPos: [5.84, 33.0, 0],
        washRotY: Math.PI / 2,
        beamPos: [7.2, 29.0, 0],
        beamRotZ: -0.06,
        beamRotX: 0,
      },
      {
        faceIdx: 1, // North (-Z)
        group: 'NW',
        spotPos: [0, 2.2, -16.5],
        targetPos: [0, 44, -5.5],
        projCoords: [
          [-3.6, 0.36, -8.2],
          [0, 0.36, -8.2],
          [3.6, 0.36, -8.2],
        ],
        projRotY: Math.PI,
        washPos: [0, 33.0, -5.84],
        washRotY: Math.PI,
        beamPos: [0, 29.0, -7.2],
        beamRotZ: 0,
        beamRotX: -0.06,
      },
      {
        faceIdx: 3, // West (-X)
        group: 'NW',
        spotPos: [-16.5, 2.2, 0],
        targetPos: [-5.5, 44, 0],
        projCoords: [
          [-8.2, 0.36, -3.6],
          [-8.2, 0.36, 0],
          [-8.2, 0.36, 3.6],
        ],
        projRotY: -Math.PI / 2,
        washPos: [-5.84, 33.0, 0],
        washRotY: -Math.PI / 2,
        beamPos: [-7.2, 29.0, 0],
        beamRotZ: 0.06,
        beamRotX: 0,
      },
    ];

    allFloodSides.forEach((cfg) => {
      const isSE = cfg.group === 'SE';
      const lensMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffe4a3,
          emissive: 0xffc857,
          emissiveIntensity: 0,
          roughness: 0.25,
        })
      );
      const washMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: floodTex,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const beamMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffd584,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );

      const spot = new THREE.SpotLight(0xffcf7a, 0, 125, Math.PI / 4.6, 0.72, 1.0);
      spot.position.set(cfg.spotPos[0], cfg.spotPos[1], cfg.spotPos[2]);
      spot.target.position.set(cfg.targetPos[0], cfg.targetPos[1], cfg.targetPos[2]);
      towerGrp.add(spot);
      towerGrp.add(spot.target);
      (isSE ? animRefs.bigBenFloodLightsSE! : animRefs.bigBenFloodLightsNW!).push(spot);

      cfg.projCoords.forEach(([px, py, pz]) => {
        const housingGrp = new THREE.Group();
        housingGrp.position.set(px, py, pz);
        housingGrp.rotation.y = cfg.projRotY;

        const body = new THREE.Mesh(projHousingGeo, darkGraniteMat);
        body.rotation.x = 0.48;
        housingGrp.add(body);

        const lens = new THREE.Mesh(projLensGeo, lensMat);
        lens.rotation.x = 0.48;
        lens.position.set(0, 0.24, -0.18);
        housingGrp.add(lens);
        towerGrp.add(housingGrp);
      });

      const washMesh = new THREE.Mesh(washPlaneGeo, washMat);
      washMesh.position.set(cfg.washPos[0], cfg.washPos[1], cfg.washPos[2]);
      washMesh.rotation.y = cfg.washRotY;
      washMesh.visible = false;
      towerGrp.add(washMesh);

      const beamMesh = new THREE.Mesh(beamConeGeo, beamMat);
      beamMesh.position.set(cfg.beamPos[0], cfg.beamPos[1], cfg.beamPos[2]);
      beamMesh.rotation.set(cfg.beamRotX, 0, cfg.beamRotZ);
      beamMesh.visible = false;
      towerGrp.add(beamMesh);

      animRefs.bigBenFaceFloodRigs![cfg.faceIdx] = {
        spotLight: spot,
        lensMat,
        washMat,
        beamMat,
        overlays: [washMesh, beamMesh],
      };
    });

    // Broadcast Camera mounted at the East/NE parapet facing NE toward London Eye (Big Ben sits 150m SW)
    const roofCamRig = new THREE.Group();
    roofCamRig.position.set(5.95, 75.05, -5.95);
    const tripodPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 0.95, 8)), darkGraniteMat);
    tripodPole.position.y = -0.35;
    roofCamRig.add(tripodPole);
    const camHeadGroup = new THREE.Group();
    const camHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.34, 0.68)), darkGraniteMat);
    camHeadGroup.add(camHousing);
    const camLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.48, 12)), whiteStoneMat);
    camLens.rotation.x = Math.PI / 2;
    camLens.position.set(0, 0, 0.52);
    camHeadGroup.add(camLens);
    const camTallyMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xef4444, toneMapped: false })
    );
    const camTally = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), camTallyMat);
    camTally.position.set(0, 0.22, 0.2);
    camHeadGroup.add(camTally);
    roofCamRig.add(camHeadGroup);
    const roofCamAnchor = new THREE.Object3D();
    roofCamAnchor.position.set(0, 0.08, 0);
    roofCamRig.add(roofCamAnchor);
    towerGrp.add(roofCamRig);

    animRefs.bigBenRoofCamRig = roofCamRig;
    animRefs.bigBenRoofCamAnchor = roofCamAnchor;
    animRefs.bigBenWorldCenter = new THREE.Vector3(lm.x, baseGroundY, lm.z);

    // 4 Exterior Real Broadcast Cameras (15m from each clock face for "Telão Dos 4 Relógios")
    // Order matches 2x2 quad layout: 0=Top-Left (Norte), 1=Top-Right (Sul), 2=Bottom-Left (Leste/Ponte), 3=Bottom-Right (Oeste/Rua)
    const quadCamGroup = new THREE.Group();
    const qCamConfigs: Array<{
      x: number;
      y: number;
      z: number;
      tx: number;
      ty: number;
      tz: number;
      poleHeight: number;
      fov: number;
    }> = [
      // 0: Top-Left — North face (-Z): marine/Thames rig 15m North aimed at North dial center
      { x: 0, y: 32.0, z: -21.28, tx: 0, ty: 66.9, tz: -6.28, poleHeight: 2.8, fov: 22.5 },
      // 1: Top-Right — South face (+Z): adjacent building rig 15m South aimed dead-level at South dial center
      { x: 0, y: 66.9, z: 21.28, tx: 0, ty: 66.9, tz: 6.28, poleHeight: 2.8, fov: 52.0 },
      // 2: Bottom-Left — East face (+X): Westminster Bridge edge rig 15m East aimed at East dial center
      { x: 21.28, y: 28.0, z: 15.0, tx: 6.28, ty: 66.9, tz: 0, poleHeight: 3.2, fov: 21.0 },
      // 3: Bottom-Right — West face (-X): street-center rig between East-West sidewalks 15m West
      { x: -21.28, y: 32.0, z: 0, tx: -6.28, ty: 66.9, tz: 0, poleHeight: 2.8, fov: 22.5 },
    ];
    const qPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 1.0, 6));
    const qBodyGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.28, 0.62));
    const qLensGeo = trackGeo(new THREE.CylinderGeometry(0.10, 0.13, 0.42, 10));
    const qLedGeo = trackGeo(new THREE.SphereGeometry(0.055, 6, 6));
    animRefs.bigBenQuadCamAnchors = [];
    qCamConfigs.forEach((qc) => {
      const mount = new THREE.Group();
      mount.position.set(qc.x, qc.y, qc.z);
      const pole = new THREE.Mesh(qPoleGeo, darkGraniteMat);
      pole.scale.y = qc.poleHeight;
      pole.position.y = -qc.poleHeight * 0.5;
      mount.add(pole);

      const head = new THREE.Group();
      const body = new THREE.Mesh(qBodyGeo, darkGraniteMat);
      head.add(body);
      const lens = new THREE.Mesh(qLensGeo, whiteStoneMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.z = 0.46;
      head.add(lens);
      const tally = new THREE.Mesh(qLedGeo, camTallyMat);
      tally.position.set(0, 0.20, 0.15);
      head.add(tally);
      head.lookAt(qc.tx - qc.x, qc.ty - qc.y, qc.tz - qc.z);
      mount.add(head);

      const camAnchor = new THREE.Object3D();
      camAnchor.position.set(0, 0, 0);
      mount.add(camAnchor);

      const targetAnchor = new THREE.Object3D();
      targetAnchor.position.set(qc.tx, qc.ty, qc.tz);
      towerGrp.add(targetAnchor);

      animRefs.bigBenQuadCamAnchors!.push({
        camAnchor,
        targetAnchor,
        fov: qc.fov,
      });

      quadCamGroup.add(mount);
    });
    towerGrp.add(quadCamGroup);
    animRefs.bigBenQuadCamGroup = quadCamGroup;

    grp.add(towerGrp);
  } else if (lm.kind === 'london_eye') {
    const podMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0x38bdf8, emissiveIntensity: 0.72 })
    );
    const rimShowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x2563eb,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      })
    );
    const spokeShowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.2,
        roughness: 0.4,
      })
    );
    animRefs.landmarkBeaconMats.push(podMat);
    animRefs.londonEyePodShowMat = podMat;
    animRefs.londonEyeRimShowMat = rimShowMat;
    animRefs.londonEyeSpokeShowMat = spokeShowMat;

    // Twin cantilevered A-frame legs on rear (-Z local = East bank when yawRad = -PI/2), supporting hub facing West (+Z local = -X world)
    const upAx = new THREE.Vector3(0, 1, 0);
    [
      [-11.5, -14.0],
      [11.5, -14.0],
    ].forEach(([lx, lz]) => {
      const foot = new THREE.Vector3(lx, 0, lz);
      const hub = new THREE.Vector3(0, 68, 0);
      const dir = hub.clone().sub(foot);
      const legLen = dir.length();
      const legMesh = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.45, 2.25, legLen, 8)),
        whiteStoneMat
      );
      legMesh.position.copy(foot).addScaledVector(dir, 0.5);
      legMesh.quaternion.setFromUnitVectors(upAx, dir.normalize());
      grp.add(legMesh);
    });
    const hubSpindle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.9, 1.9, 10.5, 12)),
      whiteStoneMat
    );
    hubSpindle.rotation.x = Math.PI / 2;
    hubSpindle.position.set(0, 68, -1.5);
    grp.add(hubSpindle);

    const hubAnchor = new THREE.Object3D();
    hubAnchor.position.set(0, 68, 0);
    grp.add(hubAnchor);
    animRefs.londonEyeHubAnchor = hubAnchor;

    const wheelGrp = new THREE.Group();
    wheelGrp.position.set(0, 68, 0);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(52, 1.7, 10, 48)), rimShowMat);
    wheelGrp.add(rim);

    // Hub LED Crown
    const hubRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.5, 0.85, 8, 24)), rimShowMat);
    wheelGrp.add(hubRing);

    // Pyrotechnic mortar pods mounted along London Eye rim (visible during show prep 31/12 12:00 .. 01/01 12:00)
    const podsGrp = new THREE.Group();
    podsGrp.visible = false;
    const mortarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 }));
    const mortarGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 2.2, 8));

    const rimPodAnchors: Array<{ anchor: THREE.Object3D; dirLocal: THREE.Vector3 }> = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const spoke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 104, 5)), spokeShowMat);
      spoke.rotation.z = a;
      wheelGrp.add(spoke);
      const px = Math.cos(a) * 52;
      const py = Math.sin(a) * 52;
      const pod = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.5, 10, 10)), podMat);
      pod.position.set(px, py, 0);
      wheelGrp.add(pod);

      // Outward mortar pod on rim for Mines
      const mPod = new THREE.Mesh(mortarGeo, mortarMat);
      mPod.position.set(Math.cos(a) * 53.9, Math.sin(a) * 53.9, 0);
      mPod.rotation.z = a - Math.PI / 2;
      podsGrp.add(mPod);

      const podAnchor = new THREE.Object3D();
      podAnchor.position.set(Math.cos(a) * 54.6, Math.sin(a) * 54.6, 0);
      wheelGrp.add(podAnchor);
      rimPodAnchors.push({
        anchor: podAnchor,
        dirLocal: new THREE.Vector3(Math.cos(a), Math.sin(a), 0.14).normalize(),
      });
    }
    wheelGrp.add(podsGrp);

    // Riverfront Thames pyrotechnic pontoons/barges in front of London Eye
    const bargeAnchors: THREE.Object3D[] = [];
    const bargeGeo = trackGeo(new THREE.BoxGeometry(10.5, 1.4, 5.0));
    [
      [-34, 1.0, 22],
      [-11, 1.0, 24],
      [11, 1.0, 24],
      [34, 1.0, 22],
    ].forEach(([bx, by, bz]) => {
      const barge = new THREE.Mesh(bargeGeo, mortarMat);
      barge.position.set(bx, by, bz);
      grp.add(barge);
      const rackMesh = new THREE.Mesh(mortarGeo, mortarMat);
      rackMesh.position.set(bx, by + 1.2, bz);
      grp.add(rackMesh);
      const bAnchor = new THREE.Object3D();
      bAnchor.position.set(bx, by + 2.1, bz);
      grp.add(bAnchor);
      bargeAnchors.push(bAnchor);
    });

    grp.add(wheelGrp);
    animRefs.londonEyeWheel = wheelGrp;
    animRefs.londonEyePodsGroup = podsGrp;
    animRefs.londonEyeRimPodAnchors = rimPodAnchors;
    animRefs.londonEyeBargePodAnchors = bargeAnchors;
  } else if (lm.kind === 'palace_of_westminster') {
    const gothicStone = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1b382, roughness: 0.82 }));
    const slateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.3 }));
    const mainHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 26, 130)), gothicStone);
    mainHall.position.y = 13;
    grp.add(mainHall);
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 4, 128)), slateMat);
    roof.position.y = 28;
    grp.add(roof);
    const victoriaTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 98, 18)), gothicStone);
    victoriaTower.position.set(0, 49, 64);
    grp.add(victoriaTower);
    const victoriaSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(11, 20, 4)), goldMat);
    victoriaSpire.rotation.y = Math.PI / 4;
    victoriaSpire.position.set(0, 108, 64);
    grp.add(victoriaSpire);
  } else if (lm.kind === 'westminster_bridge') {
    // Em Londres ('london_50km'), a Ponte de Westminster em tamanho real (252 m x 26 m, 7 arcos)
    // é construída integrada às margens reais do Rio Tâmisa via buildLondonThamesAndWestminsterBridge.
    return;
  } else if (lm.kind === 'tower_bridge') {
    const towerStone = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbb799, roughness: 0.75 }));
    const bridgeBlue = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.4 }));
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(220, 3.4, 16)), darkGraniteMat);
    deck.position.y = 9;
    grp.add(deck);
    [-46, 46].forEach((tx) => {
      const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 62, 14)), towerStone);
      tower.position.set(tx, 31, 0);
      grp.add(tower);
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(9.5, 16, 4)), bridgeBlue);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(tx, 70, 0);
      grp.add(roof);
    });
    const skyWalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(92, 4, 9)), bridgeBlue);
    skyWalk.position.y = 44;
    grp.add(skyWalk);
  } else if (lm.kind === 'the_shard') {
    const shardGlass = trackMat(new THREE.MeshStandardMaterial({ color: 0xbae6fd, metalness: 0.85, roughness: 0.14 }));
    const shard = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(28, 306, 4)), shardGlass);
    shard.rotation.y = Math.PI / 4;
    shard.position.y = 153;
    grp.add(shard);
  } else if (lm.kind === 'st_pauls') {
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 28, 92)), whiteStoneMat);
    base.position.y = 14;
    grp.add(base);
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(18, 19, 26, 20)), whiteStoneMat);
    drum.position.y = 40;
    grp.add(drum);
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(18.5, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2)), graniteMat);
    dome.position.y = 53;
    grp.add(dome);
  } else if (lm.kind === 'tokyo_tower') {
    const redMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.4, roughness: 0.4 }));
    const ttBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10, 24, 72, 4)), redMat);
    ttBase.rotation.y = Math.PI / 4;
    ttBase.position.set(0, 36, 0);
    grp.add(ttBase);
    const ttTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2, 10, 74, 4)), whiteStoneMat);
    ttTop.rotation.y = Math.PI / 4;
    ttTop.position.set(0, 108, 0);
    grp.add(ttTop);
  } else if (lm.kind === 'colosseum') {
    const travertine = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6c3a5, roughness: 0.88, side: THREE.DoubleSide }));
    const outer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(58, 58, 32, 24, 1, true)), travertine);
    outer.scale.set(1.25, 1, 0.92);
    outer.position.y = 16;
    grp.add(outer);
    const inner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(42, 42, 22, 20, 1, true)), darkGraniteMat);
    inner.scale.set(1.25, 1, 0.92);
    inner.position.y = 11;
    grp.add(inner);
  } else if (lm.kind === 'sydney_opera') {
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(110, 6, 72)), graniteMat);
    base.position.y = 3;
    grp.add(base);
    [
      [-26, 26, -12, 0.25],
      [-2, 34, -8, 0.18],
      [22, 28, -4, 0.15],
      [-14, 22, 18, -0.2],
      [14, 26, 18, -0.18],
    ].forEach(([sx, sh, sz, tilt]) => {
      const shell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(16, sh, 10)), whiteStoneMat);
      shell.scale.set(0.85, 1, 1.35);
      shell.rotation.x = tilt;
      shell.position.set(sx, 6 + sh * 0.42, sz);
      grp.add(shell);
    });
  } else if (lm.kind === 'mount_fuji_tokyo') {
    // Red-and-white Tokyo Tower (Mount Fuji cone is sculpted into the real DEM terrain mesh)
    const redMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.4, roughness: 0.4 }));
    const ttBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10, 24, 72, 4)), redMat);
    ttBase.rotation.y = Math.PI / 4;
    ttBase.position.set(220, 36, 40);
    grp.add(ttBase);
    const ttTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2, 10, 74, 4)), whiteStoneMat);
    ttTop.rotation.y = Math.PI / 4;
    ttTop.position.set(220, 108, 40);
    grp.add(ttTop);
  }

  cityGroup.add(grp);
}

function buildDynamicOsmGeoPoints(
  cityGroup: THREE.Group,
  data: RealCityData,
  profile: RealCityGeographyProfile,
  sampler: IntegratedTerrainHeightSampler,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  if (!data.geoPoints || data.geoPoints.length === 0) return;
  const peakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57606f, roughness: 0.92 }));
  const forestHillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26532b, roughness: 0.9 }));
  const towerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.35 }));

  let placed = 0;
  for (const gp of data.geoPoints) {
    if (placed >= 10) break;
    const dist = Math.hypot(gp.x, gp.z);
    if (dist < 180) continue; // Never drop large geo landforms on top of downtown spawn streets

    const groundY = Math.max(-0.2, sampler.sampleSceneY(gp.x, gp.z));
    if (gp.kind === 'peak' || gp.kind === 'cliff') {
      const h = Math.max(38, Math.min(165, (gp.elevationM ?? 90) * 0.35));
      const rad = Math.max(45, h * 0.85);
      const mesh = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(rad, h, 10)),
        profile.isCoastal ? forestHillMat : peakMat
      );
      mesh.position.set(gp.x, groundY + h * 0.4, gp.z);
      cityGroup.add(mesh);
      placed++;
    } else if (gp.kind === 'tower' || gp.kind === 'monument') {
      const h = gp.kind === 'tower' ? 42 : 22;
      const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 3.4, h, 8)), towerMat);
      mesh.position.set(gp.x, groundY + h * 0.5, gp.z);
      cityGroup.add(mesh);
      placed++;
    }
  }
}

function buildDroneActor(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { group: THREE.Group; rotors: THREE.Mesh[] } {
  const group = new THREE.Group();
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.25 })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.4, roughness: 0.3 })
  );
  const rotorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.2, roughness: 0.4, transparent: true, opacity: 0.85 })
  );
  const ledFrontMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.6 })
  );
  const ledRearMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6 })
  );

  const hub = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.16, 0.72)), bodyMat);
  hub.castShadow = true;
  group.add(hub);

  const topShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.1, 0.54)), accentMat);
  topShell.position.y = 0.11;
  group.add(topShell);

  const gimbal = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 12)), bodyMat);
  gimbal.position.set(0, -0.11, -0.22);
  group.add(gimbal);

  const armOffsets: Array<[number, number, number, boolean]> = [
    [-0.48, 0.03, -0.48, true],
    [0.48, 0.03, -0.48, true],
    [-0.48, 0.03, 0.48, false],
    [0.48, 0.03, 0.48, false],
  ];

  const rotors: THREE.Mesh[] = [];
  armOffsets.forEach(([ax, ay, az, isFront]) => {
    const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8)), bodyMat);
    arm.position.set(ax * 0.5, ay, az * 0.5);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = Math.atan2(az, ax);
    group.add(arm);

    const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.11, 10)), bodyMat);
    motor.position.set(ax, ay + 0.04, az);
    group.add(motor);

    const guard = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.018, 6, 18)), accentMat);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(ax, ay + 0.08, az);
    group.add(guard);

    const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.014, 0.055)), rotorMat);
    blade.position.set(ax, ay + 0.11, az);
    group.add(blade);
    rotors.push(blade);

    const led = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.042, 8, 8)),
      isFront ? ledFrontMat : ledRearMat
    );
    led.position.set(ax, ay - 0.04, az);
    group.add(led);
  });

  return { group, rotors };
}

function buildPlaneActor(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { group: THREE.Group; propeller: THREE.Group } {
  const group = new THREE.Group();

  const fuseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.35, roughness: 0.25 })
  );
  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.3, roughness: 0.3 })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.85, roughness: 0.12 })
  );
  const darkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.45 })
  );
  const navGreen = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5 })
  );
  const navRed = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 })
  );

  // Fuselage pointing forward along -Z
  const fuselage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.22, 3.6, 14)), fuseMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.castShadow = true;
  group.add(fuselage);

  const noseCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.38, 0.85, 14)), stripeMat);
  noseCone.rotation.x = -Math.PI / 2;
  noseCone.position.z = -2.2;
  group.add(noseCone);

  const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.36, 1.15)), glassMat);
  canopy.position.set(0, 0.34, -0.45);
  group.add(canopy);

  // Swept Main Wings
  const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.08, 0.88)), fuseMat);
  wing.position.set(0, 0.12, -0.35);
  wing.castShadow = true;
  group.add(wing);

  const stripeWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.09, 0.18)), stripeMat);
  stripeWing.position.set(0, 0.12, -0.52);
  group.add(stripeWing);

  // Wingtip Navigation Lights (Port/Left Red, Starboard/Right Green)
  const leftTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), navRed);
  leftTip.position.set(-2.32, 0.14, -0.35);
  group.add(leftTip);

  const rightTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), navGreen);
  rightTip.position.set(2.32, 0.14, -0.35);
  group.add(rightTip);

  // Tail Stabilizer + Vertical Fin
  const tailHoriz = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.06, 0.48)), stripeMat);
  tailHoriz.position.set(0, 0.1, 1.55);
  group.add(tailHoriz);

  const tailFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.72, 0.56)), stripeMat);
  tailFin.position.set(0, 0.42, 1.55);
  group.add(tailFin);

  // Tricycle landing skids
  const skidL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 6)), darkMat);
  skidL.position.set(-0.5, -0.45, -0.3);
  group.add(skidL);
  const skidR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 6)), darkMat);
  skidR.position.set(0.5, -0.45, -0.3);
  group.add(skidR);

  // Front Propeller Assembly
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0, -2.65);
  const propBlade1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.1, 0.03)), darkMat);
  const propBlade2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.35, 0.03)), darkMat);
  propGroup.add(propBlade1, propBlade2);
  group.add(propGroup);

  return { group, propeller: propGroup };
}

function buildCarActor(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const group = new THREE.Group();

  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.22 })
  );
  const cabinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.15 })
  );
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 })
  );
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.25 })
  );
  const headMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3c4,
      emissiveIntensity: 0.2,
    })
  );
  const brakeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xef4444,
      emissiveIntensity: 0.4,
    })
  );

  // Car oriented forward along -Z
  const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.56, 3.8)), bodyMat);
  chassis.position.y = 0.52;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.48, 1.9)), cabinMat);
  cabin.position.set(0, 0.98, 0.15);
  cabin.castShadow = true;
  group.add(cabin);

  // Headlights (front = -Z)
  [-0.58, 0.58].forEach((hx) => {
    const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.08)), headMat);
    hl.position.set(hx, 0.54, -1.91);
    group.add(hl);
  });

  // Tail / brake lights (rear = +Z)
  [-0.58, 0.58].forEach((tx) => {
    const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.14, 0.08)), brakeMat);
    tl.position.set(tx, 0.56, 1.91);
    group.add(tl);
  });

  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.25, 10));
  rimGeo.rotateZ(Math.PI / 2);

  const wheelMeshes: THREE.Mesh[] = [];
  const createWheelAt = (wx: number, wz: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.32, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    tire.castShadow = true;
    pivot.add(tire);
    group.add(pivot);
    wheelMeshes.push(tire);
    return pivot;
  };

  const frontLeftPivot = createWheelAt(-0.88, -1.18);
  const frontRightPivot = createWheelAt(0.88, -1.18);
  createWheelAt(-0.88, 1.18);
  createWheelAt(0.88, 1.18);

  return {
    group,
    wheelMeshes,
    frontLeftPivot,
    frontRightPivot,
    headlightMats: [headMat],
    brakeMat,
  };
}

export function buildRealCityScene(
  rawInputData: RealCityData,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  options?: BuildRealCitySceneOptions
): RealCitySceneHandle {
  const cityGroup = new THREE.Group();
  cityGroup.name = 'realCityGroup';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texturesToDispose.push(t);
    return t;
  };

  const geographyProfile = resolveRealCityGeographyProfile(
    rawInputData.latitude,
    rawInputData.longitude,
    rawInputData.cityName,
    rawInputData.country,
    rawInputData
  );

  // Para Londres e Litoral de Santos, prepara o traçado urbano da orla e evita colisões com água/parques.
  const data = prepareSantosCoastData(
    prepareLondonWaterfrontData(rawInputData, geographyProfile),
    geographyProfile
  );

  // 1. Base Urban Ground Plane (4,000m x 4,000m foundation) + Real Elevation Relief & Ocean/Beaches
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x28303b,
      roughness: 0.92,
      metalness: 0.05,
    })
  );
  const groundMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4000, 4000)), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -0.07;
  groundMesh.receiveShadow = !isSoftwareGl;
  cityGroup.add(groundMesh);

  const { animRefs: landmarkAnimRefs, sampler, terrainGeo } = buildGeographicReliefAndOcean(
    cityGroup,
    data,
    geographyProfile,
    maxAnisotropy,
    isSoftwareGl,
    trackGeo,
    trackMat,
    trackTex
  );

  const londonWaterfront: LondonWaterfrontController | null =
    geographyProfile.profileId === 'london_50km'
      ? buildLondonThamesAndWestminsterBridge(
          cityGroup,
          geographyProfile,
          isSoftwareGl,
          trackGeo,
          trackMat
        )
      : null;

  const santosWaterfront: SantosCoastWaterfrontController | null =
    geographyProfile.profileId === 'santos_litoral_50km'
      ? buildSantosCoastWaterfront(
          cityGroup,
          data,
          geographyProfile,
          maxAnisotropy,
          isSoftwareGl,
          trackGeo,
          trackMat,
          trackTex
        )
      : null;

  // Extended 50 km outer relief horizon mesh so planes/cars exploring up to 48 km have real elevation ground
  const outerGeo = trackGeo(new THREE.PlaneGeometry(96000, 96000, isSoftwareGl ? 36 : 56, isSoftwareGl ? 36 : 56));
  outerGeo.rotateX(-Math.PI / 2);
  const oPos = outerGeo.attributes.position as THREE.BufferAttribute;
  const oColors = new Float32Array(oPos.count * 3);
  const oCol = new THREE.Color();
  for (let i = 0; i < oPos.count; i++) {
    const ox = oPos.getX(i);
    const oz = oPos.getZ(i);
    const insideCore = Math.abs(ox) < 1680 && Math.abs(oz) < 1680;
    const oy = sampler.sampleSceneY(ox, oz) - (insideCore ? 0.35 : 0.04);
    oPos.setY(i, oy);
    const absEl = sampler.sampleElevationAslM(ox, oz);
    if (absEl >= geographyProfile.snowLineElevationM) {
      oCol.setHex(0xe2e8f0);
    } else if (oy > 60) {
      oCol.setHex(0x64748b);
    } else if (geographyProfile.ambientBiome === 'desert_dunes') {
      oCol.setHex(0xc89355);
    } else if (geographyProfile.ambientBiome === 'rainforest_river') {
      oCol.setHex(0x16532e);
    } else {
      oCol.setHex(0x2d4a34);
    }
    oColors[i * 3] = oCol.r;
    oColors[i * 3 + 1] = oCol.g;
    oColors[i * 3 + 2] = oCol.b;
  }
  outerGeo.setAttribute('color', new THREE.BufferAttribute(oColors, 3));
  outerGeo.computeVertexNormals();
  const outerDetailTex = trackTex(createTerrainDetailTexture(maxAnisotropy, 2800));
  const outerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: outerDetailTex,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.02,
    })
  );
  cityGroup.add(new THREE.Mesh(outerGeo, outerMat));

  // Worldwide real hydrology, coastlines, bridges, railways/trains, forests/trees, ports, stadiums, plazas, & street furniture
  const worldLayer: WorldCityRealismHandle = buildWorldCityRealismLayer(
    cityGroup,
    data,
    geographyProfile,
    sampler,
    maxAnisotropy,
    isSoftwareGl,
    trackGeo,
    trackMat,
    trackTex,
    pointArrayToThreeShape
  );

  let disposed = false;
  let terrainRig: CustomTerrainRuntimeRig | null = null;
  const terrainLoader = new CustomTerrainAssetLoader(options?.onTerrainLoadStateChange);
  terrainLoader
    .loadForCity(
      data,
      geographyProfile,
      sampler,
      terrainGeo,
      maxAnisotropy,
      isSoftwareGl,
      options?.customTerrainManifest,
      options?.onTerrainLoadStateChange
    )
    .then((rig) => {
      if (disposed) {
        rig.dispose();
        return;
      }
      terrainRig = rig;
      cityGroup.add(rig.group);
    })
    .catch(() => {
      // Safe fallback: base DEM terrain mesh remains rendered
    });

  geographyProfile.landmarks.forEach((lm) => {
    buildIconicLandmark(
      lm,
      cityGroup,
      landmarkAnimRefs,
      sampler,
      isSoftwareGl,
      trackGeo,
      trackMat,
      trackTex
    );
  });

  buildDynamicOsmGeoPoints(cityGroup, data, geographyProfile, sampler, trackGeo, trackMat);

  // 2. Real Parks & Water Polygons (seated on DEM relief)
  const parkGrassTex = trackTex(createParkGrassTexture(maxAnisotropy));
  const parkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: parkGrassTex,
      roughness: 0.92,
      side: THREE.DoubleSide,
    })
  );
  data.parks.forEach((p) => {
    const shape = pointArrayToThreeShape(p.polygon);
    if (!shape) return;
    let cx = 0;
    let cz = 0;
    p.polygon.forEach(([px, pz]) => {
      cx += px;
      cz += pz;
    });
    const avgY = sampler.sampleSceneY(cx / p.polygon.length, cz / p.polygon.length);
    const geo = trackGeo(new THREE.ShapeGeometry(shape));
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, parkMat);
    mesh.position.y = avgY + 0.015;
    mesh.receiveShadow = !isSoftwareGl;
    cityGroup.add(mesh);
  });

  const lakeNormalTex = trackTex(createWaterRippleNormalTexture(maxAnisotropy));
  lakeNormalTex.repeat.set(1 / 24, 1 / 24);
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0e4d7a,
      normalMap: lakeNormalTex,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.14,
      metalness: 0.74,
      side: THREE.DoubleSide,
    })
  );
  data.waters.forEach((w) => {
    const shape = pointArrayToThreeShape(w.polygon);
    if (!shape) return;
    let cx = 0;
    let cz = 0;
    w.polygon.forEach(([wx, wz]) => {
      cx += wx;
      cz += wz;
    });
    const avgY = Math.min(0.01, sampler.sampleSceneY(cx / w.polygon.length, cz / w.polygon.length) + 0.01);
    const geo = trackGeo(new THREE.ShapeGeometry(shape));
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, waterMat);
    mesh.position.y = avgY;
    cityGroup.add(mesh);
  });

  // 3. Real Streets, Cycleways, Sidewalks, Crosswalks & Streetlights (terrain-following)
  const asphaltTex = trackTex(createAsphaltTexture(maxAnisotropy));
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88, metalness: 0.05 })
  );
  const cyclewayMat = trackMat(
    new THREE.MeshStandardMaterial({ map: asphaltTex, color: 0xb94a36, roughness: 0.84, metalness: 0.04 })
  );
  const paverTex = trackTex(createSidewalkPaverTexture(maxAnisotropy));
  const pedestrianStreetMat = trackMat(
    new THREE.MeshStandardMaterial({ map: paverTex, color: 0xcbd5e1, roughness: 0.9, metalness: 0.03 })
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ map: paverTex, color: 0x94a3b8, roughness: 0.92, metalness: 0.03 })
  );
  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 })
  );
  const dashedLaneTex = trackTex(createDashedLaneTexture(maxAnisotropy));
  const dashedLaneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: dashedLaneTex,
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.7,
      depthWrite: false,
    })
  );
  const whiteMarkingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68 })
  );
  const lampPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 })
  );
  const lampBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xffd166,
      emissiveIntensity: 0,
    })
  );

  const scalePlaneUvs = (geo: THREE.PlaneGeometry, uTiles: number, vTiles: number) => {
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * uTiles, uv.getY(i) * vTiles);
    }
    uv.needsUpdate = true;
    return geo;
  };

  const lampPositions: Array<[number, number, number]> = [];
  const crosswalkStripeGeo = trackGeo(new THREE.PlaneGeometry(0.45, 1.85));

  const renderRoadsList = (roadsList: typeof data.roads) => {
    roadsList.forEach((road, rIdx) => {
      if (road.kind === 'runway' || road.bridge) return; // Runways & Bridges rendered by WorldCityRealismLayer
      const isCycle = road.kind === 'cycleway';
      const isPed = road.kind === 'pedestrian' || road.kind === 'footway' || road.kind === 'steps';
      const activeRoadMat = isCycle ? cyclewayMat : isPed ? pedestrianStreetMat : roadMat;
      const zLayerJitter = (rIdx % 7) * 0.0006;

      for (let i = 0; i < road.points.length - 1; i++) {
        const [x1, z1] = road.points[i];
        const [x2, z2] = road.points[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const segLen = Math.hypot(dx, dz);
        if (segLen < 0.8) continue;

        const midX = (x1 + x2) / 2;
        const midZ = (z1 + z2) / 2;
        const y1 = sampler.sampleSceneY(x1, z1);
        const y2 = sampler.sampleSceneY(x2, z2);
        const midY = (y1 + y2) * 0.5;
        const pitchSlope = Math.atan2(y2 - y1, segLen);
        const yawAngle = Math.atan2(dx, dz);

        if (road.width >= 5.2) {
          const curbW = road.width + 2.4;
          const curbL = segLen + road.width * 0.48;
          const curbGeo = trackGeo(scalePlaneUvs(new THREE.PlaneGeometry(curbW, curbL), curbW / 4, curbL / 4));
          const curbMesh = new THREE.Mesh(curbGeo, sidewalkMat);
          curbMesh.rotation.order = 'YXZ';
          curbMesh.rotation.y = yawAngle;
          curbMesh.rotation.x = -Math.PI / 2 - pitchSlope;
          curbMesh.position.set(midX, midY + 0.017 + zLayerJitter * 0.5, midZ);
          curbMesh.receiveShadow = !isSoftwareGl;
          cityGroup.add(curbMesh);
        }

        const segL = segLen + road.width * 0.45;
        const segGeo = trackGeo(
          scalePlaneUvs(
            new THREE.PlaneGeometry(road.width, segL),
            isPed ? road.width / 4 : road.width / 6,
            isPed ? segL / 4 : segL / 6
          )
        );
        const segMesh = new THREE.Mesh(segGeo, activeRoadMat);
        segMesh.rotation.order = 'YXZ';
        segMesh.rotation.y = yawAngle;
        segMesh.rotation.x = -Math.PI / 2 - pitchSlope;
        segMesh.position.set(midX, midY + 0.025 + zLayerJitter, midZ);
        segMesh.receiveShadow = !isSoftwareGl;
        cityGroup.add(segMesh);

        if (!isCycle && !isPed && segLen > 4) {
          if (road.width >= 8.5) {
            const lineMesh = new THREE.Mesh(
              trackGeo(new THREE.PlaneGeometry(0.15, segLen)),
              stripeMat
            );
            lineMesh.rotation.order = 'YXZ';
            lineMesh.rotation.y = yawAngle;
            lineMesh.rotation.x = -Math.PI / 2 - pitchSlope;
            lineMesh.position.set(midX, midY + 0.032 + zLayerJitter, midZ);
            cityGroup.add(lineMesh);
          } else if (road.width >= 5.5) {
            const dashGeo = trackGeo(scalePlaneUvs(new THREE.PlaneGeometry(0.13, segLen), 1, Math.max(1, segLen / 6)));
            const dashMesh = new THREE.Mesh(dashGeo, dashedLaneMat);
            dashMesh.rotation.order = 'YXZ';
            dashMesh.rotation.y = yawAngle;
            dashMesh.rotation.x = -Math.PI / 2 - pitchSlope;
            dashMesh.position.set(midX, midY + 0.032 + zLayerJitter, midZ);
            cityGroup.add(dashMesh);
          }
        }

        if (!isCycle && !isPed && road.width >= 6.0 && segLen >= 16 && rIdx % 2 === 0 && i === 0) {
          const ux = dx / segLen;
          const uz = dz / segLen;
          const nx = -uz;
          const nz = ux;
          const crossDist = Math.min(3.5, segLen * 0.22);
          const cx = x1 + ux * crossDist;
          const cz = z1 + uz * crossDist;
          const cy = sampler.sampleSceneY(cx, cz);
          const halfW = road.width * 0.38;
          for (let off = -halfW; off <= halfW; off += 1.05) {
            const cw = new THREE.Mesh(crosswalkStripeGeo, whiteMarkingMat);
            cw.rotation.order = 'YXZ';
            cw.rotation.y = yawAngle;
            cw.rotation.x = -Math.PI / 2 - pitchSlope;
            cw.position.set(cx + nx * off, cy + 0.034, cz + nz * off);
            cityGroup.add(cw);
          }
        }

        if (i % 2 === 0 && lampPositions.length < 32 && rIdx % 2 === 0 && segLen > 7) {
          const nx = (dz / segLen) * (road.width * 0.55 + 0.5);
          const nz = (-dx / segLen) * (road.width * 0.55 + 0.5);
          const lx = midX + nx;
          const lz = midZ + nz;
          lampPositions.push([lx, sampler.sampleSceneY(lx, lz), lz]);
        }
      }
    });
  };

  renderRoadsList(data.roads);

  // Render distant regional 50 km highway corridors outside 1,050 m core
  if (data.regional?.roads && data.regional.roads.length > 0) {
    data.regional.roads.forEach((road) => {
      if (road.kind === 'runway') return;
      for (let i = 0; i < road.points.length - 1; i++) {
        const [x1, z1] = road.points[i];
        const [x2, z2] = road.points[i + 1];
        const midX = (x1 + x2) * 0.5;
        const midZ = (z1 + z2) * 0.5;
        if (Math.hypot(midX, midZ) < 1050) continue;
        const dx = x2 - x1;
        const dz = z2 - z1;
        const segLen = Math.hypot(dx, dz);
        if (segLen < 8) continue;
        const y1 = sampler.sampleSceneY(x1, z1);
        const y2 = sampler.sampleSceneY(x2, z2);
        const segMesh = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(Math.max(8, road.width), segLen + 4)),
          roadMat
        );
        segMesh.rotation.order = 'YXZ';
        segMesh.rotation.y = Math.atan2(dx, dz);
        segMesh.rotation.x = -Math.PI / 2 - Math.atan2(y2 - y1, segLen);
        segMesh.position.set(midX, (y1 + y2) * 0.5 + 0.08, midZ);
        cityGroup.add(segMesh);
      }
    });
  }

  // Build streetlamp meshes (shared bulb material turns ON <= -3.0°) + real street PointLights
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 6));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 8));
  const realCityPointLights: THREE.PointLight[] = [];
  const lightStride = Math.max(1, Math.floor(lampPositions.length / 6));
  lampPositions.forEach(([lx, ly, lz], idx) => {
    const pole = new THREE.Mesh(poleGeo, lampPoleMat);
    pole.position.set(lx, ly + 2.6, lz);
    cityGroup.add(pole);

    const bulb = new THREE.Mesh(bulbGeo, lampBulbMat);
    bulb.position.set(lx, ly + 5.25, lz);
    cityGroup.add(bulb);

    if (idx % lightStride === 0 && realCityPointLights.length < 6) {
      const pt = new THREE.PointLight(0xffcb6b, 0, 42, 1.55);
      pt.position.set(lx, ly + 5.1, lz);
      cityGroup.add(pt);
      realCityPointLights.push(pt);
    }
  });

  const realCityGlowAmbient = new THREE.PointLight(0xffdfb0, 0, 160, 1.35);
  realCityGlowAmbient.position.set(0, 22, 0);
  cityGroup.add(realCityGlowAmbient);

  // 4. Compact Solar Spawn Marker at Spawn Point
  const [sx, sz] = data.spawnPoint;
  const spawnBaseY = sampler.sampleSceneY(sx, sz);
  const padMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.75, roughness: 0.3 })
  );
  const padRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.1, 1.35, 24)), padMat);
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(sx, spawnBaseY + 0.038, sz);
  cityGroup.add(padRing);

  // 5. Extruded 3D Real City Buildings (Authentic Colors, Roof Shapes, Cantilevers, Spires & Terrain-Seated)
  const isSantosProfile = geographyProfile.profileId === 'santos_litoral_50km';
  const { dayMaps, emissiveMaps } = isSantosProfile
    ? createSantosCoastBuildingTextures(maxAnisotropy)
    : createFacadeTextures(maxAnisotropy);
  dayMaps.forEach(trackTex);
  emissiveMaps.forEach(trackTex);

  const tintFacade = createTintableFacadeTexture(maxAnisotropy);
  trackTex(tintFacade.dayTex);
  trackTex(tintFacade.emTex);

  const wallMats = dayMaps.map((dMap, idx) =>
    trackMat(
      applyInstancedWorldUvScale(
        new THREE.MeshStandardMaterial({
          map: dMap,
          emissive: new THREE.Color(0xfff4c2),
          emissiveMap: emissiveMaps[idx],
          emissiveIntensity: 0,
          roughness: isSantosProfile ? 0.42 : idx === 0 ? 0.22 : idx === 2 ? 0.78 : 0.62,
          metalness: isSantosProfile ? 0.18 : idx === 0 ? 0.58 : idx === 2 ? 0.05 : 0.14,
          side: THREE.DoubleSide,
        })
      )
    )
  );
  const tintBaseMat = trackMat(
    applyInstancedWorldUvScale(
      new THREE.MeshStandardMaterial({
        map: tintFacade.dayTex,
        emissive: new THREE.Color(0xfff4c2),
        emissiveMap: tintFacade.emTex,
        emissiveIntensity: 0,
        roughness: 0.56,
        metalness: 0.16,
        side: THREE.DoubleSide,
      })
    )
  );
  wallMats.push(tintBaseMat);

  const tintedWallCache = new Map<string, THREE.MeshStandardMaterial>();
  const getWallMatForBuilding = (b: RealCityBuilding): THREE.MeshStandardMaterial => {
    if (b.colorHex === undefined && !b.material) {
      return wallMats[b.styleIdx % 4];
    }
    const hexKey = b.colorHex ?? (b.material === 'glass' ? 0xbae6fd : b.material === 'brick' ? 0xa15a42 : 0xe2e8f0);
    const cacheKey = `${hexKey}_${b.material || ''}`;
    const existing = tintedWallCache.get(cacheKey);
    if (existing) return existing;

    const mat = applyInstancedWorldUvScale(tintBaseMat.clone());
    mat.color.setHex(hexKey);
    if (b.material === 'glass' || b.material === 'mirror') {
      mat.roughness = 0.2;
      mat.metalness = 0.62;
    } else if (b.material === 'wood') {
      mat.roughness = 0.86;
      mat.metalness = 0.04;
    } else if (b.material === 'metal' || b.material === 'steel') {
      mat.roughness = 0.32;
      mat.metalness = 0.68;
    }
    trackMat(mat);
    wallMats.push(mat);
    tintedWallCache.set(cacheKey, mat);
    return mat;
  };

  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide })
  );
  const roofColorCache = new Map<number, THREE.MeshStandardMaterial>();
  const getRoofMat = (hex?: number): THREE.MeshStandardMaterial => {
    if (hex === undefined) return roofMat;
    const cached = roofColorCache.get(hex);
    if (cached) return cached;
    const m = trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, metalness: 0.1, side: THREE.DoubleSide }));
    roofColorCache.set(hex, m);
    return m;
  };
  const acUnitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.5 })
  );
  const shopAwningMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72, emissive: 0xfde68a, emissiveIntensity: 0.18 })
  );

  const clickableBuildings: RealCityClickableBuilding[] = [];
  const buildingMeshes: THREE.Object3D[] = [];
  const knownBuildingIds = new Set<string>(data.buildings.map((b) => b.id));
  const knownRoadIds = new Set<string>(data.roads.map((r) => r.id));

  // Sort closer buildings first so downtown core uses rich extruded footprints & click targets,
  // while sprawling outer districts use GPU-instanced skyscrapers.
  const sortedBuildings = [...data.buildings].sort(
    (a, b) => a.cx * a.cx + a.cz * a.cz - (b.cx * b.cx + b.cz * b.cz)
  );
  const EXTRUDED_DETAIL_LIMIT = 180;
  const detailedBuildings = sortedBuildings.slice(0, EXTRUDED_DETAIL_LIMIT);
  const instancedBuildings = sortedBuildings.slice(EXTRUDED_DETAIL_LIMIT);

  detailedBuildings.forEach((b, bIdx) => {
    const shape = pointArrayToThreeShape(b.polygon);
    if (!shape) return;

    const baseY = sampler.sampleSceneY(b.cx, b.cz);
    const minH = b.minHeight && b.minHeight > 0.4 && b.minHeight < b.height - 1 ? b.minHeight : 0;
    const extrudeDepth = Math.max(2.0, b.height - minH);

    const extGeo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: extrudeDepth,
        bevelEnabled: false,
        curveSegments: 1,
      })
    );
    extGeo.rotateX(-Math.PI / 2);

    // Normalize ExtrudeGeometry world-meter UVs to 12m (4 bays) x 27m (8 floors) architectural scale
    const uvAttr = extGeo.attributes.uv as THREE.BufferAttribute | undefined;
    if (uvAttr) {
      for (let ui = 0; ui < uvAttr.count; ui++) {
        uvAttr.setXY(ui, uvAttr.getX(ui) / 12.0, uvAttr.getY(ui) / 27.0);
      }
      uvAttr.needsUpdate = true;
    }

    const styleMatWall = getWallMatForBuilding(b);
    const bRoofMat = getRoofMat(b.roofColorHex);
    const mesh = new THREE.Mesh(extGeo, [bRoofMat, styleMatWall]);
    mesh.position.y = baseY + minH;
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    mesh.userData.realBuildingId = b.id;
    mesh.userData.enterableBuildingId = b.id;
    cityGroup.add(mesh);

    clickableBuildings.push({ building: b, mesh });
    buildingMeshes.push(mesh);

    // Visible exterior steel emergency fire escape staircases on downtown multi-story extruded buildings
    if (bIdx < 24 && minH === 0 && extrudeDepth >= 6.5) {
      const boxInfo = computeOrientedFootprintBox(b.polygon);
      const floors = Math.max(2, Math.min(8, Math.round(b.height / 3.2)));
      const esc = createExteriorFireEscapeGroup({
        buildingHeight: Math.min(b.height - 0.5, floors * 3.1),
        floors,
        scale: 0.9,
        trackGeo,
        trackMat,
      });
      const sideX = boxInfo.width * 0.5 + 0.08;
      esc.position.set(
        boxInfo.cx + Math.cos(boxInfo.yawRad) * sideX,
        baseY,
        boxInfo.cz - Math.sin(boxInfo.yawRad) * sideX
      );
      esc.rotation.y = boxInfo.yawRad;
      esc.traverse((ch) => {
        ch.userData.enterableBuildingId = b.id;
      });
      cityGroup.add(esc);
    }

    const topY = baseY + b.height;
    const bw = Math.max(2.5, b.maxX - b.minX);
    const bd = Math.max(2.5, b.maxZ - b.minZ);
    const rShape = b.roofShape;

    // Architectural roofs (gabled, hipped, pyramidal, dome/onion) + church spires
    if (b.buildingKind === 'church' || b.buildingKind === 'cathedral' || b.buildingKind === 'chapel') {
      const spireH = Math.max(8, b.height * 0.52);
      const spire = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.min(bw, bd) * 0.24, spireH, 4)),
        b.roofColorHex ? bRoofMat : getRoofMat(0x1e293b)
      );
      spire.rotation.y = Math.PI / 4;
      spire.position.set(b.cx, topY + spireH * 0.5, b.cz);
      spire.userData.enterableBuildingId = b.id;
      cityGroup.add(spire);
    } else if (rShape === 'dome' || rShape === 'onion' || b.buildingKind === 'mosque') {
      const rad = Math.min(bw, bd) * 0.4;
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(rad, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
        bRoofMat
      );
      dome.position.set(b.cx, topY, b.cz);
      dome.userData.enterableBuildingId = b.id;
      cityGroup.add(dome);
    } else if (rShape === 'pyramidal' || rShape === 'hipped' || rShape === 'gabled') {
      const boxInfo = computeOrientedFootprintBox(b.polygon);
      const pitchH = Math.min(8, Math.max(2.2, Math.min(boxInfo.width, boxInfo.depth) * 0.26));
      if (rShape === 'pyramidal') {
        const pyr = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(Math.min(boxInfo.width, boxInfo.depth) * 0.65, pitchH, 4)),
          b.roofColorHex ? bRoofMat : getRoofMat(0x7c3aed)
        );
        pyr.rotation.y = boxInfo.yawRad + Math.PI / 4;
        pyr.position.set(boxInfo.cx, topY + pitchH * 0.5, boxInfo.cz);
        pyr.userData.enterableBuildingId = b.id;
        cityGroup.add(pyr);
      } else {
        const roofGeo = trackGeo(new THREE.CylinderGeometry(0.1, boxInfo.depth * 0.55, boxInfo.width * 0.94, 4, 1));
        roofGeo.rotateZ(Math.PI / 2);
        const gableMesh = new THREE.Mesh(roofGeo, b.roofColorHex ? bRoofMat : getRoofMat(0x88392a));
        gableMesh.rotation.y = boxInfo.yawRad;
        gableMesh.scale.set(1, pitchH / Math.max(1, boxInfo.depth * 0.55), 1);
        gableMesh.position.set(boxInfo.cx, topY + pitchH * 0.35, boxInfo.cz);
        gableMesh.userData.enterableBuildingId = b.id;
        cityGroup.add(gableMesh);
      }
    } else if (b.height >= 12) {
      const pw = Math.min(2.6, bw * 0.32);
      const pd = Math.min(2.6, bd * 0.32);
      const pent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pw, 1.3, pd)), acUnitMat);
      pent.position.set(b.cx + pw * 0.45, topY + 0.65, b.cz - pd * 0.45);
      pent.userData.enterableBuildingId = b.id;
      cityGroup.add(pent);
    }

    // Ground-floor shopfront canopy for real commercial / retail streets
    if (b.hasShopfront && minH === 0 && bw >= 5 && bd >= 5) {
      const boxInfo = computeOrientedFootprintBox(b.polygon);
      const awning = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(boxInfo.width * 0.88, 0.22, boxInfo.depth + 1.4)),
        shopAwningMat
      );
      awning.rotation.y = boxInfo.yawRad;
      awning.position.set(boxInfo.cx, baseY + 3.4, boxInfo.cz);
      awning.userData.enterableBuildingId = b.id;
      cityGroup.add(awning);
    }
  });

  const renderOrientedInstancedBatch = (batch: RealCityBuilding[]) => {
    if (batch.length === 0) return;
    const styleBuckets: RealCityBuilding[][] = [[], [], [], [], []];
    batch.forEach((b) => {
      if (b.colorHex !== undefined) {
        styleBuckets[4].push(b);
      } else {
        styleBuckets[b.styleIdx % 4].push(b);
      }
    });

    const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const unitRoofGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    styleBuckets.forEach((bucket, sIdx) => {
      if (bucket.length === 0) return;
      const mat = sIdx === 4 ? tintBaseMat : wallMats[sIdx];
      const wallInst = new THREE.InstancedMesh(unitBoxGeo, mat, bucket.length);
      wallInst.castShadow = !isSoftwareGl;
      wallInst.receiveShadow = !isSoftwareGl;

      const capInst = new THREE.InstancedMesh(unitRoofGeo, roofMat, bucket.length);
      bucket.forEach((b, i) => {
        const ob = computeOrientedFootprintBox(b.polygon);
        const baseY = sampler.sampleSceneY(ob.cx, ob.cz);
        const minH = b.minHeight && b.minHeight > 0.4 && b.minHeight < b.height - 1 ? b.minHeight : 0;
        const h = Math.max(2, b.height - minH);

        dummy.position.set(ob.cx, baseY + minH + h * 0.5, ob.cz);
        dummy.rotation.set(0, ob.yawRad, 0);
        dummy.scale.set(ob.width, h, ob.depth);
        dummy.updateMatrix();
        wallInst.setMatrixAt(i, dummy.matrix);

        if (b.colorHex !== undefined) {
          wallInst.setColorAt(i, tmpCol.setHex(b.colorHex));
        }

        dummy.position.set(ob.cx, baseY + b.height + 0.12, ob.cz);
        dummy.scale.set(ob.width * 0.94, 0.24, ob.depth * 0.94);
        dummy.updateMatrix();
        capInst.setMatrixAt(i, dummy.matrix);
        if (b.roofColorHex !== undefined) {
          capInst.setColorAt(i, tmpCol.setHex(b.roofColorHex));
        }
      });
      wallInst.instanceMatrix.needsUpdate = true;
      if (wallInst.instanceColor) wallInst.instanceColor.needsUpdate = true;
      wallInst.computeBoundingSphere();
      capInst.instanceMatrix.needsUpdate = true;
      if (capInst.instanceColor) capInst.instanceColor.needsUpdate = true;
      capInst.computeBoundingSphere();
      cityGroup.add(wallInst);
      cityGroup.add(capInst);
    });
  };

  renderOrientedInstancedBatch(instancedBuildings);

  // Render regional 50 km skyline towers & distant landmarks (1.2 km to 50 km)
  if (data.regional?.landmarks && data.regional.landmarks.length > 0) {
    const distantSkyline = data.regional.landmarks.filter(
      (b) => Math.hypot(b.cx, b.cz) > 1000 && !knownBuildingIds.has(b.id)
    );
    renderOrientedInstancedBatch(distantSkyline);
  }

  // 6. Seasonal City Lights (Streetlamp Garlands + Downtown Building Rooftop String Lights) + Firework Launch Sites
  const seasonalBulbCoords: Array<{ x: number; y: number; z: number; phase: number }> = [];
  const MAX_SEASONAL_BULBS = 900;

  // Add festive bulb rings on streetlamp poles
  lampPositions.forEach(([lx, ly, lz], idx) => {
    for (let ring = 0; ring < 4 && seasonalBulbCoords.length < MAX_SEASONAL_BULBS; ring++) {
      const ang = (ring / 4) * Math.PI * 2 + idx * 0.4;
      seasonalBulbCoords.push({
        x: lx + Math.cos(ang) * 0.36,
        y: ly + 4.72 + (ring % 2) * 0.28,
        z: lz + Math.sin(ang) * 0.36,
        phase: idx * 0.53 + ring * 1.1,
      });
    }
  });

  // Add festive string lights along building roof edges
  for (let bi = 0; bi < Math.min(60, detailedBuildings.length) && seasonalBulbCoords.length < MAX_SEASONAL_BULBS; bi++) {
    const b = detailedBuildings[bi];
    const poly = b.polygon;
    if (!poly || poly.length < 3) continue;
    const step = Math.max(1, Math.floor(poly.length / 8));
    for (let pi = 0; pi < poly.length && seasonalBulbCoords.length < MAX_SEASONAL_BULBS; pi += step) {
      const [px, pz] = poly[pi];
      seasonalBulbCoords.push({
        x: px,
        y: b.height + 0.16,
        z: pz,
        phase: bi * 0.71 + pi * 0.9,
      });
    }
  }

  let seasonalLightsInst: THREE.InstancedMesh | null = null;
  const seasonalDummy = new THREE.Object3D();
  const seasonalColor = new THREE.Color();

  if (seasonalBulbCoords.length > 0) {
    const bulbLightGeo = trackGeo(new THREE.SphereGeometry(0.2, 6, 6));
    const bulbLightMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        toneMapped: false,
      })
    );
    seasonalLightsInst = new THREE.InstancedMesh(
      bulbLightGeo,
      bulbLightMat,
      seasonalBulbCoords.length
    );
    seasonalLightsInst.frustumCulled = false;
    seasonalLightsInst.visible = false;
    seasonalBulbCoords.forEach((pt, idx) => {
      seasonalDummy.position.set(pt.x, pt.y, pt.z);
      seasonalDummy.scale.setScalar(1);
      seasonalDummy.updateMatrix();
      seasonalLightsInst!.setMatrixAt(idx, seasonalDummy.matrix);
      seasonalLightsInst!.setColorAt(idx, seasonalColor.setHex(0xfacc15));
    });
    seasonalLightsInst.instanceMatrix.needsUpdate = true;
    if (seasonalLightsInst.instanceColor) seasonalLightsInst.instanceColor.needsUpdate = true;
    cityGroup.add(seasonalLightsInst);
  }

  // Generate realistic Firework Launch Sites (spawn plaza, avenues, parks, rooftops)
  const fireworkLaunchSites: FireworkLaunchSite[] = [
    { x: sx + 9, y: 0.05, z: sz - 10, kind: 'street' },
    { x: sx - 12, y: 0.05, z: sz + 8, kind: 'street' },
    { x: sx + 4, y: 0.05, z: sz + 16, kind: 'street' },
  ];

  // Park plazas
  for (let pi = 0; pi < Math.min(8, data.parks.length); pi++) {
    const poly = data.parks[pi].polygon;
    if (poly && poly.length >= 3) {
      let cx = 0;
      let cz = 0;
      poly.forEach(([px, pz]) => {
        cx += px;
        cz += pz;
      });
      fireworkLaunchSites.push({
        x: cx / poly.length,
        y: 0.06,
        z: cz / poly.length,
        kind: 'park',
      });
    }
  }

  // Real city avenues
  const roadStride = Math.max(1, Math.floor(data.roads.length / 14));
  for (let ri = 0; ri < data.roads.length && fireworkLaunchSites.length < 28; ri += roadStride) {
    const pts = data.roads[ri].points;
    if (pts.length >= 2) {
      const mid = pts[Math.floor(pts.length / 2)];
      if (Math.hypot(mid[0] - sx, mid[1] - sz) <= 220) {
        fireworkLaunchSites.push({
          x: mid[0],
          y: 0.05,
          z: mid[1],
          kind: 'street',
        });
      }
    }
  }

  // Downtown rooftops for cascades, tortas, and sky displays
  for (let bi = 0; bi < detailedBuildings.length && fireworkLaunchSites.length < 42; bi += 6) {
    const b = detailedBuildings[bi];
    if (b.height >= 6 && b.height <= 90 && Math.hypot(b.cx - sx, b.cz - sz) <= 190) {
      fireworkLaunchSites.push({
        x: b.cx,
        y: b.height + 0.15,
        z: b.cz,
        kind: 'rooftop',
      });
    }
  }

  // 100% dos prédios da cidade com pontos de lançamento na cobertura para o Modo Festival
  const allBuildingRooftopSites: FireworkLaunchSite[] = data.buildings.map((b) => ({
    x: b.cx,
    y: Math.max(3.5, b.height) + 0.25,
    z: b.cz,
    kind: 'rooftop',
  }));

  // 7. Build Controllable Drone, Airplane & Drivable Car
  const droneRig = buildDroneActor(trackGeo, trackMat);
  droneRig.group.position.set(sx + 2.4, 0.3, sz);
  cityGroup.add(droneRig.group);

  const planeRig = buildPlaneActor(trackGeo, trackMat);
  planeRig.group.position.set(sx, 1.1, sz - 5);
  planeRig.group.visible = false;
  cityGroup.add(planeRig.group);

  const carRig = buildCarActor(trackGeo, trackMat);
  carRig.group.position.set(sx - 2.6, 0.03, sz + 1.5);
  cityGroup.add(carRig.group);

  const actors: RealCityActorRig = {
    droneGroup: droneRig.group,
    droneRotors: droneRig.rotors,
    planeGroup: planeRig.group,
    planePropeller: planeRig.propeller,
    carGroup: carRig.group,
    carWheelMeshes: carRig.wheelMeshes,
    carFrontLeftPivot: carRig.frontLeftPivot,
    carFrontRightPivot: carRig.frontRightPivot,
    carHeadlightMats: carRig.headlightMats,
    carBrakeMat: carRig.brakeMat,
  };

  // Aim rooftop camera rig cleanly toward London Eye once all landmarks exist
  const _camTargetScratch = new THREE.Vector3();
  if (landmarkAnimRefs.bigBenRoofCamRig) {
    if (landmarkAnimRefs.londonEyeHubAnchor) {
      landmarkAnimRefs.londonEyeHubAnchor.getWorldPosition(_camTargetScratch);
      landmarkAnimRefs.bigBenRoofCamRig.lookAt(_camTargetScratch);
    } else if (landmarkAnimRefs.bigBenWorldCenter) {
      _camTargetScratch.set(
        landmarkAnimRefs.bigBenWorldCenter.x + 106.066,
        68,
        landmarkAnimRefs.bigBenWorldCenter.z - 106.066
      );
      landmarkAnimRefs.bigBenRoofCamRig.lookAt(_camTargetScratch);
    }
  }

  // Dense Spectator Crowd & Rocket Launch Strip Behind Big Ben (Opposite / SW side away from London Eye)
  const rearCrowdLaunchSites: FireworkLaunchSite[] = [];
  let rearCrowdTorsoInst: THREE.InstancedMesh | null = null;
  let rearCrowdHeadInst: THREE.InstancedMesh | null = null;
  const rearCrowdSpecs: Array<{
    x: number;
    y: number;
    z: number;
    phase: number;
    yaw: number;
    heightScale: number;
  }> = [];
  if (landmarkAnimRefs.bigBenWorldCenter) {
    const bbCenter = landmarkAnimRefs.bigBenWorldCenter;
    // Direction from London Eye toward Big Ben is SW (-0.7071 West, +0.7071 South)
    const dirX = -Math.SQRT1_2;
    const dirZ = Math.SQRT1_2;
    const perpX = -dirZ;
    const perpZ = dirX;
    const crowdCount = isSoftwareGl ? 120 : 230;
    const torsoColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0x8b5cf6, 0xf8fafc, 0x1e293b];
    const tmpColor = new THREE.Color();

    for (let i = 0; i < crowdCount * 2 && rearCrowdSpecs.length < crowdCount; i++) {
      const forward = 18 + ((i * 37) % 78) + Math.random() * 2.5;
      const side = (((i * 73) % 68) - 34) + (Math.random() - 0.5) * 2.2;
      const px = bbCenter.x + dirX * forward + perpX * side;
      const pz = bbCenter.z + dirZ * forward + perpZ * side;

      // Avoid clipping inside nearby buildings, river water, or Palace of Westminster
      if (
        londonWaterfront?.isInsideWater(px, pz, 2.5) ||
        santosWaterfront?.isInsideWater(px, pz, 2.5)
      ) {
        continue;
      }
      if (
        px >= bbCenter.x - 46 &&
        px <= bbCenter.x - 6 &&
        pz >= bbCenter.z + 44 &&
        pz <= bbCenter.z + 182
      ) {
        continue;
      }
      let blocked = false;
      for (let bi = 0; bi < data.buildings.length; bi++) {
        const b = data.buildings[bi];
        if (Math.hypot(b.cx - px, b.cz - pz) < Math.max(b.maxX - b.minX, b.maxZ - b.minZ) * 0.58 + 1.4) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      const py = Math.max(0.02, sampler.sampleSceneY(px, pz));
      rearCrowdSpecs.push({
        x: px,
        y: py,
        z: pz,
        phase: Math.random() * Math.PI * 2,
        yaw: Math.atan2(-dirX, -dirZ) + (Math.random() - 0.5) * 0.85,
        heightScale: 0.88 + Math.random() * 0.24,
      });
    }

    if (rearCrowdSpecs.length > 0) {
      const torsoGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.92, 0.24));
      const torsoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));
      const headGeo = trackGeo(new THREE.SphereGeometry(0.16, 7, 7));
      const headMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 }));

      rearCrowdTorsoInst = new THREE.InstancedMesh(torsoGeo, torsoMat, rearCrowdSpecs.length);
      rearCrowdHeadInst = new THREE.InstancedMesh(headGeo, headMat, rearCrowdSpecs.length);
      rearCrowdTorsoInst.frustumCulled = false;
      rearCrowdHeadInst.frustumCulled = false;

      const cDummy = new THREE.Object3D();
      rearCrowdSpecs.forEach((sp, idx) => {
        cDummy.position.set(sp.x, sp.y + 0.68 * sp.heightScale, sp.z);
        cDummy.rotation.set(0, sp.yaw, 0);
        cDummy.scale.set(sp.heightScale, sp.heightScale, sp.heightScale);
        cDummy.updateMatrix();
        rearCrowdTorsoInst!.setMatrixAt(idx, cDummy.matrix);
        rearCrowdTorsoInst!.setColorAt(idx, tmpColor.setHex(torsoColors[idx % torsoColors.length]));

        cDummy.position.set(sp.x, sp.y + 1.32 * sp.heightScale, sp.z);
        cDummy.rotation.set(0, sp.yaw, 0);
        cDummy.scale.set(sp.heightScale, sp.heightScale, sp.heightScale);
        cDummy.updateMatrix();
        rearCrowdHeadInst!.setMatrixAt(idx, cDummy.matrix);
      });
      rearCrowdTorsoInst.instanceMatrix.needsUpdate = true;
      if (rearCrowdTorsoInst.instanceColor) rearCrowdTorsoInst.instanceColor.needsUpdate = true;
      rearCrowdHeadInst.instanceMatrix.needsUpdate = true;
      cityGroup.add(rearCrowdTorsoInst);
      cityGroup.add(rearCrowdHeadInst);

      const siteStride = Math.max(1, Math.floor(rearCrowdSpecs.length / 10));
      for (let i = 0; i < rearCrowdSpecs.length && rearCrowdLaunchSites.length < 10; i += siteStride) {
        const sp = rearCrowdSpecs[i];
        rearCrowdLaunchSites.push({
          x: sp.x,
          y: sp.y + 0.35,
          z: sp.z,
          kind: 'street',
        });
      }
    }
  }

  // 8. Living Multi-Modal Real City Traffic (Cars, Buses, Trucks, Bicycles, Pedestrians)
  const livingTrafficRig = buildRealCityLivingTraffic(
    cityGroup,
    data,
    sampler,
    isSoftwareGl,
    trackGeo,
    trackMat
  );

  const _bigBenDialDate = new Date();
  const _roofCamScratchTarget = new THREE.Vector3();
  const _podPosScratch = new THREE.Vector3();
  const _podDirScratch = new THREE.Vector3();
  const _podQuatScratch = new THREE.Quaternion();
  const _crowdDummy = new THREE.Object3D();
  const _eyePodTargets: LondonEyeShowPodTarget[] = [];
  let _eyeStrikePulse = 0;

  const bigBenRoofFireworkSites: RoofFireworkSite[] = [];
  if (landmarkAnimRefs.bigBenWorldCenter) {
    const bc = landmarkAnimRefs.bigBenWorldCenter;
    const roofCorners = [
      [-5.8, 74.5, -5.8, -0.707, 0.45, -0.707],
      [-5.8, 74.5, 5.8, -0.707, 0.45, 0.707],
      [5.8, 74.5, -5.8, 0.707, 0.45, -0.707],
      [5.8, 74.5, 5.8, 0.707, 0.45, 0.707],
    ];
    roofCorners.forEach(([rx, ry, rz, dx, dy, dz]) => {
      bigBenRoofFireworkSites.push({
        x: bc.x + rx,
        y: ry,
        z: bc.z + rz,
        dirX: dx,
        dirY: dy,
        dirZ: dz,
      });
    });
  }

  const streamedSectorKeys = new Set<string>(['0_0']);
  let activeChunkCount = 0;
  const MAX_STREAMED_SECTORS = 28;

  const streamNeighborhoodChunkAt = (x: number, z: number) => {
    if (disposed || data.source !== 'osm') return;
    if (Math.hypot(x, z) < 620 || Math.hypot(x, z) > REAL_CITY_RADIUS_M - 800) return;
    if (activeChunkCount >= MAX_STREAMED_SECTORS) return;

    const gx = Math.round(x / 900);
    const gz = Math.round(z / 900);
    if (gx === 0 && gz === 0) return;
    const key = `${gx}_${gz}`;
    if (streamedSectorKeys.has(key)) return;
    streamedSectorKeys.add(key);

    const targetLatLng = localENUToLatLng(gx * 900, gz * 900, data.latitude, data.longitude);
    fetchRealCityChunk(data.latitude, data.longitude, targetLatLng.lat, targetLatLng.lng)
      .then((chunk: RealCityChunkData | null) => {
        if (disposed || !chunk) return;
        activeChunkCount++;

        const freshBuildings: RealCityBuilding[] = [];
        for (let i = 0; i < chunk.buildings.length; i++) {
          const b = chunk.buildings[i];
          if (!knownBuildingIds.has(b.id)) {
            knownBuildingIds.add(b.id);
            freshBuildings.push(b);
            data.buildings.push(b);
            allBuildingRooftopSites.push({
              x: b.cx,
              y: sampler.sampleSceneY(b.cx, b.cz) + Math.max(3.5, b.height) + 0.25,
              z: b.cz,
              kind: 'rooftop',
            });
          }
        }
        if (freshBuildings.length > 0) {
          renderOrientedInstancedBatch(freshBuildings);
        }

        const freshRoads = chunk.roads.filter((r) => {
          if (knownRoadIds.has(r.id)) return false;
          knownRoadIds.add(r.id);
          data.roads.push(r);
          return true;
        });
        if (freshRoads.length > 0) {
          renderRoadsList(freshRoads);
        }

        worldLayer.appendChunk(chunk, isSoftwareGl);
      })
      .catch(() => {
        // Retry allowed later if request aborted transiently
        streamedSectorKeys.delete(key);
      });
  };

  const classifyRealBuildingArchetype = (b: RealCityBuilding): BuildingInteriorArchetype => {
    if (
      b.buildingKind === 'church' ||
      b.buildingKind === 'cathedral' ||
      b.buildingKind === 'chapel' ||
      b.buildingKind === 'tower' ||
      b.buildingKind === 'castle'
    ) {
      return 'stone_observatory';
    }
    if (b.height >= 24 || b.buildingKind === 'office' || b.buildingKind === 'commercial') {
      return 'skyscraper_office';
    }
    if (b.height >= 9 || b.buildingKind === 'apartments' || b.buildingKind === 'hotel') {
      return 'apartment_midrise';
    }
    return 'residential_house';
  };

  // Pick one prominent central detailed building to house the Real City TV Studio facing North (-Z)
  let tvStudioHostBuildingId: string | null = null;
  if (detailedBuildings.length > 0) {
    let bestScore = Infinity;
    for (let i = 0; i < detailedBuildings.length; i++) {
      const cand = detailedBuildings[i];
      if (cand.buildingKind === 'church' || cand.buildingKind === 'cathedral') continue;
      const dist = Math.hypot(cand.cx, cand.cz + 6);
      const tallBonus = cand.height >= 9 ? 0 : 120;
      const score = dist + tallBonus;
      if (score < bestScore) {
        bestScore = score;
        tvStudioHostBuildingId = cand.id;
      }
    }
    if (!tvStudioHostBuildingId) {
      tvStudioHostBuildingId = detailedBuildings[0].id;
    }
  }

  const enterableBuildings: EnterableBuildingTarget[] = sortedBuildings.map((b, idx) => {
    const baseY = Math.max(0, sampler.sampleSceneY(b.cx, b.cz));
    const isTvHost = b.id === tvStudioHostBuildingId;
    const floors = isTvHost
      ? Math.max(3, Math.min(8, Math.round(b.height / 3.2)))
      : Math.max(1, Math.min(28, Math.round(b.height / 3.2)));
    const baseLabel = b.name || `Edifício Urbano #${idx + 1}`;
    return {
      id: b.id,
      name: isTvHost ? `📺 Estúdio de TV Cidade Real (${baseLabel})` : baseLabel,
      archetype: isTvHost ? 'tv_studio' : classifyRealBuildingArchetype(b),
      floors,
      doorWorldX: b.cx,
      doorWorldY: baseY,
      doorWorldZ: b.maxZ + 1.15,
      doorYaw: 0,
      footprintW: Math.max(4, b.maxX - b.minX),
      footprintD: Math.max(4, b.maxZ - b.minZ),
      cx: b.cx,
      cy: baseY,
      cz: b.cz,
      height: b.height,
    };
  });

  // Fallback dedicated Broadcast Tower Building if a remote wilderness coordinate has 0 OSM buildings
  if (!tvStudioHostBuildingId) {
    const fbId = 'real-city-tv-studio-building';
    const fbBaseY = Math.max(0, sampler.sampleSceneY(0, -10));
    const fbGroup = new THREE.Group();
    fbGroup.position.set(0, fbBaseY, -10);
    const fbWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(15, 14, 12)),
      wallMats[0] ?? getWallMatForBuilding({ id: fbId, polygon: [], height: 14, levels: 4, cx: 0, cz: -10, minX: -7.5, maxX: 7.5, minZ: -16, maxZ: -4, styleIdx: 0 })
    );
    fbWall.position.y = 7;
    fbWall.castShadow = !isSoftwareGl;
    fbWall.receiveShadow = !isSoftwareGl;
    fbWall.userData.enterableBuildingId = fbId;
    fbGroup.add(fbWall);
    cityGroup.add(fbGroup);
    buildingMeshes.push(fbWall);
    tvStudioHostBuildingId = fbId;
    enterableBuildings.unshift({
      id: fbId,
      name: '📺 Estúdio de TV Cidade Real (Edifício Central)',
      archetype: 'tv_studio',
      floors: 4,
      doorWorldX: 0,
      doorWorldY: fbBaseY,
      doorWorldZ: -2.8,
      doorYaw: 0,
      footprintW: 15,
      footprintD: 12,
      cx: 0,
      cy: fbBaseY,
      cz: -10,
      height: 14,
    });
  }

  const tvStudioBuildingTarget =
    enterableBuildings.find((eb) => eb.id === tvStudioHostBuildingId) ?? enterableBuildings[0] ?? null;

  // Rooftop Broadcast Dish & Illuminated "TV AO VIVO" Beacon atop the TV Studio Building
  if (tvStudioBuildingTarget) {
    const hostX = tvStudioBuildingTarget.cx ?? tvStudioBuildingTarget.doorWorldX;
    const hostBaseY = tvStudioBuildingTarget.cy ?? tvStudioBuildingTarget.doorWorldY;
    const hostZ = tvStudioBuildingTarget.cz ?? tvStudioBuildingTarget.doorWorldZ - 4;
    const hostTopY = hostBaseY + (tvStudioBuildingTarget.height ?? tvStudioBuildingTarget.floors * 3.2);
    const tvMastMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 }));
    const tvRedMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 })
    );
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 5.2, 8)), tvMastMat);
    mast.position.set(hostX, hostTopY + 2.6, hostZ);
    mast.userData.enterableBuildingId = tvStudioBuildingTarget.id;
    cityGroup.add(mast);

    const beaconOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 12, 12)), tvRedMat);
    beaconOrb.position.set(hostX, hostTopY + 5.3, hostZ);
    beaconOrb.userData.enterableBuildingId = tvStudioBuildingTarget.id;
    cityGroup.add(beaconOrb);
  }

  // Build 8 Visible 3D Outside Broadcast TV Cameras Surrounding the Real City (N, NE, L, SE, S, SO, O, NO)
  const camTripodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.35 }));
  const camBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 }));
  const camLensMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85, roughness: 0.2 }));
  const camRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.7 })
  );
  const camCoords: Array<{ id: string; label: string; zone: string; x: number; z: number; tx: number; tz: number; elev?: number }> = [
    { id: 'cam_norte', label: 'Cam 1 · Norte 0° (Mirante)', zone: 'Norte / Centro', x: 0, z: -58, tx: 0, tz: -6, elev: 7.5 },
    { id: 'cam_nordeste', label: 'Cam 2 · Nordeste 45°', zone: 'Avenida Nordeste', x: 54, z: -48, tx: 0, tz: -4, elev: 8.5 },
    { id: 'cam_leste', label: 'Cam 3 · Leste 90° (Corredor)', zone: 'Zona Leste', x: 76, z: 0, tx: 0, tz: -4, elev: 8.0 },
    { id: 'cam_sudeste', label: 'Cam 4 · Sudeste 135°', zone: 'Avenida Central', x: 52, z: 54, tx: 0, tz: -6, elev: 7.5 },
    { id: 'cam_sul', label: 'Cam 5 · Sul 180° (Praça)', zone: 'Praça Sul', x: 0, z: 68, tx: 0, tz: -8, elev: 7.2 },
    { id: 'cam_sudoeste', label: 'Cam 6 · Sudoeste 225° (Orla)', zone: 'Orla & Pontes', x: -58, z: 48, tx: 0, tz: -6, elev: 7.5 },
    { id: 'cam_oeste', label: 'Cam 7 · Oeste 270° (Horizonte)', zone: 'Zona Oeste', x: -78, z: -4, tx: 0, tz: -6, elev: 8.5 },
    { id: 'cam_noroeste', label: 'Cam 8 · Noroeste 315°', zone: 'Torre Noroeste', x: -52, z: -52, tx: 0, tz: -6, elev: 8.0 },
  ];

  const realCityTvCameras: RealCityTvCameraPreset[] = camCoords.map((c) => {
    const gy = Math.max(0, sampler.sampleSceneY(c.x, c.z));
    const camY = gy + (c.elev ?? 6.5);
    const rig = new THREE.Group();
    rig.position.set(c.x, gy, c.z);
    rig.lookAt(c.tx, camY - 1.2, c.tz);

    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.16, c.elev ?? 6.5, 8)), camTripodMat);
    pole.position.y = (c.elev ?? 6.5) * 0.5;
    rig.add(pole);

    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.34, 0.78)), camBodyMat);
    head.position.y = (c.elev ?? 6.5) + 0.14;
    rig.add(head);

    const lens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.15, 0.28, 12)), camLensMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(0, (c.elev ?? 6.5) + 0.14, 0.44);
    rig.add(lens);

    const tally = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), camRedMat);
    tally.position.set(0, (c.elev ?? 6.5) + 0.42, 0.12);
    rig.add(tally);
    cityGroup.add(rig);

    return {
      id: c.id,
      label: c.label,
      zone: c.zone,
      posX: c.x,
      posY: camY + 0.45,
      posZ: c.z,
      targetX: c.tx,
      targetY: gy + 5.5,
      targetZ: c.tz,
    };
  });

  return {
    cityGroup,
    data,
    geographyProfile,
    buildings: data.buildings,
    clickableBuildings,
    buildingMeshes,
    enterableBuildings,
    enterableMeshes: buildingMeshes,
    fireworkLaunchSites,
    allBuildingRooftopSites,
    getAllBuildingRooftopSites: () => allBuildingRooftopSites,
    actors,
    terrainHeightAt: (x: number, z: number) =>
      Math.max(
        sampler.sampleSceneY(x, z),
        londonWaterfront?.bridgeDeckHeightAt(x, z) ?? -999,
        worldLayer.bridgeDeckHeightAt(x, z)
      ),
    realAltitudeAslAt: (x: number, z: number) => sampler.sampleElevationAslM(x, z),
    getLoadedTerrainAssets: () => terrainRig?.loadedAssets ?? [],
    streamNeighborhoodChunkAt,
    getBigBenRoofCameraPose: (outPos: THREE.Vector3, outTarget: THREE.Vector3) => {
      if (!landmarkAnimRefs.bigBenRoofCamAnchor) return false;
      cityGroup.updateMatrixWorld(true);
      landmarkAnimRefs.bigBenRoofCamAnchor.getWorldPosition(outPos);
      if (landmarkAnimRefs.londonEyeHubAnchor) {
        landmarkAnimRefs.londonEyeHubAnchor.getWorldPosition(outTarget);
      } else if (landmarkAnimRefs.bigBenWorldCenter) {
        outTarget.set(
          landmarkAnimRefs.bigBenWorldCenter.x + 106.066,
          68,
          landmarkAnimRefs.bigBenWorldCenter.z - 106.066
        );
      } else {
        outTarget.copy(outPos).add(new THREE.Vector3(106, -7, -106));
      }
      return true;
    },
    getRealCityTvStudioBuilding: () => tvStudioBuildingTarget,
    getRealCityTvStudioPose: (outPos: THREE.Vector3, outTarget: THREE.Vector3) => {
      if (!tvStudioBuildingTarget) return false;
      const sx = tvStudioBuildingTarget.cx ?? tvStudioBuildingTarget.doorWorldX;
      const sy = tvStudioBuildingTarget.cy ?? tvStudioBuildingTarget.doorWorldY;
      const sz = tvStudioBuildingTarget.cz ?? tvStudioBuildingTarget.doorWorldZ - 4;
      outPos.set(sx + 1.5, sy + 3.3 + 1.68, sz + 2.75);
      outTarget.set(sx + 1.5, sy + 4.4, sz - 48);
      return true;
    },
    getRealCityTvCameras: () => realCityTvCameras,
    getRealCityTvCameraPose: (camIndex: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) => {
      const cam = realCityTvCameras[camIndex];
      if (!cam) return false;
      outPos.set(cam.posX, cam.posY, cam.posZ);
      outTarget.set(cam.targetX, cam.targetY, cam.targetZ);
      return true;
    },
    getBigBenQuadCameraPose: (
      quadIdx: 0 | 1 | 2 | 3,
      outPos: THREE.Vector3,
      outTarget: THREE.Vector3
    ) => {
      const anchors = landmarkAnimRefs.bigBenQuadCamAnchors;
      if (!anchors || !anchors[quadIdx]) return null;
      cityGroup.updateMatrixWorld(true);
      anchors[quadIdx].camAnchor.getWorldPosition(outPos);
      anchors[quadIdx].targetAnchor.getWorldPosition(outTarget);
      return anchors[quadIdx].fov;
    },
    setBigBenQuadCamMeshesVisible: (visible: boolean) => {
      const grp = landmarkAnimRefs.bigBenQuadCamGroup;
      if (!grp) return false;
      const prev = grp.visible;
      grp.visible = visible;
      return prev;
    },
    getLondonEyeShowPodTargets: () => {
      _eyePodTargets.length = 0;
      const wheel = landmarkAnimRefs.londonEyeWheel;
      const rimAnchors = landmarkAnimRefs.londonEyeRimPodAnchors;
      if (wheel && rimAnchors) {
        wheel.updateMatrixWorld(true);
        wheel.getWorldQuaternion(_podQuatScratch);
        for (let i = 0; i < rimAnchors.length; i++) {
          rimAnchors[i].anchor.getWorldPosition(_podPosScratch);
          _podDirScratch.copy(rimAnchors[i].dirLocal).applyQuaternion(_podQuatScratch).normalize();
          _eyePodTargets.push({
            x: _podPosScratch.x,
            y: _podPosScratch.y,
            z: _podPosScratch.z,
            dirX: _podDirScratch.x,
            dirY: _podDirScratch.y,
            dirZ: _podDirScratch.z,
            isBarge: false,
          });
        }
      }
      const bargeAnchors = landmarkAnimRefs.londonEyeBargePodAnchors;
      if (bargeAnchors && bargeAnchors.length > 0) {
        if (bargeAnchors[0].parent) {
          bargeAnchors[0].parent.updateMatrixWorld(true);
          bargeAnchors[0].parent.getWorldQuaternion(_podQuatScratch);
        } else {
          _podQuatScratch.identity();
        }
        for (let i = 0; i < bargeAnchors.length; i++) {
          bargeAnchors[i].getWorldPosition(_podPosScratch);
          _podDirScratch
            .set((i - 1.5) * 0.12, 1, 0.08)
            .applyQuaternion(_podQuatScratch)
            .normalize();
          _eyePodTargets.push({
            x: _podPosScratch.x,
            y: _podPosScratch.y,
            z: _podPosScratch.z,
            dirX: _podDirScratch.x,
            dirY: _podDirScratch.y,
            dirZ: _podDirScratch.z,
            isBarge: true,
          });
        }
      }
      return _eyePodTargets;
    },
    getBigBenRearCrowdSites: () => rearCrowdLaunchSites,
    getBigBenRoofFireworkSites: () => bigBenRoofFireworkSites,
    notifyLondonEyeStrikePulse: (intensity: number) => {
      _eyeStrikePulse = Math.max(_eyeStrikePulse, Math.min(1.5, intensity));
    },
    getBigBenWorldPosition: (outPos: THREE.Vector3) => {
      if (landmarkAnimRefs.bigBenWorldCenter) {
        outPos.copy(landmarkAnimRefs.bigBenWorldCenter);
        return true;
      }
      return false;
    },
    getPopulationSnapshot: () => livingTrafficRig.getPopulationSnapshot(),
    updateRealCityState: (
      solarAltitudeDeg: number,
      elapsedSec: number,
      deltaSec: number,
      activeVehicleMode: RealCityVehicleMode,
      carSpeedRatio = 0,
      isBraking = false,
      seasonalState?: SeasonalAtmosphereState,
      localCivilDate?: Date,
      trafficState?: RealCityTrafficState,
      bigBenProtocol?: CivilClockTransitionProtocolState,
      bigBenChime?: BigBenMechanicalState,
      postTransitionErrorMin = 0,
      climateCtx?: RealCityClimateCrowdContext
    ) => {
      // Streetlights + Car Headlights at solarAltitudeDeg <= -3.0°
      const polesOn = solarAltitudeDeg <= -3.0;
      const poleGlow = polesOn ? Math.min(1, (-3.0 - solarAltitudeDeg) / 2.5 + 0.55) : 0;
      lampBulbMat.emissiveIntensity = poleGlow * 2.4;
      for (let i = 0; i < realCityPointLights.length; i++) {
        realCityPointLights[i].intensity = polesOn ? 15.0 * poleGlow : 0.0;
      }

      // Building illuminated windows at solarAltitudeDeg <= -4.5°
      const buildingsLit = solarAltitudeDeg <= -4.5;
      const windowGlow = buildingsLit ? Math.min(1, (-4.5 - solarAltitudeDeg) / 2.5 + 0.6) : 0;
      for (let i = 0; i < wallMats.length; i++) {
        wallMats[i].emissiveIntensity = windowGlow * 1.45;
      }
      realCityGlowAmbient.intensity = buildingsLit ? 3.2 * windowGlow : 0.0;

      // Dynamic Custom Terrain Rigs (Dual Bondinho Cabins, Beacons) + Iconic Landmarks + Thames, Santos & Worldwide Realism Layer
      londonWaterfront?.updateWaterfront(elapsedSec, polesOn);
      santosWaterfront?.updateWaterfront(elapsedSec, deltaSec, polesOn);
      worldLayer.update(elapsedSec, deltaSec, polesOn);
      terrainRig?.animate(elapsedSec, deltaSec, polesOn);
      if (landmarkAnimRefs.bondinhoCabin && landmarkAnimRefs.bondinhoStart && landmarkAnimRefs.bondinhoEnd) {
        const u = 0.5 + 0.46 * Math.sin(elapsedSec * 0.22);
        landmarkAnimRefs.bondinhoCabin.position.lerpVectors(
          landmarkAnimRefs.bondinhoStart,
          landmarkAnimRefs.bondinhoEnd,
          u
        );
      }
      const showStopWindow = localCivilDate ? isLondonEyeShowStopWindow(localCivilDate) : false;
      const seOnlyWindow = localCivilDate ? isBigBenSouthEastOnlyWindow(localCivilDate) : false;

      const month = localCivilDate ? localCivilDate.getUTCMonth() : 0;
      const day = localCivilDate ? localCivilDate.getUTCDate() : 1;
      const hour = localCivilDate ? localCivilDate.getUTCHours() : 0;
      const minute = localCivilDate ? localCivilDate.getUTCMinutes() : 0;
      const sec = localCivilDate ? localCivilDate.getUTCSeconds() : 0;
      const totalSec = minute * 60 + sec;
      const isMidnightShow = hour === 0 && (minute < 12 || (minute === 12 && sec <= 10));

      if (landmarkAnimRefs.londonEyeWheel) {
        if (!showStopWindow) {
          landmarkAnimRefs.londonEyeWheel.rotation.z += deltaSec * 0.08;
          landmarkAnimRefs.londonEyeWheel.rotation.x = 0;
        } else {
          // London Eye permanece 100% imóvel durante todo o show (inclusive de 00:00:48 a 00:02:00)
          landmarkAnimRefs.londonEyeWheel.rotation.x = 0;
        }
      }
      if (landmarkAnimRefs.londonEyePodsGroup) {
        landmarkAnimRefs.londonEyePodsGroup.visible = showStopWindow;
      }
      _eyeStrikePulse = Math.max(0, _eyeStrikePulse - deltaSec * 2.2);
      if (landmarkAnimRefs.londonEyeRimShowMat && landmarkAnimRefs.londonEyePodShowMat && landmarkAnimRefs.londonEyeSpokeShowMat) {
        if (showStopWindow) {
          let rimHex = 0x2563eb;
          let podHex = 0x38bdf8;
          const yr = localCivilDate ? localCivilDate.getUTCFullYear() : 2023;
          const isPost2022 = yr >= 2023;
          const is2010to2020 = yr >= 2011 && yr <= 2020;

          if (isMidnightShow) {
            if (totalSec >= 120 && totalSec < 240) {
              // Verde Amarelo era
              rimHex = 0x22c55e;
              podHex = 0xfacc15;
            } else if (totalSec >= 360 && totalSec < 480) {
              // Momento Feminino (Rosa)
              rimHex = 0xec4899;
              podHex = 0xf43f5e;
            } else if (totalSec >= 600 && totalSec < 630) {
              // Momento Paz (Prata e Ouro)
              rimHex = 0xe2e8f0;
              podHex = 0xfbbf24;
            } else if (totalSec >= 480 && totalSec < 600) {
              // Momento Gay (Rainbow)
              const hue = (elapsedSec * 0.35) % 1;
              landmarkAnimRefs.londonEyeRimShowMat.emissive.setHSL(hue, 0.95, 0.55);
              landmarkAnimRefs.londonEyePodShowMat.emissive.setHSL((hue + 0.25) % 1, 0.95, 0.55);
              landmarkAnimRefs.londonEyeSpokeShowMat.emissive.setHSL((hue + 0.5) % 1, 0.85, 0.5);
              rimHex = -1;
            } else {
              const hue = (elapsedSec * 0.24) % 1;
              landmarkAnimRefs.londonEyeRimShowMat.emissive.setHSL(hue, 0.92, 0.52);
              landmarkAnimRefs.londonEyePodShowMat.emissive.setHSL((hue + 0.18) % 1, 0.95, 0.55);
              landmarkAnimRefs.londonEyeSpokeShowMat.emissive.setHSL((hue + 0.5) % 1, 0.85, 0.5);
              rimHex = -1;
            }
          } else {
            // Contagem regressiva refinada
            if (isPost2022) {
              if (hour >= 21 && hour < 23) {
                const step30 = Math.floor((sec + minute * 60) / 30) % 3;
                rimHex = step30 === 0 ? 0x2563eb : step30 === 1 ? 0x22c55e : 0xfacc15;
                podHex = step30 === 0 ? 0x38bdf8 : step30 === 1 ? 0x4ade80 : 0xfde047;
              } else if (hour === 23 && minute >= 55 && minute < 59) {
                rimHex = 0x0284c7;
                podHex = 0x38bdf8;
              } else if (hour === 23 && minute === 59 && sec < 15) {
                const pal = Math.floor(sec / 5) % 3;
                rimHex = pal === 0 ? 0x38bdf8 : pal === 1 ? 0xef4444 : 0xffffff;
                podHex = pal === 0 ? 0x0284c7 : pal === 1 ? 0xdc2626 : 0xf8fafc;
              } else if (hour === 23 && minute === 59 && sec >= 15 && sec < 26) {
                rimHex = 0xa855f7;
                podHex = 0xfacc15;
              } else if (hour === 23 && minute === 59 && sec >= 26 && sec < 50) {
                rimHex = 0x9333ea;
                podHex = 0xc084fc;
              } else if (hour === 23 && minute === 59 && sec >= 50) {
                const flash = sec % 2 === 0;
                rimHex = flash ? 0xef4444 : 0x38bdf8;
                podHex = flash ? 0xffffff : 0xfacc15;
              } else {
                const hue = (elapsedSec * 0.15) % 1;
                landmarkAnimRefs.londonEyeRimShowMat.emissive.setHSL(hue, 0.85, 0.5);
                rimHex = -1;
              }
            } else if (is2010to2020) {
              if (hour === 23 && minute >= 57 && minute < 59) {
                const darkVar = Math.sin(elapsedSec * 3) > 0;
                rimHex = darkVar ? 0x991b1b : 0x0f172a;
                podHex = darkVar ? 0xef4444 : 0x1e293b;
              } else if (hour === 23 && minute === 59 && sec >= 50) {
                const flash = sec % 2 === 0;
                rimHex = flash ? 0xffffff : 0xef4444;
                podHex = flash ? 0xfacc15 : 0x38bdf8;
              } else {
                const hue = (elapsedSec * 0.2) % 1;
                landmarkAnimRefs.londonEyeRimShowMat.emissive.setHSL(hue, 0.9, 0.5);
                rimHex = -1;
              }
            }
          }
          if (rimHex !== -1) {
            landmarkAnimRefs.londonEyeRimShowMat.emissive.setHex(rimHex);
            landmarkAnimRefs.londonEyePodShowMat.emissive.setHex(podHex);
            landmarkAnimRefs.londonEyeSpokeShowMat.emissive.setHex(rimHex);
          }
          landmarkAnimRefs.londonEyeRimShowMat.emissiveIntensity = (isMidnightShow ? 1.65 : 1.15) + _eyeStrikePulse * 1.4;
          landmarkAnimRefs.londonEyePodShowMat.emissiveIntensity = (isMidnightShow ? 1.85 : 1.25) + _eyeStrikePulse * 1.5;
          landmarkAnimRefs.londonEyeSpokeShowMat.emissiveIntensity = (isMidnightShow ? 1.05 : 0.45) + _eyeStrikePulse * 1.1;
        } else {
          landmarkAnimRefs.londonEyeRimShowMat.emissive.setHex(0x2563eb);
          landmarkAnimRefs.londonEyeRimShowMat.emissiveIntensity = polesOn ? 0.55 : 0.12;
          landmarkAnimRefs.londonEyePodShowMat.emissive.setHex(0x38bdf8);
          landmarkAnimRefs.londonEyePodShowMat.emissiveIntensity = polesOn ? 0.95 : 0.35;
          landmarkAnimRefs.londonEyeSpokeShowMat.emissive.setHex(0x0ea5e9);
          landmarkAnimRefs.londonEyeSpokeShowMat.emissiveIntensity = polesOn ? 0.22 : 0.04;
        }
      }

      let crowdFactor = 0;
      if (month === 11 && day === 31) {
        if (hour >= 23 || (hour === 22 && minute >= 30)) {
          crowdFactor = 1.0;
        } else if (hour >= 21) {
          crowdFactor = 0.65;
        }
      } else if (month === 0 && day === 1) {
        if (hour <= 1) {
          crowdFactor = 1.0;
        } else if (hour < 7) {
          crowdFactor = 0.2;
        } else if (hour >= 10 && hour < 14) {
          crowdFactor = 0.0;
        } else if (hour >= 14) {
          crowdFactor = 0.5;
        } else {
          crowdFactor = 0.2;
        }
      }
      if (rearCrowdTorsoInst && rearCrowdHeadInst) {
        rearCrowdTorsoInst.visible = crowdFactor > 0.05;
        rearCrowdHeadInst.visible = crowdFactor > 0.05;
      }

      // Keep NW rooftop broadcast camera aimed steadily toward London Eye hub
      if (landmarkAnimRefs.bigBenRoofCamRig && landmarkAnimRefs.londonEyeHubAnchor) {
        landmarkAnimRefs.londonEyeHubAnchor.getWorldPosition(_roofCamScratchTarget);
        landmarkAnimRefs.bigBenRoofCamRig.lookAt(_roofCamScratchTarget);
      }

      // Animate crowded SE spectator strip behind Big Ben
      if (rearCrowdTorsoInst && rearCrowdHeadInst && rearCrowdSpecs.length > 0) {
        const excitement = showStopWindow || seasonalState?.fireworksActive ? 1.0 : 0.32;
        for (let i = 0; i < rearCrowdSpecs.length; i++) {
          const sp = rearCrowdSpecs[i];
          const bounce = Math.max(0, Math.sin(elapsedSec * (3.2 + excitement * 4.5) + sp.phase)) * (0.04 + excitement * 0.14);
          _crowdDummy.position.set(sp.x, sp.y + 0.68 * sp.heightScale + bounce, sp.z);
          _crowdDummy.rotation.set(0, sp.yaw + Math.sin(elapsedSec * 1.4 + sp.phase) * 0.14, 0);
          _crowdDummy.scale.set(sp.heightScale, sp.heightScale, sp.heightScale);
          _crowdDummy.updateMatrix();
          rearCrowdTorsoInst.setMatrixAt(i, _crowdDummy.matrix);

          _crowdDummy.position.set(sp.x, sp.y + 1.32 * sp.heightScale + bounce * 1.12, sp.z);
          _crowdDummy.rotation.set(0, sp.yaw, 0);
          _crowdDummy.scale.set(sp.heightScale, sp.heightScale, sp.heightScale);
          _crowdDummy.updateMatrix();
          rearCrowdHeadInst.setMatrixAt(i, _crowdDummy.matrix);
        }
        rearCrowdTorsoInst.instanceMatrix.needsUpdate = true;
        rearCrowdHeadInst.instanceMatrix.needsUpdate = true;
      }

      // Big Ben (Elizabeth Tower) 4 Clock Faces + 2017–2022 Historical Renovation Visuals
      const renovation =
        bigBenChime?.renovation ??
        evaluateBigBenRenovationState(localCivilDate ?? new Date(), bigBenProtocol);
      const telao4State =
        bigBenChime?.telao4 ?? evaluateTelao4RelogiosState(localCivilDate ?? new Date());
      if (landmarkAnimRefs.bigBenQuadCamGroup) {
        landmarkAnimRefs.bigBenQuadCamGroup.visible = telao4State.visibleInRoom;
      }

      if (landmarkAnimRefs.bigBenFaces && landmarkAnimRefs.bigBenFaces.length > 0) {
        const baseMs = localCivilDate ? localCivilDate.getTime() : Date.now();
        const shiftMs = (bigBenProtocol?.appliedShiftMinutes ?? 0) * 60_000;
        const errMs = (postTransitionErrorMin ?? 0) * 60_000;

        for (let i = 0; i < landmarkAnimRefs.bigBenFaces.length; i++) {
          const face = landmarkAnimRefs.bigBenFaces[i];
          const isPrussian = renovation.facePrussianBlue[i] ?? true;
          const targetDialMat = isPrussian ? face.prussianDialMat : face.blackDialMat;
          if (face.dialMesh.material !== targetDialMat) {
            face.dialMesh.material = targetDialMat;
          }
          const targetBezelMat = isPrussian
            ? landmarkAnimRefs.bigBenGoldBezelMat
            : landmarkAnimRefs.bigBenBlackBezelMat;
          if (targetBezelMat && face.bezelMesh.material !== targetBezelMat) {
            face.bezelMesh.material = targetBezelMat;
          }
          const targetHandMat = isPrussian
            ? landmarkAnimRefs.bigBenPrussianHandMat
            : landmarkAnimRefs.bigBenBlackHandMat;
          if (targetHandMat) {
            for (let hIdx = 0; hIdx < face.handMeshes.length; hIdx++) {
              if (face.handMeshes[hIdx].material !== targetHandMat) {
                face.handMeshes[hIdx].material = targetHandMat;
              }
            }
          }

          let hh12 = 0;
          let mm = 0;
          let ss = 0;
          const isFaceFrozen = renovation.faceHandsFrozen[i] ?? renovation.handsFrozen;
          const frozenCivilMs = renovation.faceHandsCivilMs[i] ?? renovation.handsFrozenCivilMs;
          if (isFaceFrozen) {
            if (frozenCivilMs && frozenCivilMs > 0) {
              _bigBenDialDate.setTime(frozenCivilMs);
              hh12 = _bigBenDialDate.getUTCHours() % 12;
              mm = _bigBenDialDate.getUTCMinutes();
              ss = _bigBenDialDate.getUTCSeconds() + _bigBenDialDate.getUTCMilliseconds() / 1000;
            } else {
              // Fixed strictly at 00:00 while face is covered outside exceptions
              hh12 = 0;
              mm = 0;
              ss = 0;
            }
          } else {
            _bigBenDialDate.setTime(baseMs + shiftMs + errMs);
            hh12 = _bigBenDialDate.getUTCHours() % 12;
            mm = _bigBenDialDate.getUTCMinutes();
            ss = _bigBenDialDate.getUTCSeconds() + _bigBenDialDate.getUTCMilliseconds() / 1000;
          }

          const hourAngle = ((hh12 + mm / 60 + ss / 3600) / 12) * Math.PI * 2;
          const minAngle = ((mm + ss / 60) / 60) * Math.PI * 2;
          face.hourPivot.rotation.z = -hourAngle;
          face.minutePivot.rotation.z = -minAngle;
        }
      }

      // Roof cast-iron damage inspection tint vs restored iron + St. George Cross shields
      if (landmarkAnimRefs.bigBenSpireMat) {
        landmarkAnimRefs.bigBenSpireMat.color.setHex(
          renovation.damageInspectionActive ? 0x5c4738 : 0x263140
        );
      }
      if (landmarkAnimRefs.bigBenStGeorgeWhiteMat && landmarkAnimRefs.bigBenStGeorgeRedMat) {
        landmarkAnimRefs.bigBenStGeorgeWhiteMat.color.setHex(
          renovation.stGeorgeShieldsRestored ? 0xf8fafc : 0xa8a29e
        );
        landmarkAnimRefs.bigBenStGeorgeRedMat.color.setHex(
          renovation.stGeorgeShieldsRestored ? 0xdc2626 : 0x7f1d1d
        );
      }

      // 96m Renovation Scaffolding & Removable Per-Face Front-of-Dial Panels (-50m phase & -50m..-20m DST curtain)
      const scProg = renovation.scaffoldingProgress;
      const hasPhaseCurtain =
        renovation.phaseTransitionCoveringActive && renovation.phaseTransitionCoverFactor > 0.005;
      const hasDstCurtain =
        renovation.dstTransitionRenovationActive && renovation.dstPanelCoverFactor > 0.005;
      if (landmarkAnimRefs.bigBenScaffoldGroup) {
        landmarkAnimRefs.bigBenScaffoldGroup.visible =
          scProg > 0.005 || hasPhaseCurtain || hasDstCurtain;
        if (scProg > 0.005 || hasPhaseCurtain || hasDstCurtain) {
          if (landmarkAnimRefs.bigBenScaffoldTiers) {
            for (let i = 0; i < landmarkAnimRefs.bigBenScaffoldTiers.length; i++) {
              const tier = landmarkAnimRefs.bigBenScaffoldTiers[i];
              tier.group.visible = scProg >= tier.threshold;
            }
          }
          if (landmarkAnimRefs.bigBenClockCornerScaffolds) {
            landmarkAnimRefs.bigBenClockCornerScaffolds.visible =
              scProg >= 0.62 || hasPhaseCurtain || hasDstCurtain;
          }
          if (landmarkAnimRefs.bigBenClockFaceScaffolds) {
            for (let i = 0; i < landmarkAnimRefs.bigBenClockFaceScaffolds.length; i++) {
              const panel = landmarkAnimRefs.bigBenClockFaceScaffolds[i];
              if (
                renovation.phaseTransitionCoveringActive &&
                renovation.phaseTransitionAffectedFaces[i]
              ) {
                const factor = renovation.phaseTransitionCoverFactor;
                if (factor > 0.005) {
                  panel.visible = true;
                  panel.scale.set(1, factor, 1);
                  panel.position.y = 66.9 - (1 - factor) * 5.0;
                } else {
                  panel.visible = false;
                  panel.scale.set(1, 1, 1);
                  panel.position.y = 66.9;
                }
              } else if (
                renovation.dstTransitionRenovationActive &&
                renovation.dstAffectedFaces[i]
              ) {
                const factor = renovation.dstPanelCoverFactor;
                if (factor > 0.005) {
                  panel.visible = true;
                  panel.scale.set(1, factor, 1);
                  panel.position.y = 66.9 - (1 - factor) * 5.0;
                } else {
                  panel.visible = false;
                  panel.scale.set(1, 1, 1);
                  panel.position.y = 66.9;
                }
              } else {
                panel.scale.set(1, 1, 1);
                panel.position.y = 66.9;
                panel.visible = scProg >= 0.62 && !renovation.dialScaffoldOpen[i];
              }
            }
          }
          if (landmarkAnimRefs.bigBenBelfrySpireScaffold) {
            landmarkAnimRefs.bigBenBelfrySpireScaffold.visible = scProg >= 0.78;
          }
        }
      }

      // Exterior Renovation Workers (hidden during Covid-19 lockdown pause & on uncovered dial faces)
      if (landmarkAnimRefs.bigBenExtWorkersGroup && landmarkAnimRefs.bigBenExtWorkerRigs) {
        const showWorkers = renovation.workersActive && scProg > 0.1;
        landmarkAnimRefs.bigBenExtWorkersGroup.visible = showWorkers;
        if (showWorkers) {
          for (let i = 0; i < landmarkAnimRefs.bigBenExtWorkerRigs.length; i++) {
            const w = landmarkAnimRefs.bigBenExtWorkerRigs[i];
            const dialOk =
              w.dialIdx === undefined || !renovation.dialScaffoldOpen[w.dialIdx];
            w.group.visible = scProg >= w.minProgress && dialOk;
            if (w.group.visible) {
              w.group.position.y = w.baseY + Math.abs(Math.sin(elapsedSec * 2.4 + w.phase)) * 0.06;
            }
          }
        }
      }

      const bigBenNightAtMinus45 = solarAltitudeDeg <= -4.5;
      const classicLightsBlocked = Boolean(bigBenProtocol?.lightsOff);
      const anyBigBenLightsAllowed = !classicLightsBlocked && renovation.towerLightsAllowed;
      const bigBenFloodRatio = bigBenNightAtMinus45
        ? Math.min(1, (-4.5 - solarAltitudeDeg) / 2.8 + 0.68)
        : 0;

      if (landmarkAnimRefs.bigBenAyrtonBeaconMat) {
        landmarkAnimRefs.bigBenAyrtonBeaconMat.emissive.setHex(
          renovation.ledLightsActive ? 0xfef08a : 0xf59e0b
        );
        landmarkAnimRefs.bigBenAyrtonBeaconMat.emissiveIntensity = !anyBigBenLightsAllowed
          ? 0
          : bigBenNightAtMinus45 || polesOn
            ? 1.55
            : 0.35;
      }

      // Per-face dial lighting & per-face floodlights: exposed faces remain lit, covered faces stay 100% OFF
      if (landmarkAnimRefs.bigBenFaces) {
        for (let i = 0; i < landmarkAnimRefs.bigBenFaces.length; i++) {
          const face = landmarkAnimRefs.bigBenFaces[i];
          const faceAllowed = !classicLightsBlocked && (renovation.faceLightsAllowed[i] ?? true);

          const applyDialLight = (mat: THREE.MeshStandardMaterial, ledGlow: boolean) => {
            if (!faceAllowed) {
              mat.emissiveIntensity = 0;
              mat.color.setHex(0x4b5563);
            } else {
              mat.color.setHex(0xffffff);
              mat.emissive.setHex(ledGlow ? 0xfff8dc : 0xfde68a);
              mat.emissiveIntensity = bigBenNightAtMinus45
                ? ledGlow
                  ? 1.65
                  : 1.38
                : polesOn
                  ? 1.15
                  : 0.32;
            }
          };
          applyDialLight(face.prussianDialMat, renovation.ledLightsActive);
          applyDialLight(face.blackDialMat, false);

          const rig = landmarkAnimRefs.bigBenFaceFloodRigs?.[i];
          if (rig) {
            const sideSePermitted = !seOnlyWindow || i === 0 || i === 2;
            const sideFloodOn = bigBenNightAtMinus45 && faceAllowed && sideSePermitted;
            rig.spotLight.intensity = sideFloodOn ? 115 * bigBenFloodRatio : 0;
            rig.lensMat.emissiveIntensity = sideFloodOn ? 2.2 * bigBenFloodRatio : 0;
            rig.washMat.opacity = sideFloodOn ? 0.46 * bigBenFloodRatio : 0;
            rig.beamMat.opacity = sideFloodOn ? 0.11 * bigBenFloodRatio : 0;
            for (let oi = 0; oi < rig.overlays.length; oi++) {
              rig.overlays[oi].visible = sideFloodOn;
            }
          }
        }
      }

      if (landmarkAnimRefs.exteriorBelfryLight) {
        landmarkAnimRefs.exteriorBelfryLight.intensity = !anyBigBenLightsAllowed
          ? 0
          : bigBenNightAtMinus45 || polesOn
            ? 38
            : 22;
      }
      if (landmarkAnimRefs.exteriorBelfryGlowMat) {
        landmarkAnimRefs.exteriorBelfryGlowMat.emissiveIntensity = !anyBigBenLightsAllowed
          ? 0
          : bigBenNightAtMinus45 || polesOn
            ? 1.75
            : 0.85;
      }
      if (landmarkAnimRefs.exteriorBelfryRigs && bigBenChime) {
        for (let i = 0; i < landmarkAnimRefs.exteriorBelfryRigs.length; i++) {
          const rig = landmarkAnimRefs.exteriorBelfryRigs[i];
          const pull = bigBenChime.hammerPulls[i] ?? 0.08;
          rig.hammerPivot.rotation.x = pull * (i === 4 ? 0.54 : 0.46);
          const vib = bigBenChime.bellVibrations[i] ?? 0;
          rig.bellMesh.rotation.z =
            vib > 0.05 ? Math.sin(elapsedSec * (i === 4 ? 38 : 64)) * vib * 0.015 : 0;
        }
      }

      if (landmarkAnimRefs.oceanFoamMat) {
        landmarkAnimRefs.oceanFoamMat.opacity = 0.45 + 0.25 * (0.5 + 0.5 * Math.sin(elapsedSec * 1.4));
      }
      for (let i = 0; i < landmarkAnimRefs.landmarkBeaconMats.length; i++) {
        landmarkAnimRefs.landmarkBeaconMats[i].emissiveIntensity = polesOn ? 1.55 : 0.35;
      }

      // Update Living Multi-Modal Traffic & Climate-Dressed Diverse Population (0-120 yrs, Babies, Pregnant 0-9m)
      livingTrafficRig.update(deltaSec, elapsedSec, polesOn, trafficState, climateCtx);

      // Seasonal Festive City Lights (Christmas, New Year, Carnival, Lunar New Year, Junina, Independence, Halloween)
      if (seasonalLightsInst) {
        const active = Boolean(seasonalState?.lightsActive && seasonalState.lightColors.length > 0);
        seasonalLightsInst.visible = active;
        if (active && seasonalState) {
          const palette = seasonalState.lightColors;
          const bright = seasonalState.lightBrightness || 1.0;
          const pattern = seasonalState.lightPattern;
          for (let i = 0; i < seasonalBulbCoords.length; i++) {
            const pt = seasonalBulbCoords[i];
            let colorIdx = i % palette.length;
            let wave = 1.0;
            if (pattern === 'twinkle') {
              wave = 0.35 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(elapsedSec * 4.2 + pt.phase * 3.1), 1.6);
            } else if (pattern === 'chase') {
              const step = Math.floor(elapsedSec * 5.0 + i * 0.45);
              colorIdx = ((step % palette.length) + palette.length) % palette.length;
              wave = 0.55 + 0.65 * Math.max(0, Math.sin(elapsedSec * 8.0 + i * 0.7));
            } else if (pattern === 'pulse') {
              wave = 0.45 + 0.8 * (0.5 + 0.5 * Math.sin(elapsedSec * 3.0 + pt.phase * 0.5));
            }
            seasonalColor.setHex(palette[colorIdx]).multiplyScalar(bright * wave * 1.65);
            seasonalLightsInst.setColorAt(i, seasonalColor);
          }
          if (seasonalLightsInst.instanceColor) {
            seasonalLightsInst.instanceColor.needsUpdate = true;
          }
        }
      }

      // Actor visibility & animated propellers / wheels
      actors.droneGroup.visible = activeVehicleMode === 'drone' || activeVehicleMode === 'walk';
      actors.planeGroup.visible = activeVehicleMode === 'plane';
      actors.carGroup.visible = activeVehicleMode === 'car' || activeVehicleMode === 'walk';

      if (activeVehicleMode === 'drone') {
        const spin = deltaSec * 42;
        for (let i = 0; i < actors.droneRotors.length; i++) {
          actors.droneRotors[i].rotation.y += i % 2 === 0 ? spin : -spin;
        }
      }

      if (activeVehicleMode === 'plane') {
        actors.planePropeller.rotation.z += deltaSec * 48;
      }

      if (activeVehicleMode === 'car') {
        const wheelSpin = carSpeedRatio * deltaSec * 18;
        for (let i = 0; i < actors.carWheelMeshes.length; i++) {
          actors.carWheelMeshes[i].rotation.x += wheelSpin;
        }
      }

      const headlightIntensity = polesOn ? 2.6 : 0.25;
      actors.carHeadlightMats.forEach((m) => {
        m.emissiveIntensity = headlightIntensity;
      });
      actors.carBrakeMat.emissiveIntensity = isBraking ? 2.4 : polesOn ? 0.75 : 0.35;
    },
    dispose: () => {
      disposed = true;
      livingTrafficRig.dispose();
      terrainLoader.dispose();
      terrainRig?.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
