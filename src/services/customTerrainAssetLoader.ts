import * as THREE from 'three';
import {
  CustomTerrainAssetManifest,
  LoadedTerrainAssetSummary,
  RealCityData,
  TerrainAssetLoadState,
  TerrainSculptLobe,
} from '../types/solar';
import { RealCityGeographyProfile } from './realCityGeographyService';

export const BUILTIN_TERRAIN_MANIFESTS: Record<string, CustomTerrainAssetManifest> = {
  pao_de_acucar: {
    id: 'pao_de_acucar',
    name: 'Complexo Pão de Açúcar & Morro da Urca (396 m)',
    landmarkKind: 'pao_de_acucar',
    regionLabel: 'Urca / Praia Vermelha, Rio de Janeiro',
    latitude: -22.9492,
    longitude: -43.1546,
    referenceElevationAslM: 396,
    reliefScale: 1.0,
    hasCableCar: true,
    lobes: [
      {
        id: 'morro_da_urca',
        label: 'Morro da Urca (220 m)',
        cx: -82,
        cz: -8,
        radiusX: 112,
        radiusZ: 96,
        rotationRad: 0.25,
        summitElevationAslM: 220,
        sharpness: 1.7,
        flatTopRatio: 0.22,
        rockColorHex: 0x6b7280,
        vegetationColorHex: 0x1b5228,
      },
      {
        id: 'pao_de_acucar_dome',
        label: 'Pão de Açúcar (396 m)',
        cx: 68,
        cz: 14,
        radiusX: 98,
        radiusZ: 88,
        rotationRad: -0.3,
        summitElevationAslM: 396,
        sharpness: 2.35,
        flatTopRatio: 0.08,
        rockColorHex: 0x717885,
        vegetationColorHex: 0x1e5629,
      },
      {
        id: 'cara_de_cao',
        label: 'Morro Cara de Cão (98 m)',
        cx: -175,
        cz: 42,
        radiusX: 78,
        radiusZ: 68,
        rotationRad: 0.1,
        summitElevationAslM: 98,
        sharpness: 1.5,
        flatTopRatio: 0.15,
        rockColorHex: 0x64748b,
        vegetationColorHex: 0x1f5a2c,
      },
    ],
  },
  cristo_redentor: {
    id: 'cristo_redentor',
    name: 'Morro do Corcovado & Cristo Redentor (710 m)',
    landmarkKind: 'cristo_redentor',
    regionLabel: 'Parque Nacional da Tijuca, Rio de Janeiro',
    latitude: -22.9519,
    longitude: -43.2105,
    referenceElevationAslM: 710,
    reliefScale: 0.72,
    lobes: [
      {
        id: 'corcovado_peak',
        label: 'Morro do Corcovado (710 m)',
        cx: 0,
        cz: 0,
        radiusX: 185,
        radiusZ: 170,
        summitElevationAslM: 710,
        sharpness: 2.1,
        flatTopRatio: 0.08,
        rockColorHex: 0x6b7280,
        vegetationColorHex: 0x16532a,
      },
      {
        id: 'paineiras_ridge',
        label: 'Crista das Paineiras (485 m)',
        cx: -140,
        cz: 80,
        radiusX: 135,
        radiusZ: 105,
        rotationRad: 0.45,
        summitElevationAslM: 485,
        sharpness: 1.4,
        flatTopRatio: 0.12,
        rockColorHex: 0x57606f,
        vegetationColorHex: 0x1d5b30,
      },
    ],
  },
  copacabana_beach: {
    id: 'copacabana_beach',
    name: 'Orla de Copacabana, Morro do Leme & Cabritos (370 m)',
    landmarkKind: 'copacabana_beach',
    regionLabel: 'Copacabana, Rio de Janeiro',
    latitude: -22.9714,
    longitude: -43.1823,
    referenceElevationAslM: 370,
    reliefScale: 0.85,
    lobes: [
      {
        id: 'morro_do_leme',
        label: 'Morro do Leme (124 m)',
        cx: 265,
        cz: -35,
        radiusX: 95,
        radiusZ: 80,
        summitElevationAslM: 124,
        sharpness: 1.85,
        flatTopRatio: 0.12,
        rockColorHex: 0x6b7280,
        vegetationColorHex: 0x1c592a,
      },
      {
        id: 'morro_dos_cabritos',
        label: 'Morro dos Cabritos (370 m)',
        cx: -245,
        cz: -185,
        radiusX: 145,
        radiusZ: 125,
        summitElevationAslM: 370,
        sharpness: 1.65,
        flatTopRatio: 0.1,
        rockColorHex: 0x64748b,
        vegetationColorHex: 0x1b5228,
      },
    ],
  },
  serra_da_estrela: {
    id: 'serra_da_estrela',
    name: 'Maciço da Serra da Estrela & Torre (1.993 m)',
    landmarkKind: 'serra_da_estrela',
    regionLabel: 'Beira Alta, Portugal',
    latitude: 40.3219,
    longitude: -7.6129,
    referenceElevationAslM: 1993,
    reliefScale: 0.62,
    lobes: [
      {
        id: 'planalto_torre',
        label: 'Planalto da Torre (1.993 m)',
        cx: 0,
        cz: -25,
        radiusX: 290,
        radiusZ: 225,
        rotationRad: 0.2,
        summitElevationAslM: 1993,
        sharpness: 1.45,
        flatTopRatio: 0.24,
        rockColorHex: 0x6b7280,
        vegetationColorHex: 0x3b5c34,
      },
      {
        id: 'cantaro_magro',
        label: 'Cântaro Magro (1.928 m)',
        cx: 220,
        cz: 45,
        radiusX: 150,
        radiusZ: 125,
        rotationRad: -0.35,
        summitElevationAslM: 1928,
        sharpness: 2.25,
        flatTopRatio: 0.05,
        rockColorHex: 0x7c8594,
        vegetationColorHex: 0x415e38,
      },
    ],
  },
  table_mountain: {
    id: 'table_mountain',
    name: "Maciço Table Mountain & Lion's Head (1.085 m)",
    landmarkKind: 'table_mountain',
    regionLabel: 'Cidade do Cabo, África do Sul',
    latitude: -33.9628,
    longitude: 18.4098,
    referenceElevationAslM: 1085,
    reliefScale: 0.55,
    lobes: [
      {
        id: 'table_plateau',
        label: 'Table Mountain Plateau (1.085 m)',
        cx: 0,
        cz: 0,
        radiusX: 280,
        radiusZ: 145,
        rotationRad: 0.12,
        summitElevationAslM: 1085,
        sharpness: 1.9,
        flatTopRatio: 0.68,
        rockColorHex: 0x8b7e74,
        vegetationColorHex: 0x2d5932,
      },
      {
        id: 'lions_head',
        label: "Lion's Head (669 m)",
        cx: -265,
        cz: -65,
        radiusX: 98,
        radiusZ: 92,
        summitElevationAslM: 669,
        sharpness: 2.2,
        flatTopRatio: 0.08,
        rockColorHex: 0x7a746e,
        vegetationColorHex: 0x2a5730,
      },
    ],
  },
  mount_fuji_tokyo: {
    id: 'mount_fuji_tokyo',
    name: 'Monte Fuji (3.776 m) & Baía de Tóquio',
    landmarkKind: 'mount_fuji_tokyo',
    regionLabel: 'Honshu, Japão',
    latitude: 35.3606,
    longitude: 138.7274,
    referenceElevationAslM: 3776,
    reliefScale: 0.25,
    lobes: [
      {
        id: 'fuji_cone',
        label: 'Monte Fuji (3.776 m)',
        cx: -220,
        cz: -180,
        radiusX: 330,
        radiusZ: 330,
        summitElevationAslM: 3776,
        sharpness: 1.6,
        flatTopRatio: 0.1,
        rockColorHex: 0x525866,
        vegetationColorHex: 0x23492c,
      },
    ],
  },
  acropolis_parthenon: {
    id: 'acropolis_parthenon',
    name: 'Rocha da Acrópole & Partenon (156 m)',
    landmarkKind: 'acropolis_parthenon',
    regionLabel: 'Atenas, Grécia',
    latitude: 37.9715,
    longitude: 23.7257,
    referenceElevationAslM: 156,
    reliefScale: 0.9,
    lobes: [
      {
        id: 'acropolis_rock',
        label: 'Acrópole de Atenas (156 m)',
        cx: 0,
        cz: 0,
        radiusX: 128,
        radiusZ: 88,
        summitElevationAslM: 156,
        sharpness: 2.4,
        flatTopRatio: 0.64,
        rockColorHex: 0xc2b9a7,
        vegetationColorHex: 0x3b5e36,
      },
    ],
  },
  pyramids_giza: {
    id: 'pyramids_giza',
    name: 'Planalto de Gizé & Grandes Pirâmides (65 m)',
    landmarkKind: 'pyramids_giza',
    regionLabel: 'Gizé, Egito',
    latitude: 29.9792,
    longitude: 31.1342,
    referenceElevationAslM: 65,
    reliefScale: 0.9,
    lobes: [
      {
        id: 'giza_plateau',
        label: 'Planalto Calcário de Gizé (65 m)',
        cx: 0,
        cz: 0,
        radiusX: 255,
        radiusZ: 215,
        summitElevationAslM: 65,
        sharpness: 1.5,
        flatTopRatio: 0.58,
        rockColorHex: 0xd9b372,
        vegetationColorHex: 0xc89b5a,
      },
    ],
  },
};

