import * as THREE from 'three';
import { BuildingInteriorArchetype, EnterableBuildingTarget, GeoFeatureId } from '../types/solar';
import { createExteriorFireEscapeGroup } from './BuildingInteriorBuilder';
import { CityObstacleBox, CitySceneHandle } from './CitySceneBuilder';
import {
  animateHyperRealisticHuman,
  createHumanGeometryPool,
  createHyperRealisticHumanMesh,
  HumanBehaviorMode,
  humanWalkSpeedFromSeed,
  HyperRealisticHumanActor,
} from './RealisticHumanBuilder';

export interface GeoLocationSceneHandle extends CitySceneHandle {
  featureId: GeoFeatureId;
  spawnPoint: [number, number, number];
  horizonHex: number;
  groundHeightAt: (x: number, z: number) => number;
}

type DwellingStyle =
  | 'beach_tropical'
  | 'overwater_bungalow'
  | 'nordic_fjord'
  | 'mediterranean_villa'
  | 'alpine_chalet'
  | 'stone_highland'
  | 'adobe_desert'
  | 'salt_block'
  | 'polar_dome_igloo'
  | 'permafrost_stilt'
  | 'palafita_river'
  | 'sertao_taipa'
  | 'ranch_estancia'
  | 'yurt_steppe'
  | 'troglodyte_cave'
  | 'geothermal_lodge';

type FloraTheme =
  | 'none'
  | 'palms'
  | 'tropical_dense'
  | 'conifer_alpine'
  | 'taiga_snow'
  | 'araucaria'
  | 'temperate_autumn'
  | 'savanna_acacia'
  | 'cerrado_twisted'
  | 'caatinga_cactus'
  | 'mediterranean_cypress'
  | 'swamp_cypress'
  | 'reeds_marsh'
  | 'tundra_shrubs'
  | 'coastal_scrub';

type WaterMode =
  | 'none'
  | 'ocean_south'
  | 'ocean_surround'
  | 'ocean_west_east'
  | 'strait_center'
  | 'lagoon_ring'
  | 'river_winding'
  | 'stream_creek'
  | 'lake_center'
  | 'lagoon_coastal'
  | 'arctic_sea'
  | 'waterfall_plunge'
  | 'oasis_pool'
  | 'hot_spring_pools'
  | 'grotto_lake'
  | 'cenote_pool'
  | 'wetland_channels';

interface GeoRecipe {
  terrain: string;
  water: WaterMode;
  waterY?: number;
  waterColor: number;
  waterOpacity: number;
  groundPrimary: number;
  groundSecondary: number;
  groundRock: number;
  horizonHex: number;
  dwelling: DwellingStyle;
  flora: FloraTheme;
  floraCount: number;
  rockCount: number;
  hasSnowCaps?: boolean;
  hasLava?: boolean;
  hasIcebergs?: boolean;
  hasGlacier?: boolean;
  hasGeyser?: boolean;
  hasSteam?: boolean;
  hasCaveVault?: boolean;
  hasCenote?: boolean;
  hasWaterfall?: boolean;
  hasCorals?: boolean;
  hasLighthouse?: boolean;
  hasBoats?: boolean;
  hasBridge?: boolean;
  hasYurts?: boolean;
  hasIgloos?: boolean;
  spawnXZ: [number, number];
}