export const SAMPLE_CUSTOM_TERRAIN_MANIFEST: CustomTerrainAssetManifest = {
  id: 'custom_pao_de_acucar_alta_precisao',
  name: 'Pão de Açúcar + Morro da Urca (Ativo Customizado DEM)',
  landmarkKind: 'pao_de_acucar',
  regionLabel: 'Rio de Janeiro — Urca (396 m)',
  latitude: -22.9492,
  longitude: -43.1546,
  referenceElevationAslM: 396,
  reliefScale: 1.0,
  hasCableCar: true,
  lobes: [
    {
      id: 'urca_custom',
      label: 'Morro da Urca (220 m)',
      cx: -82,
      cz: -8,
      radiusX: 112,
      radiusZ: 96,
      summitElevationAslM: 220,
      sharpness: 1.7,
      flatTopRatio: 0.22,
    },
    {
      id: 'pao_custom',
      label: 'Pão de Açúcar (396 m)',
      cx: 68,
      cz: 14,
      radiusX: 98,
      radiusZ: 88,
      summitElevationAslM: 396,
      sharpness: 2.35,
      flatTopRatio: 0.08,
    },
  ],
};

export function parseCustomTerrainManifestJson(rawJson: string): CustomTerrainAssetManifest {
  const parsed = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON de ativo de terreno inválido.');
  }
  const name = String(parsed.name || '').trim();
  if (!name) {
    throw new Error('O ativo customizado precisa informar um campo "name".');
  }
  const rawLobes = Array.isArray(parsed.lobes) ? parsed.lobes : [];
  if (rawLobes.length === 0) {
    throw new Error('O ativo customizado precisa de ao menos 1 elevação em "lobes".');
  }
  const lobes: TerrainSculptLobe[] = rawLobes.slice(0, 16).map((l: any, idx: number) => ({
    id: String(l.id || `lobe_${idx}`),
    label: l.label ? String(l.label) : undefined,
    cx: Number.isFinite(Number(l.cx)) ? Math.max(-50000, Math.min(50000, Number(l.cx))) : 0,
    cz: Number.isFinite(Number(l.cz)) ? Math.max(-50000, Math.min(50000, Number(l.cz))) : 0,
    radiusX: Number.isFinite(Number(l.radiusX)) ? Math.max(20, Math.min(2500, Number(l.radiusX))) : 110,
    radiusZ: Number.isFinite(Number(l.radiusZ)) ? Math.max(20, Math.min(2500, Number(l.radiusZ))) : 110,
    rotationRad: Number.isFinite(Number(l.rotationRad)) ? Number(l.rotationRad) : 0,
    summitElevationAslM: Number.isFinite(Number(l.summitElevationAslM))
      ? Math.max(-50, Math.min(8850, Number(l.summitElevationAslM)))
      : 396,
    sharpness: Number.isFinite(Number(l.sharpness)) ? Math.max(0.6, Math.min(4.0, Number(l.sharpness))) : 1.8,
    flatTopRatio: Number.isFinite(Number(l.flatTopRatio))
      ? Math.max(0.0, Math.min(0.85, Number(l.flatTopRatio)))
      : 0.12,
    rockColorHex: Number.isFinite(Number(l.rockColorHex)) ? Number(l.rockColorHex) : undefined,
    vegetationColorHex: Number.isFinite(Number(l.vegetationColorHex))
      ? Number(l.vegetationColorHex)
      : undefined,
  }));

  return {
    id: String(parsed.id || `custom_${Date.now()}`),
    name,
    landmarkKind: parsed.landmarkKind ? String(parsed.landmarkKind) : undefined,
    regionLabel: parsed.regionLabel ? String(parsed.regionLabel) : undefined,
    latitude: Number.isFinite(Number(parsed.latitude)) ? Number(parsed.latitude) : undefined,
    longitude: Number.isFinite(Number(parsed.longitude)) ? Number(parsed.longitude) : undefined,
    referenceElevationAslM: Number.isFinite(Number(parsed.referenceElevationAslM))
      ? Number(parsed.referenceElevationAslM)
      : Math.max(...lobes.map((l) => l.summitElevationAslM)),
    reliefScale: Number.isFinite(Number(parsed.reliefScale))
      ? Math.max(0.15, Math.min(2.5, Number(parsed.reliefScale)))
      : 0.85,
    hasCableCar: Boolean(parsed.hasCableCar),
    lobes,
  };
}