// ============================================================================
// RECIPES FOR ALL 80 EXACT GEOGRAPHIC LANDFORMS
// ============================================================================
const GEO_RECIPES: Record<GeoFeatureId, GeoRecipe> = {
  // 1. Litoral e Oceanos (19)
  praias: {
    terrain: 'beach_slope',
    water: 'ocean_south',
    waterY: -0.2,
    waterColor: 0x0ea5e9,
    waterOpacity: 0.84,
    groundPrimary: 0xf0d69b,
    groundSecondary: 0x629648,
    groundRock: 0x8b7e6d,
    horizonHex: 0x105b87,
    dwelling: 'beach_tropical',
    flora: 'palms',
    floraCount: 42,
    rockCount: 16,
    hasBoats: true,
    spawnXZ: [0, 12],
  },
  falesias: {
    terrain: 'sea_cliff',
    water: 'ocean_south',
    waterY: -10.5,
    waterColor: 0x0284c7,
    waterOpacity: 0.88,
    groundPrimary: 0x689643,
    groundSecondary: 0xc26a43,
    groundRock: 0xa14d2d,
    horizonHex: 0x0e5882,
    dwelling: 'mediterranean_villa',
    flora: 'coastal_scrub',
    floraCount: 38,
    rockCount: 28,
    hasBoats: true,
    spawnXZ: [-4, 15],
  },
  fiordes: {
    terrain: 'fjord_gorge',
    water: 'strait_center',
    waterY: -0.5,
    waterColor: 0x0f3b57,
    waterOpacity: 0.9,
    groundPrimary: 0x3b5c34,
    groundSecondary: 0x475569,
    groundRock: 0x334155,
    horizonHex: 0x1e3547,
    dwelling: 'nordic_fjord',
    flora: 'conifer_alpine',
    floraCount: 64,
    rockCount: 36,
    hasSnowCaps: true,
    hasBoats: true,
    hasWaterfall: true,
    spawnXZ: [-19, 10],
  },
  atois: {
    terrain: 'atoll_ring',
    water: 'lagoon_ring',
    waterY: -0.2,
    waterColor: 0x22d3ee,
    waterOpacity: 0.78,
    groundPrimary: 0xf7e7be,
    groundSecondary: 0x4d9c45,
    groundRock: 0x94a3b8,
    horizonHex: 0x084f7a,
    dwelling: 'overwater_bungalow',
    flora: 'palms',
    floraCount: 46,
    rockCount: 10,
    hasCorals: true,
    hasBoats: true,
    spawnXZ: [20, 6],
  },
  recifes_coral: {
    terrain: 'coral_shelf',
    water: 'ocean_south',
    waterY: 0.0,
    waterColor: 0x06b6d4,
    waterOpacity: 0.62,
    groundPrimary: 0xf5dfb0,
    groundSecondary: 0x549a47,
    groundRock: 0xa8a29e,
    horizonHex: 0x0c5b80,
    dwelling: 'overwater_bungalow',
    flora: 'palms',
    floraCount: 36,
    rockCount: 14,
    hasCorals: true,
    hasBoats: true,
    spawnXZ: [0, 18],
  },
  manguezais: {
    terrain: 'mangrove_flats',
    water: 'wetland_channels',
    waterY: 0.0,
    waterColor: 0x3b4d36,
    waterOpacity: 0.88,
    groundPrimary: 0x3d3528,
    groundSecondary: 0x456b2e,
    groundRock: 0x57534e,
    horizonHex: 0x243b24,
    dwelling: 'palafita_river',
    flora: 'tropical_dense',
    floraCount: 95,
    rockCount: 8,
    hasBoats: true,
    spawnXZ: [-8, 12],
  },
  estuarios: {
    terrain: 'estuary_mouth',
    water: 'ocean_south',
    waterY: -0.25,
    waterColor: 0x2f6c7a,
    waterOpacity: 0.86,
    groundPrimary: 0x869454,
    groundSecondary: 0xd8c390,
    groundRock: 0x64748b,
    horizonHex: 0x1b4d63,
    dwelling: 'beach_tropical',
    flora: 'reeds_marsh',
    floraCount: 48,
    rockCount: 18,
    hasBoats: true,
    spawnXZ: [-19, 10],
  },
  ilhas: {
    terrain: 'single_island',
    water: 'ocean_surround',
    waterY: -0.3,
    waterColor: 0x0284c7,
    waterOpacity: 0.84,
    groundPrimary: 0x578e3f,
    groundSecondary: 0xf2d99d,
    groundRock: 0x6b7280,
    horizonHex: 0x0b4f78,
    dwelling: 'beach_tropical',
    flora: 'palms',
    floraCount: 44,
    rockCount: 22,
    hasLighthouse: true,
    hasBoats: true,
    spawnXZ: [12, 14],
  },
  arquipelagos: {
    terrain: 'archipelago_islands',
    water: 'ocean_surround',
    waterY: -0.3,
    waterColor: 0x0369a1,
    waterOpacity: 0.85,
    groundPrimary: 0x5b8f42,
    groundSecondary: 0xeed49c,
    groundRock: 0x64748b,
    horizonHex: 0x0a496e,
    dwelling: 'mediterranean_villa',
    flora: 'coastal_scrub',
    floraCount: 48,
    rockCount: 26,
    hasBoats: true,
    hasBridge: true,
    spawnXZ: [-14, 10],
  },
  peninsulas: {
    terrain: 'peninsula_tongue',
    water: 'ocean_surround',
    waterY: -0.3,
    waterColor: 0x0284c7,
    waterOpacity: 0.85,
    groundPrimary: 0x628c45,
    groundSecondary: 0xe6cb92,
    groundRock: 0x6b7280,
    horizonHex: 0x0c4f75,
    dwelling: 'mediterranean_villa',
    flora: 'mediterranean_cypress',
    floraCount: 40,
    rockCount: 24,
    hasLighthouse: true,
    hasBoats: true,
    spawnXZ: [0, 18],
  },
  cabos: {
    terrain: 'cape_headland',
    water: 'ocean_surround',
    waterY: -3.5,
    waterColor: 0x0e4f78,
    waterOpacity: 0.88,
    groundPrimary: 0x5c7d42,
    groundSecondary: 0x736c62,
    groundRock: 0x57534e,
    horizonHex: 0x0c3e5e,
    dwelling: 'stone_highland',
    flora: 'coastal_scrub',
    floraCount: 30,
    rockCount: 36,
    hasLighthouse: true,
    hasBoats: true,
    spawnXZ: [0, 18],
  },
  baias: {
    terrain: 'bay_arc',
    water: 'ocean_south',
    waterY: -0.2,
    waterColor: 0x0ea5e9,
    waterOpacity: 0.83,
    groundPrimary: 0x4d873b,
    groundSecondary: 0xedd59b,
    groundRock: 0x5c5b58,
    horizonHex: 0x10557a,
    dwelling: 'beach_tropical',
    flora: 'tropical_dense',
    floraCount: 55,
    rockCount: 22,
    hasBoats: true,
    spawnXZ: [-18, 16],
  },
  enseadas: {
    terrain: 'cove_pocket',
    water: 'ocean_south',
    waterY: -0.2,
    waterColor: 0x06b6d4,
    waterOpacity: 0.8,
    groundPrimary: 0x578c43,
    groundSecondary: 0xf4dca4,
    groundRock: 0x6b6862,
    horizonHex: 0x0f5678,
    dwelling: 'beach_tropical',
    flora: 'palms',
    floraCount: 36,
    rockCount: 30,
    hasBoats: true,
    spawnXZ: [0, 16],
  },
  golfos: {
    terrain: 'gulf_wide',
    water: 'ocean_south',
    waterY: -0.25,
    waterColor: 0x0284c7,
    waterOpacity: 0.85,
    groundPrimary: 0x6b9149,
    groundSecondary: 0xe6cf98,
    groundRock: 0x78716c,
    horizonHex: 0x0e4f78,
    dwelling: 'mediterranean_villa',
    flora: 'mediterranean_cypress',
    floraCount: 40,
    rockCount: 18,
    hasBoats: true,
    spawnXZ: [0, 22],
  },
  restingas: {
    terrain: 'restinga_spit',
    water: 'lagoon_coastal',
    waterY: -0.2,
    waterColor: 0x0891b2,
    waterOpacity: 0.84,
    groundPrimary: 0xedd59e,
    groundSecondary: 0x608a47,
    groundRock: 0x9ca3af,
    horizonHex: 0x135473,
    dwelling: 'beach_tropical',
    flora: 'coastal_scrub',
    floraCount: 52,
    rockCount: 10,
    hasBoats: true,
    spawnXZ: [0, 2],
  },
  lagoas_costeiras: {
    terrain: 'coastal_lagoon',
    water: 'lake_center',
    waterY: -0.2,
    waterColor: 0x14b8a6,
    waterOpacity: 0.82,
    groundPrimary: 0x649448,
    groundSecondary: 0xecd7a2,
    groundRock: 0x78716c,
    horizonHex: 0x185769,
    dwelling: 'beach_tropical',
    flora: 'palms',
    floraCount: 40,
    rockCount: 14,
    hasBoats: true,
    spawnXZ: [-22, 12],
  },
  istmos: {
    terrain: 'isthmus_strip',
    water: 'ocean_west_east',
    waterY: -0.3,
    waterColor: 0x0284c7,
    waterOpacity: 0.85,
    groundPrimary: 0x5c8c42,
    groundSecondary: 0xedd39c,
    groundRock: 0x6b7280,
    horizonHex: 0x0c4c70,
    dwelling: 'beach_tropical',
    flora: 'palms',
    floraCount: 38,
    rockCount: 16,
    hasBoats: true,
    spawnXZ: [0, 4],
  },
  estreitos: {
    terrain: 'strait_banks',
    water: 'strait_center',
    waterY: -0.4,
    waterColor: 0x0f4c75,
    waterOpacity: 0.88,
    groundPrimary: 0x587d45,
    groundSecondary: 0x68655e,
    groundRock: 0x57534e,
    horizonHex: 0x123e5c,
    dwelling: 'stone_highland',
    flora: 'mediterranean_cypress',
    floraCount: 44,
    rockCount: 30,
    hasLighthouse: true,
    hasBoats: true,
    spawnXZ: [-20, 8],
  },
  dunas_costeiras: {
    terrain: 'coastal_dunes',
    water: 'lagoon_coastal',
    waterY: -0.6,
    waterColor: 0x06b6d4,
    waterOpacity: 0.8,
    groundPrimary: 0xf7ebd2,
    groundSecondary: 0xe3cf9f,
    groundRock: 0xc2ab7e,
    horizonHex: 0xd9c28f,
    dwelling: 'sertao_taipa',
    flora: 'palms',
    floraCount: 22,
    rockCount: 6,
    spawnXZ: [-16, 16],
  },

  // 2. Relevo Alto e Rochoso (16)
  montanhas: {
    terrain: 'alpine_mountain',
    water: 'stream_creek',
    waterY: -0.4,
    waterColor: 0x38bdf8,
    waterOpacity: 0.82,
    groundPrimary: 0x4b7a38,
    groundSecondary: 0x64748b,
    groundRock: 0x475569,
    horizonHex: 0x334738,
    dwelling: 'alpine_chalet',
    flora: 'conifer_alpine',
    floraCount: 72,
    rockCount: 34,
    hasSnowCaps: true,
    spawnXZ: [-6, 14],
  },
  cordilheiras: {
    terrain: 'mountain_range',
    water: 'stream_creek',
    waterY: -0.3,
    waterColor: 0x38bdf8,
    waterOpacity: 0.84,
    groundPrimary: 0x576b44,
    groundSecondary: 0x5b6573,
    groundRock: 0x3f4754,
    horizonHex: 0x394554,
    dwelling: 'stone_highland',
    flora: 'conifer_alpine',
    floraCount: 54,
    rockCount: 42,
    hasSnowCaps: true,
    spawnXZ: [0, 15],
  },
  picos: {
    terrain: 'sharp_peak',
    water: 'none',
    waterY: -5,
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0x4d6b3b,
    groundSecondary: 0x64748b,
    groundRock: 0x3e4756,
    horizonHex: 0x384452,
    dwelling: 'alpine_chalet',
    flora: 'conifer_alpine',
    floraCount: 48,
    rockCount: 44,
    hasSnowCaps: true,
    spawnXZ: [6, 18],
  },
  colinas: {
    terrain: 'rolling_hills',
    water: 'none',
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0x5d8f3c,
    groundSecondary: 0x859947,
    groundRock: 0x78716c,
    horizonHex: 0x40632c,
    dwelling: 'mediterranean_villa',
    flora: 'mediterranean_cypress',
    floraCount: 52,
    rockCount: 16,
    spawnXZ: [-4, 14],
  },
  morros: {
    terrain: 'granite_morro',
    water: 'ocean_south',
    waterY: -0.4,
    waterColor: 0x0284c7,
    waterOpacity: 0.85,
    groundPrimary: 0x487d39,
    groundSecondary: 0x7a7671,
    groundRock: 0x5c5852,
    horizonHex: 0x1d4d5e,
    dwelling: 'beach_tropical',
    flora: 'tropical_dense',
    floraCount: 58,
    rockCount: 30,
    spawnXZ: [-12, 16],
  },
  serras: {
    terrain: 'serra_ridges',
    water: 'stream_creek',
    waterY: -0.4,
    waterColor: 0x0ea5e9,
    waterOpacity: 0.82,
    groundPrimary: 0x3d7335,
    groundSecondary: 0x576b48,
    groundRock: 0x52525b,
    horizonHex: 0x2c4f31,
    dwelling: 'alpine_chalet',
    flora: 'araucaria',
    floraCount: 74,
    rockCount: 28,
    spawnXZ: [-6, 15],
  },
  vulcoes: {
    terrain: 'volcano_cone',
    water: 'none',
    waterY: -5,
    waterColor: 0xf97316,
    waterOpacity: 0.9,
    groundPrimary: 0x464840,
    groundSecondary: 0x33302e,
    groundRock: 0x272524,
    horizonHex: 0x33302c,
    dwelling: 'stone_highland',
    flora: 'coastal_scrub',
    floraCount: 28,
    rockCount: 44,
    hasLava: true,
    hasSteam: true,
    spawnXZ: [14, 22],
  },
  caldeiras_vulcanicas: {
    terrain: 'volcanic_caldera',
    water: 'lake_center',
    waterY: 1.5,
    waterColor: 0x0d9488,
    waterOpacity: 0.9,
    groundPrimary: 0x4f6845,
    groundSecondary: 0x3d3a36,
    groundRock: 0x2c2927,
    horizonHex: 0x37473b,
    dwelling: 'mediterranean_villa',
    flora: 'coastal_scrub',
    floraCount: 32,
    rockCount: 36,
    hasSteam: true,
    spawnXZ: [0, 26],
  },
  planaltos: {
    terrain: 'plateau_high',
    water: 'none',
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0x878d4a,
    groundSecondary: 0xa1764a,
    groundRock: 0x736252,
    horizonHex: 0x6e6840,
    dwelling: 'ranch_estancia',
    flora: 'cerrado_twisted',
    floraCount: 36,
    rockCount: 24,
    spawnXZ: [0, 12],
  },
  chapadas: {
    terrain: 'chapada_cliff',
    water: 'waterfall_plunge',
    waterY: -0.4,
    waterColor: 0x0891b2,
    waterOpacity: 0.85,
    groundPrimary: 0x62803e,
    groundSecondary: 0xb35c37,
    groundRock: 0x8c3f23,
    horizonHex: 0x6e4b34,
    dwelling: 'stone_highland',
    flora: 'cerrado_twisted',
    floraCount: 44,
    rockCount: 32,
    hasWaterfall: true,
    spawnXZ: [-12, 16],
  },
  mesas_tepuis: {
    terrain: 'mesa_tepui',
    water: 'waterfall_plunge',
    waterY: -0.4,
    waterColor: 0x06b6d4,
    waterOpacity: 0.82,
    groundPrimary: 0x718c42,
    groundSecondary: 0x8f4e35,
    groundRock: 0x5c372a,
    horizonHex: 0x4b5c34,
    dwelling: 'palafita_river',
    flora: 'savanna_acacia',
    floraCount: 42,
    rockCount: 34,
    hasWaterfall: true,
    spawnXZ: [-10, 20],
  },
  canions: {
    terrain: 'grand_canyon',
    water: 'river_winding',
    waterY: -10.5,
    waterColor: 0x0e7490,
    waterOpacity: 0.88,
    groundPrimary: 0xc2653a,
    groundSecondary: 0x9c4527,
    groundRock: 0x7c341d,
    horizonHex: 0x8f4a2b,
    dwelling: 'adobe_desert',
    flora: 'caatinga_cactus',
    floraCount: 28,
    rockCount: 38,
    spawnXZ: [-22, 12],
  },
  desfiladeiros: {
    terrain: 'narrow_gorge',
    water: 'stream_creek',
    waterY: -1.8,
    waterColor: 0x0284c7,
    waterOpacity: 0.86,
    groundPrimary: 0x545d4c,
    groundSecondary: 0x52525b,
    groundRock: 0x3f3f46,
    horizonHex: 0x3b4047,
    dwelling: 'stone_highland',
    flora: 'conifer_alpine',
    floraCount: 40,
    rockCount: 42,
    hasBridge: true,
    spawnXZ: [0, 14],
  },
  ravinas: {
    terrain: 'erosion_ravine',
    water: 'none',
    waterColor: 0x854d0e,
    waterOpacity: 0.8,
    groundPrimary: 0xa67044,
    groundSecondary: 0x85522d,
    groundRock: 0x6b472b,
    horizonHex: 0x7c5334,
    dwelling: 'sertao_taipa',
    flora: 'caatinga_cactus',
    floraCount: 26,
    rockCount: 34,
    spawnXZ: [-18, 12],
  },
  penhascos: {
    terrain: 'sheer_cliff',
    water: 'ocean_south',
    waterY: -12.0,
    waterColor: 0x0f4c75,
    waterOpacity: 0.88,
    groundPrimary: 0x597d41,
    groundSecondary: 0x68655e,
    groundRock: 0x4b4944,
    horizonHex: 0x16415c,
    dwelling: 'nordic_fjord',
    flora: 'conifer_alpine',
    floraCount: 38,
    rockCount: 32,
    spawnXZ: [-4, 14],
  },
  escarpas: {
    terrain: 'escarpment_step',
    water: 'none',
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0x53823c,
    groundSecondary: 0x73634c,
    groundRock: 0x5e5344,
    horizonHex: 0x3b5931,
    dwelling: 'ranch_estancia',
    flora: 'araucaria',
    floraCount: 54,
    rockCount: 30,
    spawnXZ: [0, -14],
  },

  // 3. Relevo Baixo e Plano (5)
  planicies: {
    terrain: 'flat_plain',
    water: 'river_winding',
    waterY: -0.35,
    waterColor: 0x0ea5e9,
    waterOpacity: 0.84,
    groundPrimary: 0x649642,
    groundSecondary: 0x7da34c,
    groundRock: 0x78716c,
    horizonHex: 0x456b32,
    dwelling: 'ranch_estancia',
    flora: 'temperate_autumn',
    floraCount: 34,
    rockCount: 8,
    hasBridge: true,
    spawnXZ: [-12, 10],
  },
  vales: {
    terrain: 'green_valley',
    water: 'river_winding',
    waterY: -0.35,
    waterColor: 0x0284c7,
    waterOpacity: 0.85,
    groundPrimary: 0x558a3c,
    groundSecondary: 0x749949,
    groundRock: 0x64748b,
    horizonHex: 0x3b6330,
    dwelling: 'alpine_chalet',
    flora: 'temperate_autumn',
    floraCount: 58,
    rockCount: 18,
    hasBridge: true,
    spawnXZ: [-10, 12],
  },
  depressoes: {
    terrain: 'depression_bowl',
    water: 'none',
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0xb5915b,
    groundSecondary: 0x917347,
    groundRock: 0x6e593b,
    horizonHex: 0x8a6d43,
    dwelling: 'adobe_desert',
    flora: 'caatinga_cactus',
    floraCount: 20,
    rockCount: 28,
    spawnXZ: [-6, 10],
  },
  bacias_sedimentares: {
    terrain: 'sedimentary_terraces',
    water: 'river_winding',
    waterY: -1.4,
    waterColor: 0x2d7a8a,
    waterOpacity: 0.84,
    groundPrimary: 0x948c4f,
    groundSecondary: 0xb08956,
    groundRock: 0x876843,
    horizonHex: 0x6d673d,
    dwelling: 'ranch_estancia',
    flora: 'cerrado_twisted',
    floraCount: 38,
    rockCount: 22,
    spawnXZ: [-14, 12],
  },
  oasis: {
    terrain: 'desert_oasis',
    water: 'oasis_pool',
    waterY: -0.25,
    waterColor: 0x06b6d4,
    waterOpacity: 0.82,
    groundPrimary: 0xe3b868,
    groundSecondary: 0x5e9640,
    groundRock: 0xa17d4f,
    horizonHex: 0xc99c4d,
    dwelling: 'adobe_desert',
    flora: 'palms',
    floraCount: 44,
    rockCount: 12,
    spawnXZ: [12, 12],
  },

  // 4. Florestas e Vegetação (Biomas) (15)
  florestas_tropicais: {
    terrain: 'gentle_forest',
    water: 'stream_creek',
    waterY: -0.3,
    waterColor: 0x0891b2,
    waterOpacity: 0.82,
    groundPrimary: 0x336929,
    groundSecondary: 0x487a34,
    groundRock: 0x57534e,
    horizonHex: 0x1e471a,
    dwelling: 'palafita_river',
    flora: 'tropical_dense',
    floraCount: 110,
    rockCount: 14,
    hasBridge: true,
    spawnXZ: [-8, 12],
  },
  florestas_equatoriais: {
    terrain: 'amazon_basin',
    water: 'river_winding',
    waterY: -0.2,
    waterColor: 0x735c3d,
    waterOpacity: 0.9,
    groundPrimary: 0x265c20,
    groundSecondary: 0x386e2a,
    groundRock: 0x4b453a,
    horizonHex: 0x173d15,
    dwelling: 'palafita_river',
    flora: 'tropical_dense',
    floraCount: 130,
    rockCount: 8,
    hasBoats: true,
    spawnXZ: [-12, 10],
  },
  florestas_temperadas: {
    terrain: 'gentle_forest',
    water: 'stream_creek',
    waterY: -0.3,
    waterColor: 0x0ea5e9,
    waterOpacity: 0.82,
    groundPrimary: 0x587a32,
    groundSecondary: 0x7d6534,
    groundRock: 0x64748b,
    horizonHex: 0x3b4d22,
    dwelling: 'alpine_chalet',
    flora: 'temperate_autumn',
    floraCount: 95,
    rockCount: 16,
    hasBridge: true,
    spawnXZ: [-10, 12],
  },
  florestas_boreais: {
    terrain: 'gentle_forest',
    water: 'lake_center',
    waterY: -0.3,
    waterColor: 0x1e5778,
    waterOpacity: 0.86,
    groundPrimary: 0x546949,
    groundSecondary: 0xdbeafe,
    groundRock: 0x475569,
    horizonHex: 0x2e3f33,
    dwelling: 'nordic_fjord',
    flora: 'taiga_snow',
    floraCount: 115,
    rockCount: 20,
    spawnXZ: [-18, 14],
  },
  florestas_araucarias: {
    terrain: 'rolling_hills',
    water: 'stream_creek',
    waterY: -0.3,
    waterColor: 0x0284c7,
    waterOpacity: 0.84,
    groundPrimary: 0x467534,
    groundSecondary: 0x5c8541,
    groundRock: 0x57534e,
    horizonHex: 0x2d4f24,
    dwelling: 'alpine_chalet',
    flora: 'araucaria',
    floraCount: 85,
    rockCount: 16,
    spawnXZ: [-10, 12],
  },
  mata_atlantica: {
    terrain: 'serra_ridges',
    water: 'stream_creek',
    waterY: -0.3,
    waterColor: 0x06b6d4,
    waterOpacity: 0.82,
    groundPrimary: 0x2f6b2c,
    groundSecondary: 0x477d3b,
    groundRock: 0x5c5852,
    horizonHex: 0x1e471e,
    dwelling: 'beach_tropical',
    flora: 'tropical_dense',
    floraCount: 105,
    rockCount: 22,
    spawnXZ: [-10, 14],
  },
  florestas_nubladas: {
    terrain: 'serra_ridges',
    water: 'none',
    waterY: -5,
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0x305e33,
    groundSecondary: 0x4e704c,
    groundRock: 0x475569,
    horizonHex: 0x475e56,
    dwelling: 'geothermal_lodge',
    flora: 'tropical_dense',
    floraCount: 95,
    rockCount: 24,
    hasSteam: true,
    spawnXZ: [-6, 14],
  },
  savanas: {
    terrain: 'flat_plain',
    water: 'oasis_pool',
    waterY: -0.35,
    waterColor: 0x4f7854,
    waterOpacity: 0.86,
    groundPrimary: 0xb59c45,
    groundSecondary: 0x8c7b38,
    groundRock: 0x78654e,
    horizonHex: 0x8f7734,
    dwelling: 'sertao_taipa',
    flora: 'savanna_acacia',
    floraCount: 44,
    rockCount: 16,
    spawnXZ: [-14, 12],
  },
  cerrados: {
    terrain: 'plateau_high',
    water: 'stream_creek',
    waterY: -0.4,
    waterColor: 0x0891b2,
    waterOpacity: 0.82,
    groundPrimary: 0xa68942,
    groundSecondary: 0x995232,
    groundRock: 0x7c462e,
    horizonHex: 0x7d6232,
    dwelling: 'ranch_estancia',
    flora: 'cerrado_twisted',
    floraCount: 60,
    rockCount: 22,
    spawnXZ: [-10, 14],
  },
  estepes: {
    terrain: 'flat_plain',
    water: 'none',
    waterY: -5,
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0xa19956,
    groundSecondary: 0x877e45,
    groundRock: 0x78716c,
    horizonHex: 0x78723e,
    dwelling: 'yurt_steppe',
    flora: 'coastal_scrub',
    floraCount: 22,
    rockCount: 14,
    hasYurts: true,
    spawnXZ: [0, 14],
  },
  pradarias: {
    terrain: 'rolling_hills',
    water: 'none',
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0x7fa13b,
    groundSecondary: 0x9cb347,
    groundRock: 0x78716c,
    horizonHex: 0x5c752b,
    dwelling: 'ranch_estancia',
    flora: 'temperate_autumn',
    floraCount: 24,
    rockCount: 8,
    spawnXZ: [-6, 14],
  },
  pampas: {
    terrain: 'rolling_hills',
    water: 'stream_creek',
    waterY: -0.35,
    waterColor: 0x0284c7,
    waterOpacity: 0.84,
    groundPrimary: 0x629639,
    groundSecondary: 0x76a646,
    groundRock: 0x78716c,
    horizonHex: 0x456e28,
    dwelling: 'ranch_estancia',
    flora: 'coastal_scrub',
    floraCount: 20,
    rockCount: 8,
    spawnXZ: [-10, 14],
  },
  campos_rupestres: {
    terrain: 'rocky_highland',
    water: 'stream_creek',
    waterY: -0.4,
    waterColor: 0x06b6d4,
    waterOpacity: 0.84,
    groundPrimary: 0x878b56,
    groundSecondary: 0xb0a999,
    groundRock: 0x948e82,
    horizonHex: 0x686b47,
    dwelling: 'stone_highland',
    flora: 'cerrado_twisted',
    floraCount: 38,
    rockCount: 46,
    spawnXZ: [-10, 14],
  },
  caatinga: {
    terrain: 'flat_plain',
    water: 'none',
    waterColor: 0x854d0e,
    waterOpacity: 0.8,
    groundPrimary: 0xb88b58,
    groundSecondary: 0x997349,
    groundRock: 0x7d6d5d,
    horizonHex: 0x8f6b43,
    dwelling: 'sertao_taipa',
    flora: 'caatinga_cactus',
    floraCount: 72,
    rockCount: 28,
    spawnXZ: [-8, 12],
  },
  chaparral: {
    terrain: 'rolling_hills',
    water: 'ocean_south',
    waterY: -1.5,
    waterColor: 0x0284c7,
    waterOpacity: 0.85,
    groundPrimary: 0x878c4d,
    groundSecondary: 0xb59a6b,
    groundRock: 0x9e927c,
    horizonHex: 0x2b596b,
    dwelling: 'mediterranean_villa',
    flora: 'mediterranean_cypress',
    floraCount: 54,
    rockCount: 24,
    spawnXZ: [-8, 14],
  },

  // 5. Extremos (Secos e Gelados) (10)
  desertos_areia: {
    terrain: 'sand_dunes',
    water: 'none',
    waterY: -5,
    waterColor: 0x06b6d4,
    waterOpacity: 0.8,
    groundPrimary: 0xe69f4c,
    groundSecondary: 0xc97b32,
    groundRock: 0x9e632b,
    horizonHex: 0xc4823d,
    dwelling: 'adobe_desert',
    flora: 'none',
    floraCount: 0,
    rockCount: 10,
    spawnXZ: [-10, 14],
  },
  desertos_pedregosos: {
    terrain: 'reg_gravel',
    water: 'none',
    waterY: -5,
    waterColor: 0x06b6d4,
    waterOpacity: 0.8,
    groundPrimary: 0x9e7152,
    groundSecondary: 0x7a563d,
    groundRock: 0x5c4130,
    horizonHex: 0x7d5940,
    dwelling: 'adobe_desert',
    flora: 'caatinga_cactus',
    floraCount: 10,
    rockCount: 68,
    spawnXZ: [-8, 12],
  },
  desertos_sal: {
    terrain: 'salt_flat',
    water: 'none',
    waterY: -5,
    waterColor: 0xe0f2fe,
    waterOpacity: 0.7,
    groundPrimary: 0xf1f5f9,
    groundSecondary: 0xdbeafe,
    groundRock: 0xcbd5e1,
    horizonHex: 0xd8e3ed,
    dwelling: 'salt_block',
    flora: 'none',
    floraCount: 0,
    rockCount: 10,
    spawnXZ: [-8, 12],
  },
  desertos_polares: {
    terrain: 'reg_gravel',
    water: 'none',
    waterY: -5,
    waterColor: 0x38bdf8,
    waterOpacity: 0.8,
    groundPrimary: 0x8f99a3,
    groundSecondary: 0xe2e8f0,
    groundRock: 0x475569,
    horizonHex: 0x94a3b8,
    dwelling: 'permafrost_stilt',
    flora: 'none',
    floraCount: 0,
    rockCount: 46,
    hasSnowCaps: true,
    spawnXZ: [-8, 12],
  },
  calotas_polares: {
    terrain: 'ice_sheet',
    water: 'none',
    waterY: -5,
    waterColor: 0xbae6fd,
    waterOpacity: 0.8,
    groundPrimary: 0xf1f5f9,
    groundSecondary: 0xdbeafe,
    groundRock: 0x93c5fd,
    horizonHex: 0xdbe7f3,
    dwelling: 'polar_dome_igloo',
    flora: 'none',
    floraCount: 0,
    rockCount: 0,
    hasIgloos: true,
    spawnXZ: [-8, 14],
  },
  geleiras: {
    terrain: 'glacier_valley',
    water: 'lake_center',
    waterY: -0.3,
    waterColor: 0x38bdf8,
    waterOpacity: 0.85,
    groundPrimary: 0x64748b,
    groundSecondary: 0xe2e8f0,
    groundRock: 0x334155,
    horizonHex: 0x70879e,
    dwelling: 'nordic_fjord',
    flora: 'taiga_snow',
    floraCount: 28,
    rockCount: 34,
    hasGlacier: true,
    hasBoats: true,
    spawnXZ: [-20, 14],
  },
  icebergs: {
    terrain: 'arctic_coast',
    water: 'arctic_sea',
    waterY: -0.2,
    waterColor: 0x0c3454,
    waterOpacity: 0.92,
    groundPrimary: 0xdbeafe,
    groundSecondary: 0x475569,
    groundRock: 0x334155,
    horizonHex: 0x163854,
    dwelling: 'nordic_fjord',
    flora: 'none',
    floraCount: 0,
    rockCount: 22,
    hasIcebergs: true,
    hasBoats: true,
    spawnXZ: [-8, 22],
  },
  campos_gelo: {
    terrain: 'ice_field_nunataks',
    water: 'none',
    waterY: -5,
    waterColor: 0xbae6fd,
    waterOpacity: 0.8,
    groundPrimary: 0xeef6ff,
    groundSecondary: 0xcbd5e1,
    groundRock: 0x334155,
    horizonHex: 0xcbe0f2,
    dwelling: 'polar_dome_igloo',
    flora: 'none',
    floraCount: 0,
    rockCount: 30,
    hasGlacier: true,
    spawnXZ: [-6, 14],
  },
  tundra: {
    terrain: 'tundra_hummocks',
    water: 'stream_creek',
    waterY: -0.35,
    waterColor: 0x1e5c7a,
    waterOpacity: 0.88,
    groundPrimary: 0x6e6943,
    groundSecondary: 0x8f4a32,
    groundRock: 0x64748b,
    horizonHex: 0x5c6654,
    dwelling: 'nordic_fjord',
    flora: 'tundra_shrubs',
    floraCount: 64,
    rockCount: 28,
    hasYurts: true,
    spawnXZ: [-10, 12],
  },
  permafrost: {
    terrain: 'permafrost_polygons',
    water: 'none',
    waterColor: 0x38bdf8,
    waterOpacity: 0.85,
    groundPrimary: 0x7d857b,
    groundSecondary: 0xdce7f2,
    groundRock: 0x475569,
    horizonHex: 0x7c8a96,
    dwelling: 'permafrost_stilt',
    flora: 'taiga_snow',
    floraCount: 34,
    rockCount: 24,
    spawnXZ: [-8, 12],
  },

  // 6. Águas Continentais e Subterrâneas (15)
  rios: {
    terrain: 'river_valley',
    water: 'river_winding',
    waterY: -0.35,
    waterColor: 0x0284c7,
    waterOpacity: 0.84,
    groundPrimary: 0x51873c,
    groundSecondary: 0x739c4b,
    groundRock: 0x64748b,
    horizonHex: 0x335c2a,
    dwelling: 'palafita_river',
    flora: 'tropical_dense',
    floraCount: 66,
    rockCount: 16,
    hasBoats: true,
    hasBridge: true,
    spawnXZ: [-14, 10],
  },
  riachos_corregos: {
    terrain: 'creek_meadow',
    water: 'stream_creek',
    waterY: -0.25,
    waterColor: 0x06b6d4,
    waterOpacity: 0.75,
    groundPrimary: 0x5a913e,
    groundSecondary: 0x79a64c,
    groundRock: 0x78716c,
    horizonHex: 0x3e692c,
    dwelling: 'alpine_chalet',
    flora: 'temperate_autumn',
    floraCount: 64,
    rockCount: 28,
    hasBridge: true,
    spawnXZ: [-10, 10],
  },
  cachoeiras_cataratas: {
    terrain: 'waterfall_cliff',
    water: 'waterfall_plunge',
    waterY: -0.3,
    waterColor: 0x06b6d4,
    waterOpacity: 0.82,
    groundPrimary: 0x38702e,
    groundSecondary: 0x5c5750,
    groundRock: 0x44403c,
    horizonHex: 0x264c22,
    dwelling: 'geothermal_lodge',
    flora: 'tropical_dense',
    floraCount: 74,
    rockCount: 32,
    hasWaterfall: true,
    hasBridge: true,
    spawnXZ: [-10, 18],
  },
  lagos: {
    terrain: 'lake_basin',
    water: 'lake_center',
    waterY: -0.2,
    waterColor: 0x0284c7,
    waterOpacity: 0.84,
    groundPrimary: 0x4b8038,
    groundSecondary: 0x6c9648,
    groundRock: 0x64748b,
    horizonHex: 0x2c5636,
    dwelling: 'alpine_chalet',
    flora: 'conifer_alpine',
    floraCount: 62,
    rockCount: 22,
    hasBoats: true,
    spawnXZ: [-22, 12],
  },
  lagoas: {
    terrain: 'pond_basin',
    water: 'lake_center',
    waterY: -0.25,
    waterColor: 0x0d9488,
    waterOpacity: 0.82,
    groundPrimary: 0x5c8f43,
    groundSecondary: 0x769e50,
    groundRock: 0x78716c,
    horizonHex: 0x3b6334,
    dwelling: 'beach_tropical',
    flora: 'reeds_marsh',
    floraCount: 72,
    rockCount: 14,
    hasBoats: true,
    spawnXZ: [-18, 12],
  },
  deltas: {
    terrain: 'river_delta',
    water: 'wetland_channels',
    waterY: -0.1,
    waterColor: 0x3d7369,
    waterOpacity: 0.86,
    groundPrimary: 0x4d7d38,
    groundSecondary: 0x8c7b56,
    groundRock: 0x64748b,
    horizonHex: 0x2d543c,
    dwelling: 'palafita_river',
    flora: 'palms',
    floraCount: 70,
    rockCount: 6,
    hasBoats: true,
    hasBridge: true,
    spawnXZ: [-12, 12],
  },
  pantanos: {
    terrain: 'swamp_bayou',
    water: 'wetland_channels',
    waterY: 0.0,
    waterColor: 0x31452d,
    waterOpacity: 0.9,
    groundPrimary: 0x354a2b,
    groundSecondary: 0x3d382a,
    groundRock: 0x4b473d,
    horizonHex: 0x20301b,
    dwelling: 'palafita_river',
    flora: 'swamp_cypress',
    floraCount: 84,
    rockCount: 10,
    hasBoats: true,
    hasSteam: true,
    spawnXZ: [-10, 12],
  },
  brejos: {
    terrain: 'marsh_wet',
    water: 'wetland_channels',
    waterY: 0.0,
    waterColor: 0x3f624e,
    waterOpacity: 0.85,
    groundPrimary: 0x4b7338,
    groundSecondary: 0x57523a,
    groundRock: 0x6b6557,
    horizonHex: 0x36522a,
    dwelling: 'palafita_river',
    flora: 'reeds_marsh',
    floraCount: 110,
    rockCount: 8,
    hasBridge: true,
    spawnXZ: [-14, 10],
  },
  turfeiras: {
    terrain: 'peat_moor',
    water: 'wetland_channels',
    waterY: -0.15,
    waterColor: 0x292524,
    waterOpacity: 0.92,
    groundPrimary: 0x574c35,
    groundSecondary: 0x4d6b38,
    groundRock: 0x44403c,
    horizonHex: 0x3b3829,
    dwelling: 'stone_highland',
    flora: 'tundra_shrubs',
    floraCount: 54,
    rockCount: 26,
    spawnXZ: [-12, 12],
  },
  areas_alagadas: {
    terrain: 'pantanal_floodplain',
    water: 'wetland_channels',
    waterY: 0.0,
    waterColor: 0x2e666b,
    waterOpacity: 0.83,
    groundPrimary: 0x5b8f3c,
    groundSecondary: 0x769948,
    groundRock: 0x6b5f4f,
    horizonHex: 0x355e36,
    dwelling: 'ranch_estancia',
    flora: 'cerrado_twisted',
    floraCount: 56,
    rockCount: 8,
    hasBoats: true,
    spawnXZ: [-14, 14],
  },
  cavernas: {
    terrain: 'cavern_cutaway',
    water: 'stream_creek',
    waterY: -0.45,
    waterColor: 0x0e7490,
    waterOpacity: 0.84,
    groundPrimary: 0x5c574f,
    groundSecondary: 0x4a6939,
    groundRock: 0x44403c,
    horizonHex: 0x292724,
    dwelling: 'troglodyte_cave',
    flora: 'temperate_autumn',
    floraCount: 28,
    rockCount: 44,
    hasCaveVault: true,
    spawnXZ: [0, 16],
  },
  grutas: {
    terrain: 'grotto_lake_basin',
    water: 'grotto_lake',
    waterY: -0.5,
    waterColor: 0x06b6d4,
    waterOpacity: 0.86,
    groundPrimary: 0x615d54,
    groundSecondary: 0x4d703b,
    groundRock: 0x57534e,
    horizonHex: 0x2b3636,
    dwelling: 'troglodyte_cave',
    flora: 'tropical_dense',
    floraCount: 34,
    rockCount: 40,
    hasCaveVault: true,
    hasBoats: true,
    spawnXZ: [-8, 16],
  },
  dolinas: {
    terrain: 'sinkhole_cenote',
    water: 'cenote_pool',
    waterY: -6.5,
    waterColor: 0x06b6d4,
    waterOpacity: 0.84,
    groundPrimary: 0x4d7d38,
    groundSecondary: 0x736b5e,
    groundRock: 0x57534e,
    horizonHex: 0x315224,
    dwelling: 'adobe_desert',
    flora: 'tropical_dense',
    floraCount: 64,
    rockCount: 28,
    hasCenote: true,
    spawnXZ: [-18, 12],
  },
  geiseres: {
    terrain: 'geyser_terrace',
    water: 'hot_spring_pools',
    waterY: -0.1,
    waterColor: 0x22d3ee,
    waterOpacity: 0.82,
    groundPrimary: 0xd6cfc2,
    groundSecondary: 0xb89660,
    groundRock: 0x78716c,
    horizonHex: 0x707558,
    dwelling: 'geothermal_lodge',
    flora: 'conifer_alpine',
    floraCount: 44,
    rockCount: 24,
    hasGeyser: true,
    hasSteam: true,
    spawnXZ: [-12, 14],
  },
  fontes_termais: {
    terrain: 'thermal_springs',
    water: 'hot_spring_pools',
    waterY: -0.1,
    waterColor: 0x06b6d4,
    waterOpacity: 0.84,
    groundPrimary: 0xc2aa82,
    groundSecondary: 0xd97706,
    groundRock: 0x57534e,
    horizonHex: 0x4c6142,
    dwelling: 'geothermal_lodge',
    flora: 'temperate_autumn',
    floraCount: 52,
    rockCount: 24,
    hasSteam: true,
    spawnXZ: [-14, 14],
  },
};

// ============================================================================
// PROCEDURAL TERRAIN TEXTURES (CANVAS + ANISOTROPY + SRGB)
// ============================================================================
function createTerrainDetailTexture(
  primaryHex: number,
  secondaryHex: number,
  rockHex: number,
  maxAnisotropy: number,
  saltPolygons = false,
  permafrostPolygons = false
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const c1 = new THREE.Color(primaryHex);
  const c2 = new THREE.Color(secondaryHex);
  const c3 = new THREE.Color(rockHex);

  ctx.fillStyle = `#${c1.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  let seed = (primaryHex ^ secondaryHex ^ 0x9e3779b9) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 14;
    const useRock = rand() > 0.78;
    const c = useRock ? c3 : c2;
    ctx.fillStyle = `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${0.12 + rand() * 0.2})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (saltPolygons || permafrostPolygons) {
    ctx.strokeStyle = saltPolygons ? 'rgba(186, 200, 215, 0.7)' : 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = saltPolygons ? 2 : 1.5;
    const step = 42;
    for (let gx = 0; gx < size; gx += step) {
      for (let gy = 0; gy < size; gy += step) {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          const px = gx + step * 0.5 + Math.cos(ang) * (step * 0.48);
          const py = gy + step * 0.5 + Math.sin(ang) * (step * 0.48);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

// ============================================================================
// DETERMINISTIC NOISE & HEIGHTFIELD EVALUATOR FOR ALL 80 FEATURES
// ============================================================================
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hashNoise(x: number, z: number): number {
  return (
    Math.sin(x * 0.17 + z * 0.11) * 0.5 +
    Math.cos(x * 0.08 - z * 0.19) * 0.32 +
    Math.sin(x * 0.31 + z * 0.27) * 0.18
  );
}

function createHeightFunction(recipe: GeoRecipe): (x: number, z: number) => number {
  const t = recipe.terrain;
  return (x: number, z: number): number => {
    const r = Math.hypot(x, z);
    const n = hashNoise(x, z);

    switch (t) {
      case 'beach_slope': {
        // Sea on z < -4, sandy beach -4..+6, grassy terrace z > 6
        return (z < -4 ? (z + 4) * 0.14 : (z - -4) * 0.12) + n * 0.28;
      }
      case 'sea_cliff': {
        // High plateau z > 0 (~10m), sheer drop around z = -4..2 to ocean (-11m)
        const cliff = smoothstep(-5, 3, z) * 20.5 - 11.2;
        return cliff + n * 0.55;
      }
      case 'fjord_gorge': {
        const ax = Math.abs(x);
        if (ax < 10) return -3.5;
        if (ax < 22) {
          // Flat habitable fjord terrace on west (-18..-12) & east (12..18)
          return smoothstep(10, 14, ax) * 1.4 + n * 0.2;
        }
        const wall = smoothstep(21, 46, ax) * 32 + Math.abs(Math.sin(z * 0.13)) * 5.0;
        return 1.4 + wall + n * 1.4;
      }
      case 'atoll_ring': {
        // Ring land r in [15, 29], shallow lagoon inside r < 15, deep sea r > 29
        const ringDist = Math.abs(r - 22);
        const rim = (1 - smoothstep(3.5, 8.5, ringDist)) * 1.65;
        return -1.4 + rim + n * 0.18;
      }
      case 'coral_shelf': {
        // Shore on z > 10, shallow submerged coral reef z < 10 (-1.2m deep)
        if (z > 8) return smoothstep(8, 16, z) * 1.8 + n * 0.22;
        return -1.4 + n * 0.35;
      }
      case 'mangrove_flats': {
        // Winding tidal channels (-1.1m) + muddy islands (+0.45m)
        const chan = Math.abs(x - Math.sin(z * 0.12) * 8);
        const chan2 = Math.abs(z - Math.cos(x * 0.11) * 7);
        const waterCut = Math.min(chan, chan2);
        return (waterCut < 4.5 ? -1.1 : 0.48) + n * 0.14;
      }
      case 'estuary_mouth': {
        const halfW = Math.max(4, 13 - z * 0.32);
        const ax = Math.abs(x - Math.sin(z * 0.08) * 4);
        if (ax < halfW) return -1.5 + n * 0.2;
        return smoothstep(halfW, halfW + 6, ax) * 1.9 + n * 0.25;
      }
      case 'single_island': {
        const drop = smoothstep(26, 39, r) * 3.8;
        const hill = Math.max(0, 1 - Math.hypot(x + 8, z + 6) / 18) * 9.5;
        return 1.3 - drop + hill + n * 0.35;
      }
      case 'archipelago_islands': {
        const i1 = Math.max(0, 1 - Math.hypot(x + 15, z - 8) / 14) * 5.2;
        const i2 = Math.max(0, 1 - Math.hypot(x - 16, z - 5) / 13) * 4.5;
        const i3 = Math.max(0, 1 - Math.hypot(x - 2, z + 18) / 12) * 5.8;
        const i4 = Math.max(0, 1 - Math.hypot(x + 22, z + 16) / 9) * 3.6;
        return -1.8 + i1 + i2 + i3 + i4 + n * 0.28;
      }
      case 'peninsula_tongue': {
        const onFinger = z > -30 ? smoothstep(26, 14, Math.abs(x)) : 0;
        const mainLand = smoothstep(14, 28, z);
        const land = Math.max(onFinger, mainLand);
        return -1.8 + land * 3.2 + n * 0.3;
      }
      case 'cape_headland': {
        const capeWidth = Math.max(5, 10 + (z + 20) * 0.55);
        const onCape = z > -24 ? smoothstep(capeWidth + 8, capeWidth - 2, Math.abs(x)) : 0;
        return -5.2 + onCape * 10.5 + n * 0.45;
      }
      case 'bay_arc': {
        // Curved shoreline facing -Z center
        const bayDist = Math.hypot(x, z + 12);
        const shore = smoothstep(17, 29, bayDist);
        const morro = Math.max(0, 1 - Math.hypot(x - 28, z + 2) / 14) * 14;
        return -1.4 + shore * 3.0 + morro + n * 0.32;
      }
      case 'cove_pocket': {
        const bayDist = Math.hypot(x, z + 10);
        const shore = smoothstep(14, 24, bayDist);
        const headlands = (Math.abs(x) > 15 && z < 6) ? smoothstep(15, 25, Math.abs(x)) * 5.5 : 0;
        return -1.5 + shore * 2.8 + headlands + n * 0.35;
      }
      case 'gulf_wide': {
        const shore = smoothstep(-2, 16, z + (x * x) * 0.015);
        return -1.6 + shore * 3.2 + n * 0.3;
      }
      case 'restinga_spit': {
        // Narrow dry spit between z = -7 and z = +8
        const onBar = (1 - smoothstep(6, 13, Math.abs(z))) * 2.3;
        const farLand = smoothstep(26, 36, z) * 2.5;
        return -1.3 + Math.max(onBar, farLand) + n * 0.22;
      }
      case 'coastal_lagoon': {
        const lagMask = smoothstep(14, 24, Math.hypot(x * 0.85, z));
        const seaCut = z < -28 ? -2.0 : 0;
        return -1.4 + lagMask * 2.6 + seaCut + n * 0.25;
      }
      case 'isthmus_strip': {
        const bridge = 1 - smoothstep(9, 17, Math.abs(x));
        const northSouth = smoothstep(22, 34, Math.abs(z));
        return -1.6 + Math.max(bridge, northSouth) * 2.9 + n * 0.25;
      }
      case 'strait_banks': {
        const land = smoothstep(11, 20, Math.abs(x));
        const ridge = smoothstep(22, 42, Math.abs(x)) * 8.0;
        return -1.8 + land * 4.2 + ridge + n * 0.4;
      }
      case 'coastal_dunes': {
        const dune = Math.sin(x * 0.11 + Math.cos(z * 0.09) * 1.4) * 3.2 + Math.cos(z * 0.13) * 1.8;
        const flatSpot = smoothstep(12, 22, Math.hypot(x + 16, z - 16));
        return dune * flatSpot + 0.65;
      }
      case 'alpine_mountain': {
        const peak1 = Math.max(0, 1 - Math.hypot(x - 16, z + 22) / 30) * 26;
        const peak2 = Math.max(0, 1 - Math.hypot(x + 24, z + 18) / 28) * 22;
        const peak3 = Math.max(0, 1 - Math.hypot(x - 2, z + 34) / 26) * 29;
        const bench = smoothstep(8, 22, Math.hypot(x + 4, z - 10));
        return (peak1 + peak2 + peak3) * (0.25 + 0.75 * bench) + n * 0.85;
      }
      case 'mountain_range': {
        const chain = Math.max(0, 1 - Math.abs(z + 20 - Math.sin(x * 0.06) * 6) / 24);
        const peaks = 14 + Math.abs(Math.sin(x * 0.14)) * 18 + Math.abs(Math.cos(x * 0.25)) * 6;
        return chain * peaks + smoothstep(14, 34, Math.abs(z - 12)) * 4 + n * 0.9;
      }
      case 'sharp_peak': {
        const d = Math.hypot(x + 2, z + 18);
        const spire = Math.max(0, 1 - d / 28);
        const flat = smoothstep(8, 16, Math.hypot(x - 6, z - 16));
        return Math.pow(spire, 1.55) * 34 * (0.2 + 0.8 * flat) + n * 0.75;
      }
      case 'rolling_hills': {
        const hills = Math.sin(x * 0.075) * 2.8 + Math.cos(z * 0.085) * 2.5 + Math.sin((x + z) * 0.05) * 1.8;
        const flat = smoothstep(7, 16, Math.hypot(x + 5, z - 12));
        return hills * flat + 1.2;
      }
      case 'granite_morro': {
        const morro = Math.max(0, 1 - Math.hypot(x - 10, z + 10) / 20);
        const dome = Math.sqrt(Math.max(0, morro)) * 27;
        const sea = z < -18 ? (z + 18) * 0.2 : 0;
        return dome + sea + n * 0.35;
      }
      case 'serra_ridges': {
        const ridge = Math.sin(x * 0.08 + z * 0.05) * 5.2 + Math.cos(z * 0.09) * 3.8 + smoothstep(18, 45, r) * 6;
        const flat = smoothstep(8, 17, Math.hypot(x + 6, z - 14));
        return Math.max(0, ridge * flat + 1.5 + n * 0.4);
      }
      case 'volcano_cone': {
        const dist = Math.hypot(x + 4, z + 14);
        const cone = Math.max(0, 1 - dist / 34) * 31;
        const crater = dist < 7.5 ? -(1 - dist / 7.5) * 10 : 0;
        return cone + crater + n * 0.55;
      }
      case 'volcanic_caldera': {
        const dist = Math.hypot(x, z);
        const rim = Math.exp(-Math.pow((dist - 25) / 6.5, 2)) * 13.5;
        const bowl = dist < 19 ? -1.5 : 0;
        return 2.0 + rim + bowl + n * 0.4;
      }
      case 'plateau_high': {
        const drop = smoothstep(32, 46, r) * 9.0;
        return 5.0 - drop + n * 0.35;
      }
      case 'chapada_cliff': {
        // Sheer tabletop plateau at z < -2 (y=16m) dropping steeply to green valley at z > 6 (y=0.5m)
        const table = (1 - smoothstep(-6, 4, z)) * 16.5;
        const edge = Math.abs(x) < 28 ? 1 : 0.7;
        return table * edge + n * 0.4;
      }
      case 'mesa_tepui': {
        // Towering square-ish flat-topped Roraima tepui at (8, -14)
        const dx = Math.abs(x - 6) / 19;
        const dz = Math.abs(z + 14) / 14;
        const box = Math.max(dx, dz);
        const sheer = (1 - smoothstep(0.78, 1.02, box)) * 27.5;
        return sheer + n * 0.42;
      }
      case 'grand_canyon': {
        const channel = Math.abs(x - Math.sin(z * 0.08) * 7);
        const canyon = (smoothstep(6, 20, channel) - 1) * 13.5;
        // Terraced mesa steps
        const stepped = Math.round(canyon * 0.7) / 0.7;
        return stepped * 0.65 + canyon * 0.35 + n * 0.35;
      }
      case 'narrow_gorge': {
        const channel = Math.abs(x - Math.sin(z * 0.1) * 2.5);
        const walls = smoothstep(5.5, 16, channel) * 24.0;
        return -2.2 + walls + n * 0.7;
      }
      case 'erosion_ravine': {
        const g1 = Math.abs(x + Math.sin(z * 0.14) * 5);
        const g2 = Math.abs(z - Math.cos(x * 0.14) * 6);
        const gully = (1 - smoothstep(2, 11, Math.min(g1, g2))) * -7.5;
        return 2.5 + gully + n * 0.45;
      }
      case 'sheer_cliff': {
        const cliff = smoothstep(-6, 2, z) * 20 - 13.0;
        return cliff + n * 0.48;
      }
      case 'escarpment_step': {
        const step = smoothstep(-4, 5, z) * 13.5;
        return step + n * 0.45;
      }
      case 'flat_plain':
      case 'gentle_forest':
      case 'amazon_basin': {
        const channel = Math.abs(x - Math.sin(z * 0.09) * 9);
        const hasRiver = recipe.water === 'river_winding' || recipe.water === 'stream_creek';
        const cut = hasRiver ? (1 - smoothstep(2.5, 7.5, channel)) * -1.4 : 0;
        return cut + n * 0.38;
      }
      case 'green_valley': {
        const walls = smoothstep(10, 38, Math.abs(x)) * 16.5;
        const creekCut = (1 - smoothstep(2.5, 6.5, Math.abs(x - Math.sin(z * 0.1) * 3))) * -1.2;
        return walls + creekCut + n * 0.42;
      }
      case 'depression_bowl': {
        return -3.6 + smoothstep(8, 38, r) * 8.5 + n * 0.35;
      }
      case 'sedimentary_terraces': {
        const raw = smoothstep(10, 42, r) * 8.0;
        return -1.8 + Math.floor(raw * 0.7) / 0.7 + n * 0.25;
      }
      case 'desert_oasis': {
        const poolCut = (1 - smoothstep(5, 11, Math.hypot(x + 2, z + 2))) * -1.8;
        const rimDunes = smoothstep(16, 40, r) * (5.5 + Math.sin(x * 0.13) * 2.5);
        return poolCut + rimDunes + n * 0.2;
      }
      case 'rocky_highland': {
        const mound = Math.sin(x * 0.12) * 2.8 + Math.cos(z * 0.11) * 2.5 + smoothstep(16, 36, r) * 4.5;
        return Math.max(0, mound + n * 0.9);
      }
      case 'sand_dunes': {
        const d1 = Math.sin(x * 0.09 + Math.sin(z * 0.06) * 1.8) * 3.8;
        const d2 = Math.cos(z * 0.11 + x * 0.05) * 2.1;
        const pad = smoothstep(8, 17, Math.hypot(x + 10, z - 12));
        return (d1 + d2) * pad + 0.5;
      }
      case 'reg_gravel': {
        const mesa = Math.max(0, 1 - Math.hypot(x - 24, z + 24) / 14) * 6.5;
        return mesa + n * 0.55;
      }
      case 'salt_flat': {
        return n * 0.04;
      }
      case 'ice_sheet': {
        return Math.sin(x * 0.05) * 0.6 + Math.cos(z * 0.05) * 0.6 + n * 0.15;
      }
      case 'glacier_valley': {
        const walls = smoothstep(16, 36, Math.abs(x)) * 18.0;
        const lake = z > 4 ? (1 - smoothstep(10, 20, Math.hypot(x, z - 12))) * -1.6 : 0;
        return walls + lake + n * 0.45;
      }
      case 'arctic_coast': {
        const shore = smoothstep(4, 15, z);
        return -2.5 + shore * 4.5 + n * 0.45;
      }
      case 'ice_field_nunataks': {
        const n1 = Math.max(0, 1 - Math.hypot(x - 20, z + 20) / 13) * 16;
        const n2 = Math.max(0, 1 - Math.hypot(x + 22, z + 16) / 12) * 14;
        return 0.4 + n1 + n2 + n * 0.35;
      }
      case 'tundra_hummocks': {
        const creek = (1 - smoothstep(2, 5.5, Math.abs(x - Math.sin(z * 0.12) * 4))) * -1.1;
        return creek + Math.sin(x * 0.35) * 0.28 + Math.cos(z * 0.35) * 0.28 + n * 0.3;
      }
      case 'permafrost_polygons': {
        return Math.sin(x * 0.4) * 0.12 + Math.cos(z * 0.4) * 0.12 + n * 0.18;
      }
      case 'river_valley': {
        const chan = Math.abs(x - Math.sin(z * 0.08) * 7.5);
        const cut = (1 - smoothstep(6.5, 13.5, chan)) * -2.2;
        return 0.6 + cut + smoothstep(22, 46, Math.abs(x)) * 4.5 + n * 0.3;
      }
      case 'creek_meadow': {
        const chan = Math.abs(x - Math.sin(z * 0.14) * 5);
        const cut = (1 - smoothstep(2.2, 5.5, chan)) * -1.2;
        return 0.4 + cut + n * 0.35;
      }
      case 'waterfall_cliff': {
        const upper = (1 - smoothstep(-8, -2, z)) * 19.0;
        const pool = (1 - smoothstep(7, 14, Math.hypot(x, z - 5))) * -1.8;
        return upper + pool + n * 0.45;
      }
      case 'lake_basin':
      case 'pond_basin': {
        const lakeRad = t === 'lake_basin' ? 18 : 13;
        const rim = smoothstep(lakeRad - 3, lakeRad + 6, r);
        const hills = smoothstep(24, 48, r) * (t === 'lake_basin' ? 7.5 : 2.5);
        return -1.8 + rim * 2.5 + hills + n * 0.3;
      }
      case 'river_delta': {
        const b1 = Math.abs(x - Math.sin(z * 0.11) * 6);
        const b2 = Math.abs(x + z * 0.45 - 6);
        const b3 = Math.abs(x - z * 0.45 + 6);
        const chan = Math.min(b1, z < 10 ? Math.min(b2, b3) : 99);
        return (chan < 3.6 ? -1.1 : 0.48) + n * 0.15;
      }
      case 'swamp_bayou':
      case 'marsh_wet':
      case 'peat_moor':
      case 'pantanal_floodplain': {
        const island1 = Math.max(0, 1 - Math.hypot(x + 14, z - 12) / 11) * 1.1;
        const island2 = Math.max(0, 1 - Math.hypot(x - 14, z + 6) / 10) * 1.0;
        const chan = Math.abs(x - Math.sin(z * 0.15) * 6) < 4.5;
        return (chan ? -0.9 : 0.18) + island1 + island2 + n * 0.2;
      }
      case 'cavern_cutaway': {
        const bowl = smoothstep(14, 34, r) * 9.0;
        const creek = (1 - smoothstep(2, 5.5, Math.abs(x - 4))) * -1.1;
        return bowl + creek + n * 0.35;
      }
      case 'grotto_lake_basin': {
        const pool = (1 - smoothstep(8, 15, Math.hypot(x - 3, z + 6))) * -1.9;
        const ridge = smoothstep(15, 36, r) * 8.0;
        return 0.5 + pool + ridge + n * 0.35;
      }
      case 'sinkhole_cenote': {
        // Deep vertical circular sinkhole in center r < 14
        const sink = (1 - smoothstep(10.5, 16.5, r)) * -10.5;
        return 2.0 + sink + n * 0.3;
      }
      case 'geyser_terrace':
      case 'thermal_springs': {
        const step = Math.floor(smoothstep(10, 34, r) * 3) * 0.65;
        const pool = (1 - smoothstep(5, 10, Math.hypot(x - 6, z + 4))) * -0.9;
        return 0.3 + step + pool + n * 0.15;
      }
      default:
        return n * 0.4;
    }
  };
}

// ============================================================================
// REGIONAL COMPOSITE DWELLING BUILDER (3-12 PART GROUPS FOR EVERY LANDFORM)
// ============================================================================
interface DwellingBuilt {
  group: THREE.Group;
  windowMats: THREE.MeshStandardMaterial[];
  lanternMats: THREE.MeshStandardMaterial[];
  lanternLights: THREE.PointLight[];
  obstacle: CityObstacleBox;
}

function createGeoDwellingGroup(
  style: DwellingStyle,
  x: number,
  z: number,
  groundY: number,
  rotY: number,
  scale: number,
  idx: number,
  isSoftwareGl: boolean
): DwellingBuilt {
  const group = new THREE.Group();
  group.position.set(x, groundY, z);
  group.rotation.y = rotY;
  group.scale.setScalar(scale);

  const windowMats: THREE.MeshStandardMaterial[] = [];
  const lanternMats: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];

  const addWinMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xffb347,
      emissiveIntensity: 0.0,
      roughness: 0.2,
      metalness: 0.3,
    });
    windowMats.push(m);
    return m;
  };

  const addLanternMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xffb74d,
      emissiveIntensity: 0.0,
      roughness: 0.3,
    });
    lanternMats.push(m);
    return m;
  };

  const attachLight = (lx: number, ly: number, lz: number) => {
    if (!isSoftwareGl && idx < 2) {
      const pt = new THREE.PointLight(0xffb85c, 0, 14, 1.8);
      pt.position.set(lx, ly, lz);
      group.add(pt);
      lanternLights.push(pt);
    }
  };

  const winMat = addWinMat();
  const lantMat = addLanternMat();

  if (style === 'overwater_bungalow' || style === 'palafita_river' || style === 'permafrost_stilt') {
    const stiltH = style === 'permafrost_stilt' ? 1.5 : 2.1;
    const isPermafrost = style === 'permafrost_stilt';
    const isThatch = style === 'overwater_bungalow';

    const stiltMat = new THREE.MeshStandardMaterial({
      color: isPermafrost ? 0x64748b : 0x5c3c22,
      roughness: isPermafrost ? 0.65 : 0.88,
    });
    for (const sx of [-1.7, 0, 1.7]) {
      for (const sz of [-1.5, 1.5]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, stiltH + 1.4, 8), stiltMat);
        post.position.set(sx, stiltH * 0.5 - 0.6, sz);
        post.castShadow = true;
        group.add(post);
      }
    }

    // Wooden deck / veranda
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.22, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x7c4e28, roughness: 0.85 })
    );
    deck.position.set(0, stiltH, 0.35);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Cabin body
    const wallColors = [0x9a643b, 0x3b82f6, 0x10b981, 0xd97706];
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.3, 3.0),
      new THREE.MeshStandardMaterial({
        color: isPermafrost ? wallColors[idx % wallColors.length] : 0x8b5a34,
        roughness: 0.82,
      })
    );
    body.position.set(0, stiltH + 1.25, -0.15);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Roof (thatched cone or pitched corrugated/timber)
    const roof = new THREE.Mesh(
      isThatch ? new THREE.ConeGeometry(2.9, 1.8, 4) : new THREE.ConeGeometry(2.8, 1.4, 4),
      new THREE.MeshStandardMaterial({
        color: isThatch ? 0xc2a35b : isPermafrost ? 0x334155 : 0x7c2d12,
        roughness: isThatch ? 0.96 : 0.55,
      })
    );
    roof.position.set(0, stiltH + 3.1, -0.15);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    // Door & glowing windows
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.5, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.85 })
    );
    door.position.set(-0.7, stiltH + 0.86, 1.38);
    group.add(door);

    for (const wx of [0.65, -0.65]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.1), winMat);
      win.position.set(wx, stiltH + 1.45, 1.38);
      group.add(win);
    }
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), lantMat);
    lantern.position.set(0, stiltH + 1.9, 1.52);
    group.add(lantern);
    attachLight(0, stiltH + 2.0, 2.2);
  } else if (style === 'polar_dome_igloo') {
    // Traditional Snow Igloo + Insulated Orange Polar Research Habitat
    if (idx % 2 === 0) {
      const iceMat = new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.68 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        iceMat
      );
      dome.position.set(0, -0.1, 0);
      dome.castShadow = true;
      dome.receiveShadow = true;
      group.add(dome);

      const tunnel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.72, 1.4, 12, 1, false, 0, Math.PI),
        iceMat
      );
      tunnel.rotation.z = Math.PI / 2;
      tunnel.rotation.y = Math.PI / 2;
      tunnel.position.set(0, 0.0, 1.85);
      group.add(tunnel);

      const glowEntrance = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), winMat);
      glowEntrance.position.set(0, 0.45, 2.52);
      group.add(glowEntrance);
      attachLight(0, 0.8, 2.8);
    } else {
      const legs = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.5 });
      for (const lx of [-1.4, 1.4]) {
        for (const lz of [-1.4, 1.4]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.1, 8), legs);
          leg.position.set(lx, 0.45, lz);
          group.add(leg);
        }
      }
      const pod = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 2.2, 3.4),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.25 })
      );
      pod.position.set(0, 1.9, 0);
      pod.castShadow = true;
      group.add(pod);

      const roofCap = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, 0.25, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
      );
      roofCap.position.set(0, 3.1, 0);
      group.add(roofCap);

      for (const wx of [-0.9, 0.9]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.1), winMat);
        win.position.set(wx, 2.0, 1.72);
        group.add(win);
      }
      attachLight(0, 2.1, 2.4);
    }
  } else if (style === 'yurt_steppe') {
    const feltMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.35, 1.6, 18), feltMat);
    base.position.set(0, 0.8, 0);
    base.castShadow = true;
    group.add(base);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.34, 0.22, 18), trimMat);
    band.position.set(0, 1.45, 0);
    group.add(band);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.25, 18), feltMat);
    roof.position.set(0, 2.2, 0);
    roof.castShadow = true;
    group.add(roof);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.35, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 })
    );
    door.position.set(0, 0.68, 2.25);
    group.add(door);

    const chimney = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 })
    );
    chimney.position.set(0.3, 2.8, -0.2);
    group.add(chimney);

    const lant = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), lantMat);
    lant.position.set(0.6, 1.25, 2.35);
    group.add(lant);
    attachLight(0, 1.5, 2.8);
  } else {
    // Architectural House (Med/Nordic/Alpine/Adobe/Salt/Sertao/Ranch/Beach/Cave)
    const wallPalette: Record<DwellingStyle, number[]> = {
      beach_tropical: [0xfef3c7, 0xe0f2fe, 0xfecdd3, 0xd1fae5],
      nordic_fjord: [0xb91c1c, 0xd97706, 0x1d4ed8, 0xf8fafc],
      mediterranean_villa: [0xfafaf9, 0xfef3c7, 0xf5f5f4],
      alpine_chalet: [0x7c4d2b, 0x8d5b34, 0x6b4226],
      stone_highland: [0x78716c, 0x6b7280, 0x8c8276],
      adobe_desert: [0xd4a373, 0xc28a58, 0xbc7b4d],
      salt_block: [0xf1f5f9, 0xe2e8f0],
      sertao_taipa: [0xe7cba9, 0xd9b38c, 0xf3e5d0],
      ranch_estancia: [0xfef9c3, 0xf1f5f9, 0xd6d3d1],
      troglodyte_cave: [0x8c7b6b, 0x78685a],
      geothermal_lodge: [0x784a2a, 0x644026],
      overwater_bungalow: [0x8b5a34],
      palafita_river: [0x8b5a34],
      permafrost_stilt: [0x3b82f6],
      polar_dome_igloo: [0xeef6ff],
      yurt_steppe: [0xf1f5f9],
    };

    const roofPalette: Record<DwellingStyle, number> = {
      beach_tropical: 0xc2410c,
      nordic_fjord: 0x1e293b,
      mediterranean_villa: 0xb45309,
      alpine_chalet: 0x3f2a1d,
      stone_highland: 0x334155,
      adobe_desert: 0xa17046,
      salt_block: 0xcbd5e1,
      sertao_taipa: 0xa64b2a,
      ranch_estancia: 0x991b1b,
      troglodyte_cave: 0x57534e,
      geothermal_lodge: 0x292524,
      overwater_bungalow: 0xc2a35b,
      palafita_river: 0x7c2d12,
      permafrost_stilt: 0x334155,
      polar_dome_igloo: 0xeef6ff,
      yurt_steppe: 0xf1f5f9,
    };

    const colors = wallPalette[style] || [0xf1f5f9];
    const wallHex = colors[idx % colors.length];
    const roofHex = roofPalette[style] ?? 0x7c2d12;
    const isFlatRoof = style === 'adobe_desert' || style === 'salt_block';

    // Stone foundation plinth extending slightly downward so sloping ground never exposes gaps!
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.3, 1.35, 3.6),
      new THREE.MeshStandardMaterial({
        color: style === 'salt_block' ? 0xdbeafe : 0x57534e,
        roughness: 0.92,
      })
    );
    plinth.position.set(0, -0.3, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const wallH = style === 'mediterranean_villa' ? 2.85 : 2.55;
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, wallH, 3.3),
      new THREE.MeshStandardMaterial({
        color: wallHex,
        roughness: style === 'salt_block' ? 0.58 : 0.85,
      })
    );
    walls.position.set(0, 0.35 + wallH * 0.5, 0);
    walls.castShadow = true;
    walls.receiveShadow = true;
    group.add(walls);

    if (isFlatRoof) {
      const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.35, 3.5),
        new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.88 })
      );
      parapet.position.set(0, 0.35 + wallH + 0.15, 0);
      parapet.castShadow = true;
      group.add(parapet);
    } else {
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(3.25, style === 'alpine_chalet' ? 2.1 : 1.55, 4),
        new THREE.MeshStandardMaterial({
          color: roofHex,
          roughness: style === 'nordic_fjord' ? 0.48 : 0.78,
        })
      );
      roof.position.set(0, 0.35 + wallH + (style === 'alpine_chalet' ? 1.0 : 0.75), 0);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      group.add(roof);
    }

    // Chimney for alpine / highland / nordic / ranch / geothermal
    if (
      style === 'alpine_chalet' ||
      style === 'nordic_fjord' ||
      style === 'stone_highland' ||
      style === 'ranch_estancia' ||
      style === 'geothermal_lodge'
    ) {
      const chim = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.5, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 })
      );
      chim.position.set(1.15, 0.35 + wallH + 0.9, -0.5);
      chim.castShadow = true;
      group.add(chim);
    }

    // Sertao cistern beside sertao_taipa house
    if (style === 'sertao_taipa') {
      const cistern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 1.0, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
      );
      cistern.position.set(2.8, 0.45, 0.2);
      cistern.castShadow = true;
      group.add(cistern);
    }

    // Front porch overhang for ranch & beach
    if (style === 'ranch_estancia' || style === 'beach_tropical') {
      const porch = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.14, 1.15),
        new THREE.MeshStandardMaterial({ color: 0x7c4e28, roughness: 0.85 })
      );
      porch.position.set(0, 0.36, 2.15);
      group.add(porch);
    }

    // Door
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 1.65, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x452613, roughness: 0.8 })
    );
    door.position.set(0, 1.18, 1.68);
    group.add(door);

    // Windows front & sides
    for (const wx of [-1.15, 1.15]) {
      const winF = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.1), winMat);
      winF.position.set(wx, 1.72, 1.68);
      group.add(winF);
    }
    for (const sx of [-2.02, 2.02]) {
      const winS = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.8), winMat);
      winS.position.set(sx, 1.72, 0);
      group.add(winS);
    }

    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), lantMat);
    lantern.position.set(0.55, 1.95, 1.82);
    group.add(lantern);
    attachLight(0, 2.1, 2.5);
  }

  const radius = 2.6 * scale;
  return {
    group,
    windowMats,
    lanternMats,
    lanternLights,
    obstacle: {
      minX: x - radius,
      maxX: x + radius,
      minZ: z - radius,
      maxZ: z + radius,
    },
  };
}