export async function fetchRealPointElevations(
  coords: Array<{ lat: number; lng: number }>,
  signal?: AbortSignal
): Promise<number[]> {
  if (coords.length === 0) return [];
  const batch = coords.slice(0, 100);
  try {
    const lats = batch.map((c) => c.lat.toFixed(5)).join(',');
    const lngs = batch.map((c) => c.lng.toFixed(5)).join(',');
    const res = await fetch(
      `/api/elevation?lats=${encodeURIComponent(lats)}&lngs=${encodeURIComponent(lngs)}`,
      { signal }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.elevations) ? json.elevations.map(Number) : [];
  } catch {
    return [];
  }
}

export interface PositionedTerrainAsset {
  manifest: CustomTerrainAssetManifest;
  anchorX: number;
  anchorZ: number;
  yawRad: number;
  source: 'built-in-dem' | 'custom-json';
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

export class IntegratedTerrainHeightSampler {
  private data: RealCityData;
  private profile: RealCityGeographyProfile;
  private innerFlatR: number;
  private outerBlendR: number;
  private assets: PositionedTerrainAsset[] = [];

  constructor(
    data: RealCityData,
    profile: RealCityGeographyProfile,
    innerFlatR: number,
    outerBlendR: number
  ) {
    this.data = data;
    this.profile = profile;
    this.innerFlatR = innerFlatR;
    this.outerBlendR = outerBlendR;
  }

  public setPositionedAssets(assets: PositionedTerrainAsset[]) {
    this.assets = assets;
  }

  public getBaseElevationM(): number {
    return this.data.elevationGrid?.baseElevationM ?? (this.profile.isCoastal ? 3.5 : 15);
  }

  private sampleSingleGridAbs(grid: NonNullable<RealCityData['elevationGrid']>, x: number, z: number): number {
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
    const h00 = grid.values[idx00] ?? grid.baseElevationM;
    const h10 = grid.values[idx10] ?? grid.baseElevationM;
    const h01 = grid.values[idx01] ?? grid.baseElevationM;
    const h11 = grid.values[idx11] ?? grid.baseElevationM;
    const h0 = h00 * (1 - fx) + h10 * fx;
    const h1 = h01 * (1 - fx) + h11 * fx;
    return h0 * (1 - fz) + h1 * fz;
  }

  public sampleDemDeltaM(x: number, z: number): number {
    const inner = this.data.elevationGrid;
    const outer = this.data.outerElevationGrid ?? this.data.regional?.outerElevationGrid;
    const baseElev = inner?.baseElevationM ?? outer?.baseElevationM ?? 0;

    const hasInner = Boolean(inner && inner.values && inner.values.length > 0 && inner.size >= 2);
    const hasOuter = Boolean(outer && outer.values && outer.values.length > 0 && outer.size >= 2);
    if (!hasInner && !hasOuter) return 0;

    if (hasInner && inner) {
      const innerSpan = inner.spanMeters;
      const maxCoord = Math.max(Math.abs(x), Math.abs(z));
      const innerDelta = this.sampleSingleGridAbs(inner, x, z) - baseElev;
      if (!hasOuter || !outer || maxCoord <= innerSpan * 0.72) {
        return innerDelta;
      }
      const outerDelta = this.sampleSingleGridAbs(outer, x, z) - baseElev;
      if (maxCoord >= innerSpan) {
        return outerDelta;
      }
      const blendT = Math.max(0, Math.min(1, (maxCoord - innerSpan * 0.72) / (innerSpan * 0.28)));
      return innerDelta * (1 - blendT) + outerDelta * blendT;
    }

    return hasOuter && outer ? this.sampleSingleGridAbs(outer, x, z) - baseElev : 0;
  }