// ============================================================================
// MAIN GEOGRAPHIC LANDFORM 3D SCENE BUILDER
// ============================================================================
export function buildGeoLocationScene(
  featureId: GeoFeatureId,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): GeoLocationSceneHandle {
  const recipe = GEO_RECIPES[featureId] || GEO_RECIPES.praias;
  const waterY = recipe.waterY ?? -5;
  const group = new THREE.Group();
  group.name = `geoLocal_${featureId}`;

  const obstacles: CityObstacleBox[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const groundHeightAt = createHeightFunction(recipe);

  // -------------------------------------------------------------------------
  // 1. SCULPTED TERRAIN MESH WITH VERTEX COLORS + PROCEDURAL TEXTURE
  // -------------------------------------------------------------------------
  const terrainSize = 152;
  const segs = isSoftwareGl ? 72 : 108;
  const terrainGeo = track(new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs));
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const vColors = new Float32Array(posAttr.count * 3);
  const cPrim = new THREE.Color(recipe.groundPrimary);
  const cSec = new THREE.Color(recipe.groundSecondary);
  const cRock = new THREE.Color(recipe.groundRock);
  const cSnow = new THREE.Color(0xf1f5f9);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = groundHeightAt(vx, vz);
    posAttr.setY(i, vy);

    // Slope estimation for natural rock exposure on cliffs/mountains
    const hdx = groundHeightAt(vx + 0.8, vz) - vy;
    const hdz = groundHeightAt(vx, vz + 0.8) - vy;
    const slope = Math.hypot(hdx, hdz) / 0.8;

    tmpColor.copy(cPrim);
    const blendNoise = 0.5 + 0.5 * Math.sin(vx * 0.14 + vz * 0.11);
    tmpColor.lerp(cSec, blendNoise * 0.45);
    if (slope > 0.55) {
      tmpColor.lerp(cRock, Math.min(1, (slope - 0.55) * 1.1));
    }
    if (recipe.hasSnowCaps && vy > 13) {
      tmpColor.lerp(cSnow, Math.min(1, (vy - 13) / 7));
    }
    if (vy < waterY + 0.35 && recipe.water !== 'none') {
      tmpColor.lerp(cSec, 0.55);
    }

    vColors[i * 3] = tmpColor.r;
    vColors[i * 3 + 1] = tmpColor.g;
    vColors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainTex = track(
    createTerrainDetailTexture(
      recipe.groundPrimary,
      recipe.groundSecondary,
      recipe.groundRock,
      maxAnisotropy,
      featureId === 'desertos_sal',
      featureId === 'permafrost'
    )
  );
  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      map: terrainTex,
      vertexColors: true,
      roughness: featureId === 'desertos_sal' ? 0.38 : 0.9,
      metalness: featureId === 'desertos_sal' ? 0.08 : 0.02,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = !isSoftwareGl;
  group.add(terrainMesh);

  // -------------------------------------------------------------------------
  // 2. WATER SURFACE (OCEAN, LAGOON, RIVER, LAKE, ARCTIC SEA, GROTTO)
  // -------------------------------------------------------------------------
  let waterMesh: THREE.Mesh | null = null;
  let waterBaseY = waterY;
  if (recipe.water !== 'none') {
    const waterGeo = track(new THREE.PlaneGeometry(terrainSize, terrainSize, 32, 32));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = track(
      new THREE.MeshPhysicalMaterial({
        color: recipe.waterColor,
        roughness: 0.14,
        metalness: 0.06,
        transmission: 0.18,
        transparent: true,
        opacity: recipe.waterOpacity,
        ior: 1.33,
      })
    );
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = waterBaseY;
    waterMesh.receiveShadow = true;
    group.add(waterMesh);
  }

  // -------------------------------------------------------------------------
  // 3. ICONIC SPECIAL LANDFORM FEATURES (CAVE VAULT, CENOTE, WATERFALL, GEYSER, LAVA, GLACIER, ICEBERGS, CORALS)
  // -------------------------------------------------------------------------
  const animatedIcebergs: Array<{ mesh: THREE.Object3D; baseX: number; baseZ: number; phase: number }> = [];
  const animatedBoats: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  let lavaMat: THREE.MeshStandardMaterial | null = null;
  let waterfallDropMat: THREE.MeshStandardMaterial | null = null;
  let sprayParticles: THREE.Points | null = null;
  let geyserSprayParticles: THREE.Points | null = null;
  let geyserCoreMesh: THREE.Mesh | null = null;
  let mistPlumes: THREE.Mesh[] = [];

  // Cave Vault / Grotto Arch & Stalactites
  if (recipe.hasCaveVault) {
    const caveMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x57534e,
        roughness: 0.92,
      })
    );
    const archGroup = new THREE.Group();
    const archShell = new THREE.Mesh(
      track(new THREE.CylinderGeometry(14, 15, 22, 18, 1, true, 0, Math.PI)),
      caveMat
    );
    archShell.rotation.z = Math.PI / 2;
    archShell.rotation.y = Math.PI / 2;
    archShell.material.side = THREE.DoubleSide;
    archShell.position.set(0, 1.5, -10);
    archShell.castShadow = true;
    archShell.receiveShadow = true;
    archGroup.add(archShell);

    // Back rock face closing grotto / cavern rear
    const backWall = new THREE.Mesh(track(new THREE.DodecahedronGeometry(13.5, 1)), caveMat);
    backWall.position.set(0, 6.0, -24);
    backWall.scale.set(1.5, 1.0, 0.7);
    archGroup.add(backWall);

    // Stalactites & Stalagmites
    const spelMat = track(new THREE.MeshStandardMaterial({ color: 0x9c8e7b, roughness: 0.75 }));
    for (let i = 0; i < 18; i++) {
      const sx = -9 + (i % 6) * 3.6;
      const sz = -17 + Math.floor(i / 6) * 5.2;
      const stal = new THREE.Mesh(track(new THREE.ConeGeometry(0.42, 3.2 + (i % 3), 7)), spelMat);
      stal.rotation.x = Math.PI;
      stal.position.set(sx, 11.2, sz);
      archGroup.add(stal);

      if (i % 2 === 0 && !recipe.water.includes('grotto')) {
        const stag = new THREE.Mesh(track(new THREE.ConeGeometry(0.5, 2.2, 7)), spelMat);
        stag.position.set(sx + 1.2, 0.6, sz + 1.5);
        archGroup.add(stag);
      }
    }

    // Warm cave illumination
    if (!isSoftwareGl) {
      const caveLight = new THREE.PointLight(
        featureId === 'grutas' ? 0x22d3ee : 0xffa94d,
        3.2,
        28,
        1.5
      );
      caveLight.position.set(0, 5.5, -10);
      archGroup.add(caveLight);
    }
    group.add(archGroup);
  }

  // Cenote / Sinkhole overhanging jungle cliff ring
  if (recipe.hasCenote) {
    const wallRockMat = track(new THREE.MeshStandardMaterial({ color: 0x6b6359, roughness: 0.94 }));
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const ledge = new THREE.Mesh(track(new THREE.DodecahedronGeometry(3.5, 1)), wallRockMat);
      ledge.position.set(Math.cos(ang) * 14.5, -1.5 - (i % 3) * 1.4, Math.sin(ang) * 14.5);
      ledge.scale.set(1.2, 1.8, 1.0);
      group.add(ledge);
    }
  }

  // Waterfall cascade + Mist spray
  if (recipe.hasWaterfall) {
    const wx = featureId === 'fiordes' ? 24 : 0;
    const wz = featureId === 'fiordes' ? -6 : -4;
    const wh = featureId === 'mesas_tepuis' ? 25 : featureId === 'chapadas' ? 16 : 19;

    waterfallDropMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.18,
        transparent: true,
        opacity: 0.82,
        roughness: 0.25,
      })
    );
    const fallPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, wh, 4, 12)), waterfallDropMat);
    fallPlane.position.set(wx, wh * 0.5 - 0.5, wz);
    if (featureId === 'fiordes') fallPlane.rotation.y = -Math.PI / 2;
    group.add(fallPlane);

    // Spray mist particle cloud at base
    const pCount = isSoftwareGl ? 60 : 140;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = wx + (Math.random() - 0.5) * 9;
      pPos[i * 3 + 1] = Math.random() * 5.5;
      pPos[i * 3 + 2] = wz + 2 + (Math.random() - 0.5) * 7;
    }
    const pGeo = track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = track(
      new THREE.PointsMaterial({ color: 0xf0f9ff, size: 1.4, transparent: true, opacity: 0.45, depthWrite: false })
    );
    sprayParticles = new THREE.Points(pGeo, pMat);
    group.add(sprayParticles);
  }

  // Volcano glowing lava pool inside crater
  if (recipe.hasLava) {
    lavaMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff4500,
        emissive: 0xff5500,
        emissiveIntensity: 2.2,
        roughness: 0.4,
      })
    );
    const lavaPool = new THREE.Mesh(track(new THREE.CircleGeometry(5.5, 20)), lavaMat);
    lavaPool.rotation.x = -Math.PI / 2;
    lavaPool.position.set(-4, 21.5, -14);
    group.add(lavaPool);
    if (!isSoftwareGl) {
      const lavaGlow = new THREE.PointLight(0xff5500, 3.8, 35, 1.5);
      lavaGlow.position.set(-4, 24.5, -14);
      group.add(lavaGlow);
    }
  }

  // Geyser Cone + Animated Steam & Jet
  if (recipe.hasGeyser) {
    const sinterMat = track(new THREE.MeshStandardMaterial({ color: 0xe7e0d3, roughness: 0.85 }));
    const cone = new THREE.Mesh(track(new THREE.ConeGeometry(3.2, 2.2, 16, 1, true)), sinterMat);
    cone.position.set(2, 1.0, -4);
    group.add(cone);

    geyserCoreMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.65, 1.15, 18, 12, 1, true)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xf0f9ff,
          emissive: 0xbae6fd,
          emissiveIntensity: 0.3,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        })
      )
    );
    geyserCoreMesh.position.set(2, 10.5, -4);
    group.add(geyserCoreMesh);

    const gCount = isSoftwareGl ? 60 : 120;
    const gPos = new Float32Array(gCount * 3);
    for (let i = 0; i < gCount; i++) {
      gPos[i * 3] = 2 + (Math.random() - 0.5) * 2.5;
      gPos[i * 3 + 1] = 2 + Math.random() * 16;
      gPos[i * 3 + 2] = -4 + (Math.random() - 0.5) * 2.5;
    }
    const gGeo = track(new THREE.BufferGeometry());
    gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    geyserSprayParticles = new THREE.Points(
      gGeo,
      track(new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, transparent: true, opacity: 0.6, depthWrite: false }))
    );
    group.add(geyserSprayParticles);
  }

  // Hot Spring multi-color mineral rings + Thermal mist plumes
  if (recipe.hasSteam) {
    const plumeMat = track(
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.22, depthWrite: false })
    );
    for (let i = 0; i < 6; i++) {
      const plume = new THREE.Mesh(track(new THREE.SphereGeometry(2.2 + (i % 3) * 0.9, 10, 8)), plumeMat);
      plume.position.set(-4 + i * 3.0, 1.6 + (i % 2) * 1.4, -3 + (i % 3) * 2.2);
      group.add(plume);
      mistPlumes.push(plume);
    }
    if (featureId === 'fontes_termais') {
      const ringMat = track(
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.72, emissive: 0x9a3412, emissiveIntensity: 0.15 })
      );
      const springRim = new THREE.Mesh(track(new THREE.RingGeometry(5.8, 8.6, 32)), ringMat);
      springRim.rotation.x = -Math.PI / 2;
      springRim.position.set(6, 0.05, -4);
      group.add(springRim);
    }
  }

  // Glacier ice tongue (Geleiras / Campos de Gelo)
  if (recipe.hasGlacier) {
    const glacierMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xbfe7ff,
        roughness: 0.28,
        metalness: 0.05,
        transmission: 0.12,
        ior: 1.31,
      })
    );
    const tongue = new THREE.Mesh(track(new THREE.BoxGeometry(20, 8.5, 42)), glacierMat);
    tongue.position.set(4, 3.8, -16);
    tongue.rotation.x = 0.16;
    tongue.castShadow = true;
    tongue.receiveShadow = true;
    group.add(tongue);
    obstacles.push({ minX: -6, maxX: 14, minZ: -36, maxZ: 4 });
  }

  // Icebergs drifting in arctic ocean
  if (recipe.hasIcebergs) {
    const iceMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.08,
        roughness: 0.22,
        metalness: 0.02,
      })
    );
    const spots: Array<[number, number, number]> = [
      [-18, -14, 1.3],
      [14, -18, 1.6],
      [0, -28, 2.0],
      [-28, -32, 1.4],
      [28, -24, 1.1],
      [6, -10, 0.85],
    ];
    spots.forEach(([ix, iz, sc], idx) => {
      const berg = new THREE.Group();
      const mainSpire = new THREE.Mesh(track(new THREE.ConeGeometry(4.5 * sc, 9.5 * sc, 6)), iceMat);
      mainSpire.position.y = 3.2 * sc;
      mainSpire.castShadow = true;
      berg.add(mainSpire);
      const shelf = new THREE.Mesh(track(new THREE.DodecahedronGeometry(4.2 * sc, 0)), iceMat);
      shelf.scale.set(1.4, 0.55, 1.2);
      shelf.position.set(2.2 * sc, 0.6 * sc, 1.0 * sc);
      berg.add(shelf);
      berg.position.set(ix, -0.3, iz);
      group.add(berg);
      animatedIcebergs.push({ mesh: berg, baseX: ix, baseZ: iz, phase: idx * 1.1 });
    });
  }

  // Submerged Coral Reef clusters (Atóis / Recifes de Coral)
  if (recipe.hasCorals) {
    const coralColors = [0xf43f5e, 0xf97316, 0xa855f7, 0xfacc15, 0x2dd4bf];
    const coralGeo = track(new THREE.DodecahedronGeometry(0.55, 0));
    const coralMat = track(new THREE.MeshStandardMaterial({ roughness: 0.72 }));
    const coralMesh = new THREE.InstancedMesh(coralGeo, coralMat, 65);
    const dummy = new THREE.Object3D();
    const cc = new THREE.Color();
    for (let i = 0; i < 65; i++) {
      const cx = (Math.sin(i * 12.9898) * 0.5) * 44;
      const cz = -4 - ((Math.cos(i * 78.233) * 0.5 + 0.5) * 26);
      dummy.position.set(cx, waterY - 0.55, cz);
      dummy.scale.set(0.6 + (i % 4) * 0.35, 0.5 + (i % 3) * 0.4, 0.6 + (i % 5) * 0.25);
      dummy.rotation.y = i * 0.9;
      dummy.updateMatrix();
      coralMesh.setMatrixAt(i, dummy.matrix);
      cc.setHex(coralColors[i % coralColors.length]);
      coralMesh.setColorAt(i, cc);
    }
    coralMesh.instanceMatrix.needsUpdate = true;
    if (coralMesh.instanceColor) coralMesh.instanceColor.needsUpdate = true;
    coralMesh.computeBoundingSphere();
    group.add(coralMesh);
  }

  // -------------------------------------------------------------------------
  // 4. INSTANCED FLORA & GEOLOGICAL BOULDERS (PERFORMANCE-SAFE HIGH DENSITY)
  // -------------------------------------------------------------------------
  if (recipe.flora !== 'none' && recipe.floraCount > 0) {
    const count = isSoftwareGl ? Math.min(48, recipe.floraCount) : recipe.floraCount;
    const trunkGeo = track(
      recipe.flora === 'caatinga_cactus'
        ? new THREE.CylinderGeometry(0.24, 0.28, 3.6, 8)
        : new THREE.CylinderGeometry(0.16, 0.28, 3.8, 7)
    );
    const trunkMat = track(
      new THREE.MeshStandardMaterial({
        color:
          recipe.flora === 'caatinga_cactus'
            ? 0x4d7c2b
            : recipe.flora === 'palms'
              ? 0x8b6e4e
              : 0x5c4028,
        roughness: 0.92,
      })
    );

    const canopyGeo = track(
      recipe.flora === 'conifer_alpine' || recipe.flora === 'taiga_snow' || recipe.flora === 'mediterranean_cypress'
        ? new THREE.ConeGeometry(1.5, 4.4, 7)
        : recipe.flora === 'palms'
          ? new THREE.ConeGeometry(2.3, 1.3, 7)
          : recipe.flora === 'araucaria'
            ? new THREE.CylinderGeometry(2.5, 1.1, 1.2, 8)
            : recipe.flora === 'savanna_acacia'
              ? new THREE.CylinderGeometry(2.7, 0.9, 0.85, 8)
              : recipe.flora === 'reeds_marsh'
                ? new THREE.ConeGeometry(0.22, 1.7, 5)
                : new THREE.DodecahedronGeometry(1.85, 0)
    );
    const canopyMat = track(new THREE.MeshStandardMaterial({ roughness: 0.88 }));

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
    trunkInst.castShadow = !isSoftwareGl;
    canopyInst.castShadow = !isSoftwareGl;

    const dummy = new THREE.Object3D();
    const folColor = new THREE.Color();
    const isReeds = recipe.flora === 'reeds_marsh';
    let placed = 0;
    let attempt = 0;

    while (placed < count && attempt < count * 5) {
      attempt++;
      const angle = attempt * 2.39996;
      const rad = 7 + Math.sqrt(attempt / (count * 3.2)) * 52;
      const fx = Math.cos(angle) * rad;
      const fz = Math.sin(angle) * rad;
      // Keep clear of immediate spawn area
      if (Math.hypot(fx - recipe.spawnXZ[0], fz - recipe.spawnXZ[1]) < 6.5) continue;

      const fy = groundHeightAt(fx, fz);
      if (recipe.water !== 'none' && fy < waterY + 0.15) continue;

      const s = 0.72 + ((attempt * 37) % 100) / 170;
      if (!isReeds) {
        dummy.position.set(fx, fy + 1.8 * s, fz);
        dummy.scale.set(s, s * (recipe.flora === 'araucaria' ? 1.5 : 1.0), s);
        dummy.rotation.set(0, attempt * 0.8, recipe.flora === 'palms' ? 0.08 : 0);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(placed, dummy.matrix);

        const topOffset = recipe.flora === 'araucaria' ? 5.2 * s : recipe.flora === 'palms' ? 3.9 * s : 4.1 * s;
        dummy.position.set(fx, fy + topOffset, fz);
        dummy.scale.set(
          recipe.flora === 'mediterranean_cypress' ? s * 0.55 : s,
          recipe.flora === 'mediterranean_cypress' ? s * 1.45 : s,
          recipe.flora === 'mediterranean_cypress' ? s * 0.55 : s
        );
        dummy.updateMatrix();
        canopyInst.setMatrixAt(placed, dummy.matrix);
      } else {
        dummy.position.set(fx, fy + 0.5, fz);
        dummy.scale.set(0.01, 0.01, 0.01);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(placed, dummy.matrix);
        dummy.position.set(fx, fy + 0.85 * s, fz);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        canopyInst.setMatrixAt(placed, dummy.matrix);
      }

      if (recipe.flora === 'temperate_autumn') {
        const autumnPal = [0x4d7c0f, 0xd97706, 0xb45309, 0xca8a04, 0x3f6212];
        folColor.setHex(autumnPal[placed % autumnPal.length]);
      } else if (recipe.flora === 'taiga_snow') {
        folColor.setHex(placed % 3 === 0 ? 0xdbeafe : 0x1e4620);
      } else if (recipe.flora === 'cerrado_twisted') {
        folColor.setHex(placed % 4 === 0 ? 0xfacc15 : 0x5c7a29);
      } else if (recipe.flora === 'tundra_shrubs') {
        folColor.setHex(placed % 2 === 0 ? 0x9a3412 : 0x4d6b2d);
      } else if (recipe.flora === 'caatinga_cactus') {
        folColor.setHex(0x65a30d);
      } else {
        folColor.setHex(placed % 2 === 0 ? 0x2f6b29 : 0x3f8233);
      }
      canopyInst.setColorAt(placed, folColor);
      placed++;
    }

    trunkInst.count = placed;
    canopyInst.count = placed;
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    group.add(trunkInst);
    group.add(canopyInst);
  }

  // Geological Rock Boulders
  if (recipe.rockCount > 0) {
    const rCount = isSoftwareGl ? Math.min(20, recipe.rockCount) : recipe.rockCount;
    const rockGeo = track(new THREE.DodecahedronGeometry(1.1, 0));
    const rockMat = track(new THREE.MeshStandardMaterial({ color: recipe.groundRock, roughness: 0.94 }));
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rCount; i++) {
      const ang = i * 1.97;
      const dist = 10 + (i / rCount) * 48;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      const ry = groundHeightAt(rx, rz);
      const sc = 0.65 + (i % 5) * 0.45;
      dummy.position.set(rx, ry + sc * 0.35, rz);
      dummy.scale.set(sc * 1.2, sc * 0.85, sc);
      dummy.rotation.set(i * 0.4, i * 1.1, i * 0.2);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    }
    rockInst.instanceMatrix.needsUpdate = true;
    rockInst.computeBoundingSphere();
    group.add(rockInst);
  }

  // -------------------------------------------------------------------------
  // 5. AUTHENTIC HOUSES & DWELLINGS ("CASAS E MORADIAS") IN EVERY SCENARIO
  // -------------------------------------------------------------------------
  const houseWindowMats: THREE.MeshStandardMaterial[] = [];
  const houseLanternMats: THREE.MeshStandardMaterial[] = [];
  const houseLanternLights: THREE.PointLight[] = [];

  // Select 4 well-spaced habitable house anchors respecting water & cliffs
  const candidateAnchors: Array<[number, number, number]> = [
    [recipe.spawnXZ[0] - 8.5, recipe.spawnXZ[1] - 5.5, 0.35],
    [recipe.spawnXZ[0] + 8.5, recipe.spawnXZ[1] - 4.5, -0.45],
    [recipe.spawnXZ[0] - 11.5, recipe.spawnXZ[1] + 5.0, 0.7],
    [recipe.spawnXZ[0] + 11.5, recipe.spawnXZ[1] + 5.5, -0.8],
  ];

  // Override anchors for narrow waterways / overwater bungalows / straits / islands
  if (featureId === 'atois') {
    candidateAnchors[0] = [19, -8, -1.3];
    candidateAnchors[1] = [12, 0, -1.6]; // overwater lagoon
    candidateAnchors[2] = [10, 8, -1.8]; // overwater lagoon
    candidateAnchors[3] = [21, 10, -0.8];
  } else if (featureId === 'recifes_coral') {
    candidateAnchors[0] = [-10, 14, 0.1];
    candidateAnchors[1] = [10, 14, -0.15];
    candidateAnchors[2] = [-6, 4, 0.05]; // on pier over coral water
    candidateAnchors[3] = [7, 2, -0.1]; // over coral water
  } else if (featureId === 'fiordes' || featureId === 'estreitos') {
    candidateAnchors[0] = [-16, -6, 1.45];
    candidateAnchors[1] = [-17, 6, 1.55];
    candidateAnchors[2] = [16, -4, -1.45];
    candidateAnchors[3] = [17, 8, -1.55];
  } else if (featureId === 'cavernas' || featureId === 'grutas') {
    candidateAnchors[0] = [-9.5, -4, 0.5];
    candidateAnchors[1] = [9.5, -4, -0.5];
    candidateAnchors[2] = [-14, 9, 0.75];
    candidateAnchors[3] = [14, 10, -0.7];
  }

  const enterableBuildings: EnterableBuildingTarget[] = [];
  const enterableMeshes: THREE.Object3D[] = [];
  const mapDwellingToArchetype = (style: DwellingStyle): BuildingInteriorArchetype => {
    switch (style) {
      case 'alpine_chalet':
      case 'nordic_fjord':
        return 'alpine_chalet';
      case 'beach_tropical':
      case 'overwater_bungalow':
      case 'palafita_river':
        return 'tropical_bungalow';
      case 'adobe_desert':
      case 'salt_block':
      case 'sertao_taipa':
      case 'troglodyte_cave':
        return 'adobe_desert';
      case 'polar_dome_igloo':
      case 'permafrost_stilt':
      case 'geothermal_lodge':
        return 'polar_research';
      case 'stone_highland':
        return 'stone_observatory';
      case 'ranch_estancia':
        return 'farmhouse';
      case 'yurt_steppe':
        return 'yurt_camp';
      default:
        return 'residential_house';
    }
  };
  const dwellingArchetype = mapDwellingToArchetype(recipe.dwelling);
  const dwellingLabelPrefix: Record<BuildingInteriorArchetype, string> = {
    residential_house: 'Residência Local',
    apartment_midrise: 'Edifício Residencial',
    skyscraper_office: 'Edifício Comercial',
    tv_studio: 'Estúdio de TV',
    farmhouse: 'Estância & Fazenda',
    barn_loft: 'Celeiro & Alojamento',
    coastal_villa: 'Vila Costeira',
    alpine_chalet: 'Chalé Alpino / Nórdico',
    tropical_bungalow: 'Bangalô / Casa Costeira',
    adobe_desert: 'Casa Térrea / Adobe',
    polar_lodge: 'Base Polar',
    polar_research: 'Estação & Abrigo Polar',
    stone_observatory: 'Casa de Pedra / Observatório',
    troglodyte_lodge: 'Moradia Troglodita',
    yurt_camp: 'Yurt / Refúgio Nômade',
    lighthouse: 'Farol Costeiro',
  };

  candidateAnchors.forEach(([hx, hz, rot], idx) => {
    let hy = groundHeightAt(hx, hz);
    // Keep houses above water level if not a stilt/overwater dwelling
    if (
      recipe.water !== 'none' &&
      recipe.dwelling !== 'overwater_bungalow' &&
      recipe.dwelling !== 'palafita_river' &&
      hy < waterY + 0.35
    ) {
      hy = waterY + 0.45;
    } else if (
      (recipe.dwelling === 'overwater_bungalow' || recipe.dwelling === 'palafita_river') &&
      hy < waterY - 0.6
    ) {
      hy = waterY - 0.55;
    }

    const sc = 0.95 + (idx % 2) * 0.12;
    const built = createGeoDwellingGroup(
      recipe.dwelling,
      hx,
      hz,
      hy,
      rot,
      sc,
      idx,
      isSoftwareGl
    );
    const buildingId = `geo-${featureId}-house-${idx}`;
    const floors =
      recipe.dwelling === 'polar_dome_igloo' || recipe.dwelling === 'yurt_steppe' ? 1 : 2;
    if (floors >= 2) {
      const esc = createExteriorFireEscapeGroup({
        buildingHeight: 3.3,
        floors: 2,
        scale: 0.72 * sc,
        trackGeo: track,
        trackMat: track,
      });
      esc.position.set(2.05 * sc, 0.3, 0);
      built.group.add(esc);
    }

    built.group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.enterableBuildingId = buildingId;
        enterableMeshes.push(child);
      }
    });

    group.add(built.group);
    obstacles.push(built.obstacle);
    houseWindowMats.push(...built.windowMats);
    houseLanternMats.push(...built.lanternMats);
    houseLanternLights.push(...built.lanternLights);

    const doorOffset = 2.85 * sc;
    enterableBuildings.push({
      id: buildingId,
      name: `${dwellingLabelPrefix[dwellingArchetype]} #${idx + 1}`,
      archetype: dwellingArchetype,
      floors,
      doorWorldX: hx + Math.sin(rot) * doorOffset,
      doorWorldY: hy,
      doorWorldZ: hz + Math.cos(rot) * doorOffset,
      doorYaw: rot,
      footprintW: 4.2 * sc,
      footprintD: 3.6 * sc,
      cx: hx,
      cy: hy,
      cz: hz,
      height: floors * 3.2,
    });
  });

  // -------------------------------------------------------------------------
  // 6. EXTRA HUMAN LANDMARKS: LIGHTHOUSE, WOODEN BRIDGES/PIERS & BOATS
  // -------------------------------------------------------------------------
  let lighthouseBeam: THREE.Mesh | null = null;
  if (recipe.hasLighthouse) {
    const lx = featureId === 'estreitos' ? -15 : 0;
    const lz = featureId === 'estreitos' ? -12 : featureId === 'cabos' || featureId === 'peninsulas' ? -16 : -14;
    const ly = groundHeightAt(lx, lz);
    const lhBaseY = Math.max(waterY + 0.4, ly);
    const lhGroup = new THREE.Group();
    lhGroup.position.set(lx, lhBaseY, lz);

    const base = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.1, 1.65, 8.5, 14)),
      track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }))
    );
    base.position.y = 4.25;
    base.castShadow = true;
    base.userData.enterableBuildingId = 'geo-lighthouse';
    lhGroup.add(base);
    enterableMeshes.push(base);

    const stripe = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.26, 1.42, 2.2, 14)),
      track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 }))
    );
    stripe.position.y = 4.6;
    stripe.userData.enterableBuildingId = 'geo-lighthouse';
    lhGroup.add(stripe);
    enterableMeshes.push(stripe);

    const lhDoor = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.95, 1.9, 0.25)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }))
    );
    lhDoor.position.set(0, 0.95, 1.56);
    lhDoor.userData.enterableBuildingId = 'geo-lighthouse';
    lhGroup.add(lhDoor);
    enterableMeshes.push(lhDoor);

    const lhEscape = createExteriorFireEscapeGroup({
      buildingHeight: 8.4,
      floors: 4,
      scale: 0.8,
      trackGeo: track,
      trackMat: track,
    });
    lhEscape.position.set(1.48, 0, 0);
    lhGroup.add(lhEscape);

    const beaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfde047,
        emissiveIntensity: 1.5,
      })
    );
    const beacon = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 0.85, 1.1, 12)), beaconMat);
    beacon.position.y = 9.0;
    lhGroup.add(beacon);

    lighthouseBeam = new THREE.Mesh(
      track(new THREE.ConeGeometry(4.5, 22, 12, 1, true)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    lighthouseBeam.rotation.z = Math.PI / 2;
    lighthouseBeam.position.set(11, 9.0, 0);
    lhGroup.add(lighthouseBeam);

    const cap = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.1, 1.1, 12)),
      track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }))
    );
    cap.position.y = 10.05;
    lhGroup.add(cap);
    lhGroup.traverse((ch) => {
      ch.userData.enterableBuildingId = 'geo-lighthouse';
    });
    group.add(lhGroup);
    obstacles.push({ minX: lx - 1.8, maxX: lx + 1.8, minZ: lz - 1.8, maxZ: lz + 1.8 });
    enterableBuildings.push({
      id: 'geo-lighthouse',
      name: 'Farol Costeiro & Lanterna',
      archetype: 'lighthouse',
      floors: 4,
      doorWorldX: lx,
      doorWorldY: lhBaseY,
      doorWorldZ: lz + 2.4,
      doorYaw: 0,
      footprintW: 3.4,
      footprintD: 3.4,
      cx: lx,
      cy: lhBaseY,
      cz: lz,
      height: 10.6,
    });
  }

  // Wooden Bridge / Pier
  if (recipe.hasBridge || featureId === 'atois' || featureId === 'recifes_coral') {
    const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x7c4e28, roughness: 0.88 }));
    const bx = featureId === 'atois' ? 14 : 0;
    const bz = featureId === 'atois' ? 4 : featureId === 'recifes_coral' ? 6 : 0;
    const by = recipe.water !== 'none' ? waterY + 1.1 : Math.max(0.4, groundHeightAt(bx, bz) + 0.5);
    const bridgeDeck = new THREE.Mesh(track(new THREE.BoxGeometry(16, 0.35, 2.8)), woodMat);
    bridgeDeck.position.set(bx, by, bz);
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    group.add(bridgeDeck);
  }

  // Traditional Boats / Canoes on Water
  if (recipe.hasBoats && recipe.water !== 'none') {
    const hullMat = track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 }));
    const trimMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    const boatSpots: Array<[number, number, number]> = [
      [-5, -9, 0.4],
      [7, -13, -0.6],
    ];
    boatSpots.forEach(([bx, bz, rot], idx) => {
      const bGroup = new THREE.Group();
      const hull = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.65, 4.2)), hullMat);
      hull.castShadow = true;
      bGroup.add(hull);
      const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.7, 1.4)), trimMat);
      cabin.position.set(0, 0.6, -0.3);
      bGroup.add(cabin);
      const baseY = waterY + 0.1;
      bGroup.position.set(bx, baseY, bz);
      bGroup.rotation.y = rot;
      group.add(bGroup);
      animatedBoats.push({ group: bGroup, baseY, phase: idx * 2.1 });
    });
  }

  // Safe Spawn Height
  const [sx, sz] = recipe.spawnXZ;
  const sy = Math.max(
    recipe.water !== 'none' ? waterY + 0.5 : -20,
    groundHeightAt(sx, sz)
  );

  // -------------------------------------------------------------------------
  // 6B. HYPER-REALISTIC RESIDENTS & EXPLORERS (GROUNDED ON DRY TERRAIN)
  // -------------------------------------------------------------------------
  const geoHumanPool = createHumanGeometryPool();
  const geoPeople: Array<{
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

  const minDryGroundY = recipe.water !== 'none' ? waterBaseY + 0.35 : -999;
  const findDrySpot = (baseX: number, baseZ: number, seed: number): [number, number] => {
    for (let attempt = 0; attempt < 24; attempt++) {
      const ang = (attempt / 24) * Math.PI * 2 + seed;
      const rad = attempt === 0 ? 0 : 1.8 + (attempt % 6) * 2.2;
      const cx = baseX + Math.cos(ang) * rad;
      const cz = baseZ + Math.sin(ang) * rad;
      if (groundHeightAt(cx, cz) > minDryGroundY) {
        return [cx, cz];
      }
    }
    return [sx, sz];
  };

  const geoOutfitPalette = [0xe11d48, 0x0284c7, 0xd97706, 0x16a34a, 0x7c3aed, 0x0f766e, 0xf59e0b, 0x334155];
  const isColdBiome = Boolean(
    recipe.hasSnowCaps ||
      recipe.hasGlacier ||
      recipe.hasIcebergs ||
      recipe.hasIgloos ||
      recipe.flora === 'taiga_snow' ||
      recipe.flora === 'tundra_shrubs' ||
      recipe.dwelling === 'polar_dome_igloo' ||
      recipe.dwelling === 'alpine_chalet'
  );

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.35;
    const rad = 3.2 + (i % 3) * 2.8;
    const [px, pz] = findDrySpot(sx + Math.cos(angle) * rad, sz + Math.sin(angle) * rad, i * 1.9);
    const isWalker = i < 4;

    let waypoints: Array<[number, number]> | undefined;
    if (isWalker) {
      const wp0: [number, number] = [px, pz];
      const wp1 = findDrySpot(px + Math.cos(angle + 0.9) * 6.5, pz + Math.sin(angle + 0.9) * 6.5, i + 10);
      const wp2 = findDrySpot(sx - Math.cos(angle) * 5.0, sz - Math.sin(angle) * 5.0, i + 20);
      waypoints = [wp0, wp1, wp2];
    }

    const idleMode: HumanBehaviorMode =
      i === 4 || i === 5 ? 'idle_talk' : i === 6 ? 'record_camera' : 'observe_sun';

    const human = createHyperRealisticHumanMesh(geoHumanPool, {
      seed: 420 + i * 17,
      shirtHex: geoOutfitPalette[i % geoOutfitPalette.length],
      hairStyle: isColdBiome ? 'beanie' : i % 3 === 0 ? 'long' : 'short',
      hasBackpack: isWalker || i === 6,
      hasPhoneCamera: idleMode === 'record_camera',
      castShadow: !isSoftwareGl && i < 4,
    });

    const gy = Math.max(minDryGroundY, groundHeightAt(px, pz));
    human.root.position.set(px, gy, pz);
    const initYaw =
      i === 4 ? angle + 0.5 : i === 5 ? angle + 0.5 + Math.PI : Math.atan2(-px, -pz);
    human.root.rotation.y = initYaw;
    group.add(human.root);

    geoPeople.push({
      human,
      waypoints,
      wpIdx: 1,
      posX: px,
      posZ: pz,
      yaw: initYaw,
      speedMps: humanWalkSpeedFromSeed(i + 51, i === 7),
      walkPhase: i * 1.1,
      idleMode,
      phaseOffset: i * 1.3,
    });
  }

  // -------------------------------------------------------------------------
  // 7. RUNTIME STATE UPDATER & DISPOSE
  // -------------------------------------------------------------------------
  return {
    featureId,
    cityGroup: group,
    obstacles,
    enterableBuildings,
    enterableMeshes,
    spawnPoint: [sx, sy, sz],
    horizonHex: recipe.horizonHex,
    groundHeightAt,
    updateCityState: (solarAltitudeDeg: number, elapsedSec: number, deltaSec?: number) => {
      const nightOn = solarAltitudeDeg <= -3.0;
      const winEmissive = nightOn ? 1.35 : 0.0;
      const lantEmissive = nightOn ? 1.8 : 0.0;
      const lightInt = nightOn ? 2.6 : 0.0;

      for (const m of houseWindowMats) m.emissiveIntensity = winEmissive;
      for (const m of houseLanternMats) m.emissiveIntensity = lantEmissive;
      for (const l of houseLanternLights) l.intensity = lightInt;

      if (waterMesh) {
        waterMesh.position.y = waterBaseY + Math.sin(elapsedSec * 1.4) * 0.045;
      }

      for (const b of animatedBoats) {
        b.group.position.y = b.baseY + Math.sin(elapsedSec * 1.7 + b.phase) * 0.065;
        b.group.rotation.z = Math.sin(elapsedSec * 1.3 + b.phase) * 0.035;
      }

      for (const berg of animatedIcebergs) {
        berg.mesh.position.y = -0.3 + Math.sin(elapsedSec * 0.6 + berg.phase) * 0.14;
        berg.mesh.rotation.z = Math.sin(elapsedSec * 0.45 + berg.phase) * 0.018;
      }

      if (lavaMat) {
        lavaMat.emissiveIntensity = 1.9 + Math.sin(elapsedSec * 3.1) * 0.45;
      }

      if (waterfallDropMat) {
        waterfallDropMat.opacity = 0.76 + Math.sin(elapsedSec * 7.0) * 0.08;
      }

      if (sprayParticles) {
        const pos = sprayParticles.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          let py = pos.getY(i) + 0.08;
          if (py > 5.8) py = 0.1;
          pos.setY(i, py);
        }
        pos.needsUpdate = true;
      }

      if (geyserCoreMesh) {
        const cycle = (Math.sin(elapsedSec * 0.9) + 1) * 0.5;
        const eruptScale = 0.25 + Math.pow(cycle, 1.8) * 1.15;
        geyserCoreMesh.scale.set(1, eruptScale, 1);
        geyserCoreMesh.position.y = 1.2 + eruptScale * 7.5;
      }

      if (geyserSprayParticles) {
        const pos = geyserSprayParticles.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          let py = pos.getY(i) + 0.18;
          if (py > 18) py = 2.0;
          pos.setY(i, py);
        }
        pos.needsUpdate = true;
      }

      for (let i = 0; i < mistPlumes.length; i++) {
        mistPlumes[i].position.y = 1.5 + ((elapsedSec * 0.55 + i * 0.7) % 3.2);
      }

      if (lighthouseBeam) {
        lighthouseBeam.rotation.y = elapsedSec * 1.1;
        lighthouseBeam.visible = nightOn || solarAltitudeDeg < 3;
      }

      // Hyper-realistic grounded explorers & locals
      const dt = Math.max(0.001, Math.min(0.1, deltaSec || 0.016));
      for (let i = 0; i < geoPeople.length; i++) {
        const gp = geoPeople[i];
        if (gp.waypoints && gp.waypoints.length >= 2) {
          const [tx, tz] = gp.waypoints[gp.wpIdx];
          const dx = tx - gp.posX;
          const dz = tz - gp.posZ;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.25) {
            gp.wpIdx = (gp.wpIdx + 1) % gp.waypoints.length;
          } else {
            const step = Math.min(dist, gp.speedMps * dt);
            const nextX = gp.posX + (dx / dist) * step;
            const nextZ = gp.posZ + (dz / dist) * step;
            if (groundHeightAt(nextX, nextZ) > minDryGroundY - 0.15) {
              gp.posX = nextX;
              gp.posZ = nextZ;
            } else {
              gp.wpIdx = (gp.wpIdx + 1) % gp.waypoints.length;
            }
            const targetYaw = Math.atan2(dx, dz);
            let diff = (targetYaw - gp.yaw) % (Math.PI * 2);
            if (diff > Math.PI) diff -= Math.PI * 2;
            if (diff < -Math.PI) diff += Math.PI * 2;
            gp.yaw += diff * Math.min(1, dt * 6);
            gp.walkPhase += gp.speedMps * dt * 3.85;
          }
          const gy = Math.max(minDryGroundY, groundHeightAt(gp.posX, gp.posZ));
          gp.human.root.position.set(gp.posX, gy, gp.posZ);
          gp.human.root.rotation.y = gp.yaw;
          animateHyperRealisticHuman(gp.human, {
            mode: 'walk',
            elapsedSec,
            walkPhase: gp.walkPhase,
            phaseOffset: gp.phaseOffset,
          });
        } else {
          if (gp.human.phoneScreen) gp.human.phoneScreen.visible = gp.idleMode === 'record_camera';
          animateHyperRealisticHuman(gp.human, {
            mode: gp.idleMode,
            elapsedSec,
            walkPhase: 0,
            phaseOffset: gp.phaseOffset,
          });
        }
      }

      return { ew: 'green', ns: 'red' };
    },
    dispose: () => {
      geoHumanPool.dispose();
      for (const item of disposables) {
        item.dispose();
      }
      for (const m of houseWindowMats) m.dispose();
      for (const m of houseLanternMats) m.dispose();
    },
  };
}