  private evaluateAssetLobesSceneY(x: number, z: number): number {
    const baseElev = this.getBaseElevationM();
    let maxAssetH = 0;

    for (let ai = 0; ai < this.assets.length; ai++) {
      const asset = this.assets[ai];
      const dxWorld = x - asset.anchorX;
      const dzWorld = z - asset.anchorZ;
      const cosY = Math.cos(-asset.yawRad);
      const sinY = Math.sin(-asset.yawRad);
      const lx = dxWorld * cosY - dzWorld * sinY;
      const lz = dxWorld * sinY + dzWorld * cosY;
      const scale = asset.manifest.reliefScale ?? 0.85;

      for (let li = 0; li < asset.manifest.lobes.length; li++) {
        const lobe = asset.manifest.lobes[li];
        const ldx = lx - lobe.cx;
        const ldz = lz - lobe.cz;
        const rot = -(lobe.rotationRad ?? 0);
        const cr = Math.cos(rot);
        const sr = Math.sin(rot);
        const u = (ldx * cr - ldz * sr) / Math.max(12, lobe.radiusX);
        const v = (ldx * sr + ldz * cr) / Math.max(12, lobe.radiusZ);
        const dNorm = Math.hypot(u, v);
        if (dNorm >= 1.28) continue;

        const flatRatio = lobe.flatTopRatio ?? 0.1;
        let profileFrac = 0;
        if (dNorm <= flatRatio) {
          profileFrac = 1.0;
        } else {
          const t = Math.max(0, Math.min(1, (dNorm - flatRatio) / (1.22 - flatRatio)));
          const sharp = lobe.sharpness ?? 1.8;
          // Smooth granite monolith profile with subtle vertical rock ribs
          const rockRib =
            1 +
            0.035 * Math.sin(Math.atan2(v, u) * 7 + dNorm * 5.0) * (1 - t);
          profileFrac = Math.pow(Math.cos((t * Math.PI) / 2), sharp) * rockRib;
        }

        const relElevM = Math.max(8, lobe.summitElevationAslM - baseElev);
        // Compress monumental 1000m+ world heights gracefully into local playable scale while keeping <450m near 1:0.55..0.68
        const visualPeakH =
          relElevM > 900
            ? (320 + Math.sqrt(relElevM - 900) * 5.5) * Math.min(1.0, scale * 1.15)
            : relElevM * Math.min(1.0, scale * 0.68);
        const h = visualPeakH * Math.max(0, profileFrac);
        if (h > maxAssetH) maxAssetH = h;
      }
    }
    return maxAssetH;
  }

  public sampleSceneY(x: number, z: number): number {
    const r = Math.hypot(x, z);
    const tUrban = Math.max(0, Math.min(1, (r - this.innerFlatR) / Math.max(10, this.outerBlendR - this.innerFlatR)));
    let urbanWeight = tUrban * tUrban * (3 - 2 * tUrban);

    if (this.profile.profileId === 'santos_litoral_50km') {
      // Keep Santos beachfront, Jardim da Orla, Ciclovia, Calçadão, canals, and Orla towers level
      // across the full east-west span, allowing Serra do Mar / Morros hills to rise strictly to the north (z < -240).
      urbanWeight = z >= -240 ? 0 : Math.min(1, (-240 - z) / 220);
    }

    let elevDelta = this.sampleDemDeltaM(x, z) * this.profile.reliefScale;
    const hasRealDem = Boolean(
      (this.data.elevationGrid?.values?.length ?? 0) > 4 ||
      (this.data.outerElevationGrid?.values?.length ?? 0) > 4
    );

    if (!hasRealDem) {
      const ridgeNoise =
        Math.sin(x * 0.0055 + 0.7) * Math.cos(z * 0.0048 - 0.3) * 0.55 +
        Math.sin((x + z) * 0.011) * 0.28 +
        Math.cos((x - z) * 0.018) * 0.17;

      if (this.profile.isMountainous) {
        elevDelta = Math.max(elevDelta, 14 + ridgeNoise * 38) + ridgeNoise * 12;
      } else if (this.profile.ambientBiome === 'desert_dunes') {
        elevDelta = Math.max(-2, elevDelta * 0.55 + (Math.sin(x * 0.014 + z * 0.006) * 10 + 11));
      } else if (Math.abs(elevDelta) < 2 && !this.profile.isCoastal) {
        elevDelta += Math.max(0, ridgeNoise) * 12;
      }
    }

    let y = -0.05 + elevDelta * urbanWeight;

    // Carve ocean basin cleanly only when fallback ocean is active
    const oceanDist = getOceanSignedDist(this.profile, x, z);
    if (this.profile.oceanSide !== 'none' && oceanDist > -35) {
      const seaT = Math.max(0, Math.min(1, (oceanDist + 35) / 70));
      y = y * (1 - seaT) + (-4.2) * seaT;
    }

    // Fuse custom terrain asset sculpted elevation lobes
    const assetH = this.evaluateAssetLobesSceneY(x, z);
    if (assetH > 0.05) {
      const coreShield = r < 95 ? Math.max(0, (r - 55) / 40) : 1;
      y = Math.max(y, assetH * coreShield);
    }

    return y;
  }

  public sampleElevationAslM(x: number, z: number): number {
    const baseElev = this.getBaseElevationM();
    const demDelta = this.sampleDemDeltaM(x, z);
    let bestAsl = baseElev + demDelta;

    for (let ai = 0; ai < this.assets.length; ai++) {
      const asset = this.assets[ai];
      const dxWorld = x - asset.anchorX;
      const dzWorld = z - asset.anchorZ;
      const cosY = Math.cos(-asset.yawRad);
      const sinY = Math.sin(-asset.yawRad);
      const lx = dxWorld * cosY - dzWorld * sinY;
      const lz = dxWorld * sinY + dzWorld * cosY;

      for (let li = 0; li < asset.manifest.lobes.length; li++) {
        const lobe = asset.manifest.lobes[li];
        const ldx = lx - lobe.cx;
        const ldz = lz - lobe.cz;
        const rot = -(lobe.rotationRad ?? 0);
        const cr = Math.cos(rot);
        const sr = Math.sin(rot);
        const u = (ldx * cr - ldz * sr) / Math.max(12, lobe.radiusX);
        const v = (ldx * sr + ldz * cr) / Math.max(12, lobe.radiusZ);
        const dNorm = Math.hypot(u, v);
        if (dNorm >= 1.22) continue;
        const flatRatio = lobe.flatTopRatio ?? 0.1;
        const t = dNorm <= flatRatio ? 0 : Math.max(0, Math.min(1, (dNorm - flatRatio) / (1.22 - flatRatio)));
        const frac = Math.pow(Math.cos((t * Math.PI) / 2), lobe.sharpness ?? 1.8);
        const lobeAsl = baseElev + Math.max(0, lobe.summitElevationAslM - baseElev) * frac;
        if (lobeAsl > bestAsl) bestAsl = lobeAsl;
      }
    }

    const oceanDist = getOceanSignedDist(this.profile, x, z);
    if (this.profile.oceanSide !== 'none' && oceanDist > 12 && bestAsl < baseElev + 5) {
      return 0;
    }
    return Number(bestAsl.toFixed(1));
  }
}

function createProceduralGraniteTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cctx = colCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  cctx.fillStyle = '#6c727d';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Vertical biotite-gneiss rock striations & quartz veins characteristic of Pão de Açúcar
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1.5 + Math.random() * 5;
    const h = 16 + Math.random() * 68;
    const shade = 78 + Math.floor(Math.random() * 68);
    cctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 7}, 0.34)`;
    cctx.fillRect(x, y, w, h);

    const bShade = 60 + Math.floor(Math.random() * 145);
    bctx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.42)`;
    bctx.fillRect(x, y, w, h);
  }

  // Subtle green lichen / Atlantic cliff moss patches
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 14;
    cctx.fillStyle = 'rgba(38, 86, 46, 0.28)';
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 3);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export interface CustomTerrainRuntimeRig {
  group: THREE.Group;
  loadedAssets: LoadedTerrainAssetSummary[];
  animate: (elapsedSec: number, deltaSec: number, isNight: boolean) => void;
  dispose: () => void;
}

export class CustomTerrainAssetLoader {
  private manager: THREE.LoadingManager;
  private disposed = false;

  constructor(onProgress?: (state: TerrainAssetLoadState) => void) {
    this.manager = new THREE.LoadingManager();
    this.manager.onStart = (url) => {
      onProgress?.({
        loading: true,
        progressPct: 12,
        activeLabel: `Carregando ativo de terreno: ${url}`,
        loadedAssets: [],
      });
    };
    this.manager.onProgress = (url, loaded, total) => {
      const pct = total > 0 ? Math.round((loaded / total) * 100) : 100;
      onProgress?.({
        loading: pct < 100,
        progressPct: pct,
        activeLabel: `Integrando altitude DEM e geometria: ${url}`,
        loadedAssets: [],
      });
    };
    this.manager.onError = (url) => {
      onProgress?.({
        loading: false,
        progressPct: 100,
        activeLabel: `Erro ao carregar ${url}`,
        loadedAssets: [],
        error: `Falha ao carregar ativo ${url}`,
      });
    };
  }

  public async loadForCity(
    data: RealCityData,
    profile: RealCityGeographyProfile,
    sampler: IntegratedTerrainHeightSampler,
    terrainGeometry: THREE.BufferGeometry,
    maxAnisotropy: number,
    isSoftwareGl: boolean,
    customManifest?: CustomTerrainAssetManifest | null,
    onProgress?: (state: TerrainAssetLoadState) => void
  ): Promise<CustomTerrainRuntimeRig> {
    const group = new THREE.Group();
    group.name = 'customTerrainAssetsGroup';
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const texs: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      texs.push(t);
      return t;
    };

    const positionedAssets: PositionedTerrainAsset[] = [];

    // 1. Collect built-in landmark terrain packs for this city
    profile.landmarks.forEach((lm) => {
      const manifest = BUILTIN_TERRAIN_MANIFESTS[lm.kind];
      if (manifest) {
        positionedAssets.push({
          manifest,
          anchorX: lm.x,
          anchorZ: lm.z,
          yawRad: lm.yawRad ?? 0,
          source: 'built-in-dem',
        });
      }
    });

    // 2. Attach user-loaded custom JSON terrain asset pack (replace matching kind or place prominently)
    if (customManifest) {
      const existingIdx = positionedAssets.findIndex(
        (a) =>
          customManifest.landmarkKind &&
          a.manifest.landmarkKind === customManifest.landmarkKind
      );
      if (existingIdx >= 0) {
        positionedAssets[existingIdx] = {
          ...positionedAssets[existingIdx],
          manifest: customManifest,
          source: 'custom-json',
        };
      } else {
        positionedAssets.push({
          manifest: customManifest,
          anchorX: 145,
          anchorZ: 155,
          yawRad: -0.25,
          source: 'custom-json',
        });
      }
    }

    const totalSteps = Math.max(1, positionedAssets.length + 2);
    const loadedSummaries: LoadedTerrainAssetSummary[] = [];

    // Simulated THREE.LoadingManager stage 1: DEM elevation calibration
    this.manager.itemStart('open-meteo-dem-elevation');
    onProgress?.({
      loading: true,
      progressPct: 18,
      activeLabel: `Calibrando altitude real (${Math.round(sampler.getBaseElevationM())} m ASL)...`,
      loadedAssets: [],
    });

    // If customManifest has lat/lng and no local elevationGrid, fetch real DEM elevation sample from /api/elevation
    if (customManifest?.latitude !== undefined && customManifest?.longitude !== undefined && !data.elevationGrid) {
      await fetchRealPointElevations([
        { lat: customManifest.latitude, lng: customManifest.longitude },
      ]);
    }
    this.manager.itemEnd('open-meteo-dem-elevation');
    if (this.disposed) {
      return { group, loadedAssets: [], animate: () => {}, dispose: () => {} };
    }

    // Bind positioned terrain assets into the shared TerrainHeightSampler & re-sculpt the ground mesh
    sampler.setPositionedAssets(positionedAssets);

    const posAttr = terrainGeometry.attributes.position as THREE.BufferAttribute;
    const colAttr = terrainGeometry.attributes.color as THREE.BufferAttribute;
    const baseElev = sampler.getBaseElevationM();
    const isDesert = profile.ambientBiome === 'desert_dunes';
    const isSubpolar = profile.ambientBiome === 'polar_fjord';
    const isRainforest = profile.ambientBiome === 'rainforest_river';
    const tmpCol = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = sampler.sampleSceneY(x, z);
      posAttr.setY(i, y);

      const asl = sampler.sampleElevationAslM(x, z);
      const oceanDist = getOceanSignedDist(profile, x, z);
      if (oceanDist > -28 && oceanDist <= 18 && profile.hasBeach && y < 6) {
        tmpCol.setHex(0xe2c385);
      } else if (isDesert) {
        tmpCol.setHex(y > 14 ? 0xd9a76a : 0xc89355);
      } else if (asl >= profile.snowLineElevationM || (isSubpolar && y > 32)) {
        tmpCol.setHex(0xf1f5f9);
      } else if (y > 68) {
        tmpCol.setHex(0x737b88); // Exposed coastal granite & peaks
      } else if (y > 12) {
        tmpCol.setHex(isRainforest ? 0x16532e : 0x26562f);
      } else if (Math.hypot(x, z) < 235) {
        tmpCol.setHex(0x28303b);
      } else {
        tmpCol.setHex(isSubpolar ? 0x475569 : isRainforest ? 0x1d4d2c : 0x325236);
      }
      if (colAttr) {
        colAttr.setXYZ(i, tmpCol.r, tmpCol.g, tmpCol.b);
      }
    }
    posAttr.needsUpdate = true;
    if (colAttr) colAttr.needsUpdate = true;
    terrainGeometry.computeVertexNormals();

    // Generate procedural PBR granite & bump textures once per asset load
    this.manager.itemStart('pbr-granite-textures');
    const { map: graniteMap, bumpMap: graniteBump } = createProceduralGraniteTextures(maxAnisotropy);
    trackTex(graniteMap);
    trackTex(graniteBump);
    const granitePbrMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: graniteMap,
        bumpMap: graniteBump,
        bumpScale: 1.4,
        roughness: 0.88,
        metalness: 0.06,
      })
    );
    const stationMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.15 })
    );
    const darkSteelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.72 })
    );
    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.4 })
    );
    const foliageMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e5c2b, roughness: 0.88, metalness: 0.02 })
    );
    this.manager.itemEnd('pbr-granite-textures');

    const animatedCabins: Array<{
      group: THREE.Group;
      curve: THREE.CatmullRomCurve3;
      phaseOffset: number;
      direction: 1 | -1;
    }> = [];
    const glowMaterials: THREE.MeshStandardMaterial[] = [beaconMat];

    // 3. Yield one micro-frame between asset packs so Three.js LoadingManager reports clean progression
    for (let idx = 0; idx < positionedAssets.length; idx++) {
      const pa = positionedAssets[idx];
      const itemName = pa.manifest.name;
      this.manager.itemStart(itemName);

      // Build sculpted multi-part architectural & natural rigs anchored strictly on sampler.sampleSceneY(x, z)
      const assetGroup = new THREE.Group();
      assetGroup.name = `terrainAsset_${pa.manifest.id}`;

      const transformToWorld = (lx: number, lz: number): [number, number] => {
        const c = Math.cos(pa.yawRad);
        const s = Math.sin(pa.yawRad);
        return [pa.anchorX + lx * c - lz * s, pa.anchorZ + lx * s + lz * c];
      };

      // Build high-detail striated granite summit caps & instanced Mata/rock props for each lobe
      const treePositions: Array<{ x: number; y: number; z: number; scale: number }> = [];
      const rockPositions: Array<{ x: number; y: number; z: number; scale: number }> = [];

      pa.manifest.lobes.forEach((lobe) => {
        const [wx, wz] = transformToWorld(lobe.cx, lobe.cz);
        const summitY = sampler.sampleSceneY(wx, wz);
        const relAsl = Math.max(20, lobe.summitElevationAslM - baseElev);

        // High-detail sculpted granite monolith dome crowning steep coastal monoliths (like Pão de Açúcar)
        if ((lobe.flatTopRatio ?? 0.1) < 0.25 && relAsl > 140) {
          const profilePts: THREE.Vector2[] = [];
          const domeH = Math.max(26, Math.min(72, summitY * 0.34));
          const domeR = Math.max(18, Math.min(46, lobe.radiusX * 0.36));
          for (let k = 0; k <= 8; k++) {
            const t = k / 8;
            const r = domeR * Math.pow(Math.cos((t * Math.PI) / 2), 0.65);
            const yOff = domeH * Math.pow(t, 0.85);
            profilePts.push(new THREE.Vector2(Math.max(0.4, r), yOff));
          }
          const domeGeo = trackGeo(new THREE.LatheGeometry(profilePts, isSoftwareGl ? 14 : 22));
          const domeMesh = new THREE.Mesh(domeGeo, granitePbrMat);
          domeMesh.position.set(wx, Math.max(0, summitY - domeH * 0.88), wz);
          domeMesh.rotation.y = pa.yawRad + (lobe.rotationRad ?? 0);
          domeMesh.castShadow = !isSoftwareGl;
          domeMesh.receiveShadow = !isSoftwareGl;
          assetGroup.add(domeMesh);
        }

        // Scatter lush slope vegetation & coastal boulders clinging directly onto sampler.sampleSceneY(x, z)
        const treeCount = isSoftwareGl ? 12 : 24;
        for (let ti = 0; ti < treeCount; ti++) {
          const ang = (ti / treeCount) * Math.PI * 2 + (ti % 3) * 0.4;
          const distFrac = 0.42 + ((ti * 37) % 100) / 190;
          const txLocal = lobe.cx + Math.cos(ang) * lobe.radiusX * distFrac;
          const tzLocal = lobe.cz + Math.sin(ang) * lobe.radiusZ * distFrac;
          const [twx, twz] = transformToWorld(txLocal, tzLocal);
          const ty = sampler.sampleSceneY(twx, twz);
          if (ty > 3.5 && ty < summitY * 0.72) {
            treePositions.push({ x: twx, y: ty, z: twz, scale: 0.75 + (ti % 5) * 0.18 });
          }
        }

        const rockCount = isSoftwareGl ? 8 : 14;
        for (let ri = 0; ri < rockCount; ri++) {
          const ang = (ri / rockCount) * Math.PI * 2 + 0.5;
          const distFrac = 0.72 + ((ri * 29) % 100) / 360;
          const rxLocal = lobe.cx + Math.cos(ang) * lobe.radiusX * distFrac;
          const rzLocal = lobe.cz + Math.sin(ang) * lobe.radiusZ * distFrac;
          const [rwx, rwz] = transformToWorld(rxLocal, rzLocal);
          const ry = sampler.sampleSceneY(rwx, rwz);
          if (ry > -0.8) {
            rockPositions.push({ x: rwx, y: ry, z: rwz, scale: 2.2 + (ri % 4) * 1.4 });
          }
        }
      });

      if (treePositions.length > 0 && profile.ambientBiome !== 'desert_dunes') {
        const treeGeo = trackGeo(new THREE.ConeGeometry(2.6, 7.2, 7));
        treeGeo.translate(0, 3.6, 0);
        const treeInst = new THREE.InstancedMesh(treeGeo, foliageMat, treePositions.length);
        const dummy = new THREE.Object3D();
        const tint = new THREE.Color();
        treePositions.forEach((tp, i) => {
          dummy.position.set(tp.x, tp.y - 0.3, tp.z);
          dummy.scale.setScalar(tp.scale);
          dummy.rotation.y = i * 1.1;
          dummy.updateMatrix();
          treeInst.setMatrixAt(i, dummy.matrix);
          tint.setHex(i % 2 === 0 ? 0x1e5c2b : 0x266d34);
          treeInst.setColorAt(i, tint);
        });
        treeInst.instanceMatrix.needsUpdate = true;
        if (treeInst.instanceColor) treeInst.instanceColor.needsUpdate = true;
        assetGroup.add(treeInst);
      }

      if (rockPositions.length > 0) {
        const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(1.4, 0));
        const rockInst = new THREE.InstancedMesh(boulderGeo, granitePbrMat, rockPositions.length);
        const dummy = new THREE.Object3D();
        rockPositions.forEach((rp, i) => {
          dummy.position.set(rp.x, rp.y + 0.25, rp.z);
          dummy.scale.set(rp.scale, rp.scale * 0.65, rp.scale * 0.9);
          dummy.rotation.set(i * 0.4, i * 0.9, i * 0.2);
          dummy.updateMatrix();
          rockInst.setMatrixAt(i, dummy.matrix);
        });
        rockInst.instanceMatrix.needsUpdate = true;
        assetGroup.add(rockInst);
      }

      // 4. Landmark-specific Architectural Infrastructure anchored to real terrain elevation!
      if (pa.manifest.hasCableCar || pa.manifest.landmarkKind === 'pao_de_acucar') {
        const urcaLobe = pa.manifest.lobes[0];
        const paoLobe = pa.manifest.lobes[1] ?? pa.manifest.lobes[0];
        const [ux, uz] = transformToWorld(urcaLobe.cx, urcaLobe.cz);
        const [px, pz] = transformToWorld(paoLobe.cx, paoLobe.cz);
        const [bx, bz] = transformToWorld(urcaLobe.cx - 105, urcaLobe.cz + 62);

        const baseY = Math.max(0.5, sampler.sampleSceneY(bx, bz));
        const urcaY = sampler.sampleSceneY(ux, uz);
        const paoY = sampler.sampleSceneY(px, pz);

        // Station 1: Praia Vermelha Base Station
        const st1 = new THREE.Group();
        st1.position.set(bx, baseY, bz);
        const st1Pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 4, 12)), stationMat);
        st1Pad.position.y = 2;
        const st1Tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 8, 5)), darkSteelMat);
        st1Tower.position.y = 6;
        st1.add(st1Pad, st1Tower);
        assetGroup.add(st1);

        // Station 2: Morro da Urca Belvedere Deck (220 m ASL)
        const st2 = new THREE.Group();
        st2.position.set(ux, urcaY, uz);
        const st2Deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(14, 16, 4, 12)), stationMat);
        st2Deck.position.y = 1.2;
        const st2Roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12, 3.2, 9)), darkSteelMat);
        st2Roof.position.y = 5.2;
        const st2Light = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.4, 8, 8)), beaconMat);
        st2Light.position.y = 8.2;
        st2.add(st2Deck, st2Roof, st2Light);
        assetGroup.add(st2);

        // Station 3: Pão de Açúcar Summit Observatory Deck (396 m ASL)
        const st3 = new THREE.Group();
        st3.position.set(px, paoY, pz);
        const st3Deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11, 13, 3.6, 12)), stationMat);
        st3Deck.position.y = 1.2;
        const st3Rail = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(10.5, 0.35, 6, 20)), darkSteelMat);
        st3Rail.rotation.x = Math.PI / 2;
        st3Rail.position.y = 3.6;
        const st3Beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.8, 10, 10)), beaconMat);
        st3Beacon.position.y = 6.2;
        st3.add(st3Deck, st3Rail, st3Beacon);
        assetGroup.add(st3);

        // Dual Catenary Suspension Cables & Two Animated Bondinho Cabins (Leg 1: Base -> Urca, Leg 2: Urca -> Pão de Açúcar)
        const buildLeg = (pA: THREE.Vector3, pB: THREE.Vector3, phase: number, dir: 1 | -1) => {
          const mid = pA.clone().lerp(pB, 0.5);
          mid.y -= pA.distanceTo(pB) * 0.055; // Realistic cable sag
          const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
          const cableGeo = trackGeo(new THREE.TubeGeometry(curve, 24, 0.28, 5, false));
          assetGroup.add(new THREE.Mesh(cableGeo, darkSteelMat));

          // Multi-part Bondinho Gondola Cabin
          const cabin = new THREE.Group();
          const carRedMat = trackMat(
            new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45, roughness: 0.25 })
          );
          const carGlassMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xbae6fd,
              emissive: 0xfef08a,
              emissiveIntensity: 0.35,
              roughness: 0.15,
              metalness: 0.6,
            })
          );
          glowMaterials.push(carGlassMat);

          const wheelTrolley = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.7, 1.1)), darkSteelMat);
          const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 6)), darkSteelMat);
          arm.position.y = -1.9;
          const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.7, 3.6)), stationMat);
          roof.position.y = -3.8;
          const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 2.2, 3.8)), carGlassMat);
          body.position.y = -5.1;
          const skirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 1.5, 3.6)), carRedMat);
          skirt.position.y = -6.7;
          cabin.add(wheelTrolley, arm, roof, body, skirt);
          assetGroup.add(cabin);

          animatedCabins.push({ group: cabin, curve, phaseOffset: phase, direction: dir });
        };

        buildLeg(
          new THREE.Vector3(bx, baseY + 7.5, bz),
          new THREE.Vector3(ux, urcaY + 6.5, uz),
          0.0,
          1
        );
        buildLeg(
          new THREE.Vector3(ux, urcaY + 6.5, uz),
          new THREE.Vector3(px, paoY + 4.5, pz),
          1.4,
          -1
        );
      }

      if (pa.manifest.landmarkKind === 'cristo_redentor') {
        const peakLobe = pa.manifest.lobes[0];
        const [cx, cz] = transformToWorld(peakLobe.cx, peakLobe.cz);
        const topY = sampler.sampleSceneY(cx, cz);
        const soapstone = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            emissive: 0xfef3c7,
            emissiveIntensity: 0.25,
            roughness: 0.58,
          })
        );
        glowMaterials.push(soapstone);
        const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7, 9, 10, 8)), granitePbrMat);
        ped.position.set(cx, topY + 4, cz);
        const robe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.1, 4.4, 22, 10)), soapstone);
        robe.position.set(cx, topY + 19, cz);
        const arms = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 2.8, 2.6)), soapstone);
        arms.position.set(cx, topY + 26, cz);
        const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.3, 10, 10)), soapstone);
        head.position.set(cx, topY + 32, cz);
        assetGroup.add(ped, robe, arms, head);
      }

      if (pa.manifest.landmarkKind === 'serra_da_estrela') {
        const peakLobe = pa.manifest.lobes[0];
        const [cx, cz] = transformToWorld(peakLobe.cx, peakLobe.cz);
        const topY = sampler.sampleSceneY(cx, cz);
        const obelisk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.7, 3.3, 22, 8)), granitePbrMat);
        obelisk.position.set(cx, topY + 10, cz);
        assetGroup.add(obelisk);
        [-13, 13].forEach((dx) => {
          const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.6, 5.2, 9, 12)), stationMat);
          base.position.set(cx + dx, topY + 4, cz);
          const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(6.0, 14, 12)), stationMat);
          dome.position.set(cx + dx, topY + 11, cz);
          assetGroup.add(base, dome);
        });
        // Glacial Lagoa Comprida nestled beside the massif
        const [lx, lz] = transformToWorld(-95, 135);
        const ly = sampler.sampleSceneY(lx, lz);
        const lagoonMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.12, metalness: 0.78 })
        );
        const lagoon = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(48, 24)), lagoonMat);
        lagoon.rotation.x = -Math.PI / 2;
        lagoon.scale.set(1.5, 0.75, 1);
        lagoon.position.set(lx, Math.max(0.4, ly + 0.4), lz);
        assetGroup.add(lagoon);
      }

      if (pa.manifest.landmarkKind === 'acropolis_parthenon') {
        const peakLobe = pa.manifest.lobes[0];
        const [cx, cz] = transformToWorld(peakLobe.cx, peakLobe.cz);
        const topY = sampler.sampleSceneY(cx, cz);
        const marble = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }));
        const stylobate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 4, 28)), marble);
        stylobate.position.set(cx, topY + 2, cz);
        assetGroup.add(stylobate);
        for (let ox = -22; ox <= 22; ox += 5.5) {
          [-11, 11].forEach((oz) => {
            const colMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.2, 14, 8)), marble);
            colMesh.position.set(cx + ox, topY + 11, cz + oz);
            assetGroup.add(colMesh);
          });
        }
        const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(54, 3.2, 30)), marble);
        roof.position.set(cx, topY + 19.5, cz);
        assetGroup.add(roof);
      }

      if (pa.manifest.landmarkKind === 'pyramids_giza') {
        const sandStone = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9b372, roughness: 0.92 }));
        [
          [0, 0, 115, 92],
          [-155, -90, 96, 82],
          [145, 75, 62, 50],
        ].forEach(([px, pz, base, h]) => {
          const [wx, wz] = transformToWorld(px, pz);
          const groundY = sampler.sampleSceneY(wx, wz);
          const pyr = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(base, h, 4)), sandStone);
          pyr.rotation.y = Math.PI / 4 + pa.yawRad;
          pyr.position.set(wx, groundY + h * 0.45, wz);
          pyr.castShadow = !isSoftwareGl;
          pyr.receiveShadow = !isSoftwareGl;
          assetGroup.add(pyr);
        });
      }

      group.add(assetGroup);
      loadedSummaries.push({
        id: pa.manifest.id,
        name: pa.manifest.name,
        peakElevationAslM: pa.manifest.referenceElevationAslM,
        source: pa.source,
      });

      this.manager.itemEnd(itemName);
      onProgress?.({
        loading: idx < positionedAssets.length - 1,
        progressPct: Math.min(100, Math.round(((idx + 2) / totalSteps) * 100)),
        activeLabel: `${pa.manifest.name} integrado à altitude real`,
        loadedAssets: [...loadedSummaries],
      });

      // Yield briefly to keep UI/WebGL responsive while streaming multiple assets
      await new Promise((r) => setTimeout(r, 0));
      if (this.disposed) {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        texs.forEach((t) => t.dispose());
        return { group: new THREE.Group(), loadedAssets: [], animate: () => {}, dispose: () => {} };
      }
    }

    onProgress?.({
      loading: false,
      progressPct: 100,
      activeLabel:
        loadedSummaries.length > 0
          ? `${loadedSummaries.length} ativo(s) de terreno carregado(s)`
          : `Terreno DEM real (${Math.round(baseElev)} m ASL)`,
      loadedAssets: loadedSummaries,
    });

    return {
      group,
      loadedAssets: loadedSummaries,
      animate: (elapsedSec: number, _deltaSec: number, isNight: boolean) => {
        for (let i = 0; i < animatedCabins.length; i++) {
          const item = animatedCabins[i];
          const raw = 0.5 + 0.46 * Math.sin(elapsedSec * 0.22 + item.phaseOffset) * item.direction;
          const t = Math.max(0.04, Math.min(0.96, raw));
          const pos = item.curve.getPointAt(t);
          item.group.position.copy(pos);
          const tangent = item.curve.getTangentAt(t);
          item.group.rotation.y = Math.atan2(tangent.x, tangent.z);
        }
        for (let i = 0; i < glowMaterials.length; i++) {
          glowMaterials[i].emissiveIntensity = isNight ? 1.45 : 0.3;
        }
      },
      dispose: () => {
        this.disposed = true;
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        texs.forEach((t) => t.dispose());
      },
    };
  }

  public dispose() {
    this.disposed = true;
  }
}
