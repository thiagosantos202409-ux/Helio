import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  RealCityBuilding,
  RealCityData,
  RealCityPolygonFeature,
  RealCityRoad,
  RealCityWaterway,
} from '../types/solar';
import { RealCityGeographyProfile } from '../services/realCityGeographyService';
import { IntegratedTerrainHeightSampler } from '../services/customTerrainAssetLoader';
import type { RealCityChunkData } from '../services/realCityService';
import { pointInPolygon2D } from '../services/geoProjection';

export interface WorldCityRealismHandle {
  update: (elapsedSec: number, deltaSec: number, polesOn: boolean) => void;
  isInsideWater: (x: number, z: number, margin?: number) => boolean;
  bridgeDeckHeightAt: (x: number, z: number) => number;
  appendChunk: (chunk: RealCityChunkData, isSoftwareGl: boolean) => void;
}

interface BridgeSpan {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  dx: number;
  dz: number;
  len: number;
  halfWidth: number;
  baseY: number;
  crownH: number;
}

interface WaterRibbonBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  halfWidth: number;
}

interface CoastlineRef {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  nx: number; // Seaward unit normal X (right side of OSM directed coastline)
  nz: number; // Seaward unit normal Z
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface AnimatedPolyLineMover {
  group: THREE.Group;
  points: Array<[number, number]>;
  cumDist: number[];
  totalLen: number;
  speed: number;
  phase: number;
  baseY: number;
  bobAmp: number;
}

type BiomeTreeKind = 'palm' | 'conifer' | 'broadleaf';

function resolveBiomeTreeKind(profile: RealCityGeographyProfile, lat: number): BiomeTreeKind {
  if (
    profile.ambientBiome === 'polar_fjord' ||
    profile.ambientBiome === 'mountain_serra' ||
    Math.abs(lat) >= 52
  ) {
    return 'conifer';
  }
  if (
    (profile.ambientBiome === 'beach_coast' && Math.abs(lat) < 34) ||
    profile.profileId === 'santos_litoral_50km' ||
    profile.profileId === 'rio_50km' ||
    (profile.ambientBiome === 'desert_dunes' && Math.abs(lat) < 35)
  ) {
    return 'palm';
  }
  return 'broadleaf';
}

function createSportsPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Alternated mowed turf stripes
  const stripes = 12;
  const stripeH = h / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f7a38' : '#398a42';
    ctx.fillRect(0, i * stripeH, w, stripeH + 1);
  }

  // White pitch markings
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 16, w - 24, h - 32);

  // Halfway line + center circle
  ctx.beginPath();
  ctx.moveTo(12, h / 2);
  ctx.lineTo(w - 12, h / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty boxes
  ctx.strokeRect(w * 0.24, 16, w * 0.52, 68);
  ctx.strokeRect(w * 0.24, h - 84, w * 0.52, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWaterRippleNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const twoPi = Math.PI * 2;

  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      // Superposition of tileable periodic wave harmonics + tangent derivatives
      let dzdu = 0;
      let dzdv = 0;

      const addWave = (fx: number, fy: number, amp: number, phase: number) => {
        const arg = twoPi * (fx * u + fy * v) + phase;
        const c = Math.cos(arg);
        dzdu += amp * fx * c;
        dzdv += amp * fy * c;
      };

      addWave(3, 2, 0.24, 0.4);
      addWave(-2, 5, 0.18, 1.3);
      addWave(6, -4, 0.12, 2.2);
      addWave(-5, -7, 0.08, 0.9);
      addWave(9, 8, 0.05, 1.7);

      const nx = -dzdu * 0.42;
      const ny = -dzdv * 0.42;
      const len = Math.hypot(nx, ny, 1);

      const idx = (py * size + px) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(((nx / len) * 0.5 + 0.5) * 255)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(((ny / len) * 0.5 + 0.5) * 255)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(((1 / len) * 0.5 + 0.5) * 255)));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPlazaStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, size, size);

  const tiles = 8;
  const step = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const hash = Math.abs(Math.sin(r * 12.7 + c * 31.3));
      const shade = Math.round(165 + hash * 30);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.fillRect(c * step + 1, r * step + 1, step - 2, step - 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // ShapeGeometry uses world meters -> 10m x 10m plaza stone grid (1.25m slabs)
  tex.repeat.set(0.1, 0.1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContinuousRibbonGeometry(
  points: Array<[number, number]>,
  width: number,
  yOffsetFn: (x: number, z: number, t: number) => number,
  closed = false
): THREE.BufferGeometry | null {
  if (!points || points.length < 2) return null;
  const cleaned: Array<[number, number]> = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const prev = cleaned[cleaned.length - 1];
    if (Math.hypot(points[i][0] - prev[0], points[i][1] - prev[1]) > 0.6) {
      cleaned.push(points[i]);
    }
  }
  if (cleaned.length < 2) return null;

  const halfW = width * 0.5;
  const count = cleaned.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let accumDist = 0;
  for (let i = 0; i < count; i++) {
    const [cx, cz] = cleaned[i];
    const [px, pz] = i > 0 ? cleaned[i - 1] : cleaned[0];
    if (i > 0) accumDist += Math.hypot(cx - px, cz - pz);

    const prev = i > 0 ? cleaned[i - 1] : closed ? cleaned[count - 1] : cleaned[0];
    const next = i < count - 1 ? cleaned[i + 1] : closed ? cleaned[0] : cleaned[count - 1];
    let tx = next[0] - prev[0];
    let tz = next[1] - prev[1];
    const tLen = Math.hypot(tx, tz) || 1;
    tx /= tLen;
    tz /= tLen;
    const nx = -tz;
    const nz = tx;

    const y = yOffsetFn(cx, cz, i / Math.max(1, count - 1));
    positions.push(cx - nx * halfW, y, cz - nz * halfW);
    positions.push(cx + nx * halfW, y, cz + nz * halfW);
    uvs.push(0, accumDist / Math.max(1, width));
    uvs.push(1, accumDist / Math.max(1, width));

    if (i < count - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function pointToSegDistSq(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return (px - x1) * (px - x1) + (pz - z1) * (pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  const projX = x1 + t * dx;
  const projZ = z1 + t * dz;
  return (px - projX) * (px - projX) + (pz - projZ) * (pz - projZ);
}

function isNearBuildings(x: number, z: number, buildings: RealCityBuilding[], margin = 1.8): boolean {
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (
      x >= b.minX - margin &&
      x <= b.maxX + margin &&
      z >= b.minZ - margin &&
      z <= b.maxZ + margin
    ) {
      return true;
    }
  }
  return false;
}

function polygonBounds(poly: Array<[number, number]>) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x, z] = poly[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    cx += x;
    cz += z;
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    cx: cx / Math.max(1, poly.length),
    cz: cz / Math.max(1, poly.length),
    width: maxX - minX,
    depth: maxZ - minZ,
  };
}

function polyOrientation(poly: Array<[number, number]>): { cx: number; cz: number; width: number; depth: number; angle: number } {
  let longestSq = 0;
  let angle = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const dSq = dx * dx + dz * dz;
    if (dSq > longestSq) {
      longestSq = dSq;
      angle = Math.atan2(dz, dx);
    }
  }
  const cosA = Math.cos(-angle);
  const sinA = Math.sin(-angle);
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [px, pz] = poly[i];
    const u = px * cosA - pz * sinA;
    const v = px * sinA + pz * cosA;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const midU = (minU + maxU) * 0.5;
  const midV = (minV + maxV) * 0.5;
  const cr = Math.cos(angle);
  const sr = Math.sin(angle);
  return {
    cx: midU * cr - midV * sr,
    cz: midU * sr + midV * cr,
    width: Math.max(2, maxU - minU),
    depth: Math.max(2, maxV - minV),
    angle,
  };
}

function samplePolylinePoint(
  points: Array<[number, number]>,
  cumDist: number[],
  distAlong: number
): { x: number; z: number; yaw: number } {
  const n = points.length;
  if (n < 2) return { x: points[0]?.[0] ?? 0, z: points[0]?.[1] ?? 0, yaw: 0 };
  const clamped = Math.max(0, Math.min(cumDist[n - 1], distAlong));
  let idx = 0;
  while (idx < n - 2 && cumDist[idx + 1] < clamped) idx++;
  const segStart = cumDist[idx];
  const segLen = Math.max(0.01, cumDist[idx + 1] - segStart);
  const t = Math.max(0, Math.min(1, (clamped - segStart) / segLen));
  const [x1, z1] = points[idx];
  const [x2, z2] = points[idx + 1];
  return {
    x: x1 + (x2 - x1) * t,
    z: z1 + (z2 - z1) * t,
    yaw: Math.atan2(-(x2 - x1), -(z2 - z1)),
  };
}

export function buildWorldCityRealismLayer(
  cityGroup: THREE.Group,
  data: RealCityData,
  profile: RealCityGeographyProfile,
  sampler: IntegratedTerrainHeightSampler,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  pointArrayToShape: (poly: Array<[number, number]>) => THREE.Shape | null
): WorldCityRealismHandle {
  const biomeTree = resolveBiomeTreeKind(profile, data.latitude);
  const isSantos = profile.profileId === 'santos_litoral_50km';
  const isLondon = profile.profileId === 'london_50km';

  const renderedWaterwayIds = new Set<string>();
  const renderedRailwayIds = new Set<string>();
  const renderedForestIds = new Set<string>();
  const renderedPitchIds = new Set<string>();
  const renderedBridgeIds = new Set<string>();

  const waterRibbons: WaterRibbonBox[] = [];
  const bridgeSpans: BridgeSpan[] = [];
  const coastlineRefs: CoastlineRef[] = [];

  const isPointInCityWaters = (x: number, z: number, margin = 1.5): boolean => {
    for (let i = 0; i < waterRibbons.length; i++) {
      const r = waterRibbons[i];
      if (
        x >= r.minX - margin &&
        x <= r.maxX + margin &&
        z >= r.minZ - margin &&
        z <= r.maxZ + margin
      ) {
        if (pointToSegDistSq(x, z, r.x1, r.z1, r.x2, r.z2) <= (r.halfWidth + margin) * (r.halfWidth + margin)) {
          return true;
        }
      }
    }
    for (let i = 0; i < coastlineRefs.length; i++) {
      const c = coastlineRefs[i];
      if (
        x >= c.minX - 600 &&
        x <= c.maxX + 600 &&
        z >= c.minZ - 600 &&
        z <= c.maxZ + 600
      ) {
        const dx = x - c.x1;
        const dz = z - c.z1;
        const sideDot = dx * c.nx + dz * c.nz;
        if (sideDot > margin && sideDot < 2500) {
          const sx = c.x2 - c.x1;
          const sz = c.z2 - c.z1;
          const segLenSq = sx * sx + sz * sz;
          if (segLenSq > 1) {
            const proj = (dx * sx + dz * sz) / segLenSq;
            if (proj >= -0.08 && proj <= 1.08) return true;
          }
        }
      }
    }
    for (let i = 0; i < data.waters.length; i++) {
      const poly = data.waters[i].polygon;
      if (poly.length >= 3 && pointInPolygon2D(x, z, poly)) return true;
    }
    return false;
  };

  // Shared Materials (with animated tangent-space water ripple normal maps)
  const oceanNormalTex = trackTex(createWaterRippleNormalTexture(maxAnisotropy));
  oceanNormalTex.repeat.set(1, 1);
  const riverNormalTex = trackTex(createWaterRippleNormalTexture(maxAnisotropy));
  riverNormalTex.repeat.set(1.5, 1.5);

  const oceanWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: profile.ambientBiome === 'polar_fjord' ? 0x0b3a53 : 0x0b5b80,
      normalMap: oceanNormalTex,
      normalScale: new THREE.Vector2(0.46, 0.46),
      roughness: 0.13,
      metalness: 0.78,
      side: THREE.DoubleSide,
    })
  );
  const riverWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color:
        profile.ambientBiome === 'rainforest_river'
          ? 0x4b422d // Rio Negro/Amazon silty tea-tone
          : profile.ambientBiome === 'polar_fjord'
            ? 0x0e4d64
            : 0x0d5c82,
      normalMap: riverNormalTex,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughness: 0.15,
      metalness: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const surfFoamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf1f5f9,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const bankMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, side: THREE.DoubleSide })
  );
  const ballastMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95, side: THREE.DoubleSide })
  );
  const railSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.32 })
  );
  const sleeperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
  );
  const bridgeConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8, metalness: 0.1 })
  );
  const bridgeDeckMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
  );
  const forestFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color:
        profile.ambientBiome === 'rainforest_river'
          ? 0x14532d
          : profile.ambientBiome === 'desert_dunes'
            ? 0x84a955
            : 0x245530,
      roughness: 0.94,
      side: THREE.DoubleSide,
    })
  );
  const pitchTex = trackTex(createSportsPitchTexture(maxAnisotropy));
  const pitchMat = trackMat(
    new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.85, side: THREE.DoubleSide })
  );
  const plazaTex = trackTex(createPlazaStoneTexture(maxAnisotropy));
  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.88, side: THREE.DoubleSide })
  );
  const pierWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.86 })
  );
  const pierPostMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  const portQuayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.88, side: THREE.DoubleSide })
  );
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.15,
      transparent: true,
      opacity: 0.82,
    })
  );

  // --------------------------------------------------------------------------
  // 1. REAL OSM COASTLINES -> OCEAN & SURF FOAM ACROSS EVERY COASTAL CITY
  // --------------------------------------------------------------------------
  const allCoastlines: RealCityRoad[] = [];
  if (!isSantos && !isLondon && profile.oceanSide === 'none') {
    if (data.coastlines) allCoastlines.push(...data.coastlines);
    if (data.regional?.coastlines) allCoastlines.push(...data.regional.coastlines);
  }

  const oceanMeshPatches: THREE.Mesh[] = [];
  const surfFoamMeshes: THREE.Mesh[] = [];

  if (allCoastlines.length > 0) {
    interface CoastSeg {
      x1: number;
      z1: number;
      x2: number;
      z2: number;
      dx: number;
      dz: number;
      len: number;
      nx: number;
      nz: number;
      midX: number;
      midZ: number;
    }

    const coastSegs: CoastSeg[] = [];
    allCoastlines.forEach((coast) => {
      const pts = coast.points;
      if (!pts || pts.length < 2) return;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i];
        const [x2, z2] = pts[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 1.5) continue;
        // OSM Coastline rule: Land is on the LEFT, Ocean is on the RIGHT -> (-dz, dx) in ENU
        const nx = -dz / len;
        const nz = dx / len;
        coastSegs.push({
          x1,
          z1,
          x2,
          z2,
          dx,
          dz,
          len,
          nx,
          nz,
          midX: (x1 + x2) * 0.5,
          midZ: (z1 + z2) * 0.5,
        });
      }
    });

    // Ray-clip ocean projection against opposing shorelines so bays/harbors/peninsulas never flood opposite districts
    const computeSafeSeaReach = (ox: number, oz: number, nx: number, nz: number, maxReach: number): number => {
      let best = maxReach;
      const sx = ox + nx * 2.5;
      const sz = oz + nz * 2.5;
      for (let k = 0; k < coastSegs.length; k++) {
        const o = coastSegs[k];
        if (o.nx * nx + o.nz * nz > -0.22) continue; // Only clip against opposing shoreline walls
        const denom = nx * o.dz - nz * o.dx;
        if (Math.abs(denom) < 1e-5) continue;
        const rx = o.x1 - sx;
        const rz = o.z1 - sz;
        const t = (rx * o.dz - rz * o.dx) / denom;
        if (t <= 4 || t >= best) continue;
        const u = (rx * nz - rz * nx) / denom;
        if (u >= -0.06 && u <= 1.06) {
          best = Math.max(8, t - 1.5);
        }
      }
      return best;
    };

    const seaPositions: number[] = [];
    const seaUvs: number[] = [];
    const foamPositions: number[] = [];
    const seawallPositions: number[] = [];
    const seaIndices: number[] = [];
    const foamIndices: number[] = [];
    const seawallIndices: number[] = [];
    let seaVertCount = 0;
    let foamVertCount = 0;
    let seawallVertCount = 0;

    coastSegs.forEach((seg) => {
      coastlineRefs.push({
        x1: seg.x1,
        z1: seg.z1,
        x2: seg.x2,
        z2: seg.z2,
        nx: seg.nx,
        nz: seg.nz,
        minX: Math.min(seg.x1, seg.x2),
        maxX: Math.max(seg.x1, seg.x2),
        minZ: Math.min(seg.z1, seg.z2),
        maxZ: Math.max(seg.z1, seg.z2),
      });

      const radial = Math.hypot(seg.midX, seg.midZ);
      const baseReach = radial > 2500 ? 6000 : 2800;
      const reachA = computeSafeSeaReach(seg.x1, seg.z1, seg.nx, seg.nz, baseReach);
      const reachMid = computeSafeSeaReach(seg.midX, seg.midZ, seg.nx, seg.nz, baseReach);
      const reachB = computeSafeSeaReach(seg.x2, seg.z2, seg.nx, seg.nz, baseReach);
      const safeDistA = Math.min(reachA, reachMid + 120);
      const safeDistB = Math.min(reachB, reachMid + 120);

      const seaY = -0.025;
      const padX = (seg.dx / seg.len) * 2.2;
      const padZ = (seg.dz / seg.len) * 2.2;
      const ax = seg.x1 - padX;
      const az = seg.z1 - padZ;
      const bx = seg.x2 + padX;
      const bz = seg.z2 + padZ;
      const farAx = ax + seg.nx * safeDistA;
      const farAz = az + seg.nz * safeDistA;
      const farBx = bx + seg.nx * safeDistB;
      const farBz = bz + seg.nz * safeDistB;

      seaPositions.push(ax, seaY, az, bx, seaY, bz, farAx, seaY, farAz, farBx, seaY, farBz);
      seaUvs.push(ax / 36, az / 36, bx / 36, bz / 36, farAx / 36, farAz / 36, farBx / 36, farBz / 36);
      seaIndices.push(
        seaVertCount,
        seaVertCount + 2,
        seaVertCount + 1,
        seaVertCount + 1,
        seaVertCount + 2,
        seaVertCount + 3
      );
      seaVertCount += 4;

      if (radial < 4200 && Math.min(safeDistA, safeDistB) > 16) {
        const foamY = 0.018;
        foamPositions.push(
          ax + seg.nx * 1.1,
          foamY,
          az + seg.nz * 1.1,
          bx + seg.nx * 1.1,
          foamY,
          bz + seg.nz * 1.1,
          ax + seg.nx * 12.0,
          foamY,
          az + seg.nz * 12.0,
          bx + seg.nx * 12.0,
          foamY,
          bz + seg.nz * 12.0
        );
        foamIndices.push(
          foamVertCount,
          foamVertCount + 2,
          foamVertCount + 1,
          foamVertCount + 1,
          foamVertCount + 2,
          foamVertCount + 3
        );
        foamVertCount += 4;
      }

      // Coastal embankment / stone seawall collar where urban shoreline meets terrain
      if (radial < 2100) {
        const wallY = 0.012;
        seawallPositions.push(
          ax - seg.nx * 1.6,
          wallY,
          az - seg.nz * 1.6,
          bx - seg.nx * 1.6,
          wallY,
          bz - seg.nz * 1.6,
          ax + seg.nx * 1.2,
          wallY - 0.02,
          az + seg.nz * 1.2,
          bx + seg.nx * 1.2,
          wallY - 0.02,
          bz + seg.nz * 1.2
        );
        seawallIndices.push(
          seawallVertCount,
          seawallVertCount + 2,
          seawallVertCount + 1,
          seawallVertCount + 1,
          seawallVertCount + 2,
          seawallVertCount + 3
        );
        seawallVertCount += 4;
      }
    });

    if (seaPositions.length > 0) {
      const seaGeo = trackGeo(new THREE.BufferGeometry());
      seaGeo.setAttribute('position', new THREE.Float32BufferAttribute(seaPositions, 3));
      seaGeo.setAttribute('uv', new THREE.Float32BufferAttribute(seaUvs, 2));
      seaGeo.setIndex(seaIndices);
      seaGeo.computeVertexNormals();
      const seaMesh = new THREE.Mesh(seaGeo, oceanWaterMat);
      seaMesh.receiveShadow = !isSoftwareGl;
      cityGroup.add(seaMesh);
      oceanMeshPatches.push(seaMesh);
    }
    if (foamPositions.length > 0) {
      const foamGeo = trackGeo(new THREE.BufferGeometry());
      foamGeo.setAttribute('position', new THREE.Float32BufferAttribute(foamPositions, 3));
      foamGeo.setIndex(foamIndices);
      foamGeo.computeVertexNormals();
      const foamMesh = new THREE.Mesh(foamGeo, surfFoamMat);
      cityGroup.add(foamMesh);
      surfFoamMeshes.push(foamMesh);
    }
    if (seawallPositions.length > 0) {
      const swGeo = trackGeo(new THREE.BufferGeometry());
      swGeo.setAttribute('position', new THREE.Float32BufferAttribute(seawallPositions, 3));
      swGeo.setIndex(seawallIndices);
      swGeo.computeVertexNormals();
      const swMesh = new THREE.Mesh(swGeo, bankMat);
      swMesh.receiveShadow = !isSoftwareGl;
      cityGroup.add(swMesh);
    }
  }

  // --------------------------------------------------------------------------
  // 2. REAL WATERWAYS (RIVERS, CANALS, STREAMS) & ANIMATED BOATS
  // --------------------------------------------------------------------------
  const boatMovers: AnimatedPolyLineMover[] = [];
  const longBoatCandidates: Array<{ points: Array<[number, number]>; width: number }> = [];

  const renderWaterways = (list: RealCityWaterway[], isRegional = false) => {
    list.forEach((ww) => {
      if (!ww.points || ww.points.length < 2) return;
      if (ww.id && renderedWaterwayIds.has(ww.id)) return;
      if (ww.id) renderedWaterwayIds.add(ww.id);

      const width = Math.max(
        3.2,
        Math.min(180, ww.width || (ww.kind === 'river' ? 32 : ww.kind === 'canal' ? 16 : 6))
      );

      for (let i = 0; i < ww.points.length - 1; i++) {
        const [x1, z1] = ww.points[i];
        const [x2, z2] = ww.points[i + 1];
        waterRibbons.push({
          x1,
          z1,
          x2,
          z2,
          halfWidth: width * 0.5,
          minX: Math.min(x1, x2) - width * 0.5,
          maxX: Math.max(x1, x2) + width * 0.5,
          minZ: Math.min(z1, z2) - width * 0.5,
          maxZ: Math.max(z1, z2) + width * 0.5,
        });
      }

      if (!isRegional && width >= 18 && longBoatCandidates.length < 8) {
        longBoatCandidates.push({ points: ww.points, width });
      }

      // Riverbank stone/mud collar
      if (width >= 10) {
        const bankGeo = createContinuousRibbonGeometry(
          ww.points,
          width + 3.4,
          (x, z) => Math.min(0.008, sampler.sampleSceneY(x, z) + 0.006)
        );
        if (bankGeo) {
          trackGeo(bankGeo);
          cityGroup.add(new THREE.Mesh(bankGeo, bankMat));
        }
      }

      const waterGeo = createContinuousRibbonGeometry(
        ww.points,
        width,
        (x, z) => Math.min(0.014, sampler.sampleSceneY(x, z) + 0.012)
      );
      if (waterGeo) {
        trackGeo(waterGeo);
        const wMesh = new THREE.Mesh(waterGeo, riverWaterMat);
        wMesh.receiveShadow = !isSoftwareGl;
        cityGroup.add(wMesh);
      }
    });
  };

  if (data.waterways) renderWaterways(data.waterways, false);
  if (data.regional?.waterways) renderWaterways(data.regional.waterways, true);

  // Spawn animated river boats on navigable rivers outside London/Santos custom waterfronts
  if (!isLondon && !isSantos && longBoatCandidates.length > 0) {
    const hullWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
    const hullBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }));
    const deckWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 }));
    const cabinGlassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, metalness: 0.6 }));

    longBoatCandidates.slice(0, isSoftwareGl ? 3 : 6).forEach((cand, idx) => {
      const pts = cand.points;
      const cumDist: number[] = [0];
      for (let i = 1; i < pts.length; i++) {
        cumDist.push(cumDist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      }
      const totalLen = cumDist[cumDist.length - 1];
      if (totalLen < 45) return;

      const boatGroup = new THREE.Group();
      const hull = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.4, 1.35, 11.5)),
        idx % 2 === 0 ? hullWhiteMat : hullBlueMat
      );
      hull.position.y = 0.55;
      boatGroup.add(hull);

      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 0.2, 9.8)), deckWoodMat);
      deck.position.y = 1.28;
      boatGroup.add(deck);

      const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 1.1, 4.6)), cabinGlassMat);
      cabin.position.set(0, 1.9, -0.8);
      boatGroup.add(cabin);

      cityGroup.add(boatGroup);
      boatMovers.push({
        group: boatGroup,
        points: pts,
        cumDist,
        totalLen,
        speed: 4.8 + (idx % 3) * 1.4,
        phase: idx * 0.37,
        baseY: 0.02,
        bobAmp: 0.08,
      });
    });
  }

  // --------------------------------------------------------------------------
  // 3. REAL BRIDGES (ELEVATED DECKS + PARAPETS + PIERS OVER WATER/ROADS)
  // --------------------------------------------------------------------------
  const buildBridgeForRoad = (road: RealCityRoad) => {
    if (isLondon && /westminster|waterloo|blackfriars|tower|london bridge/i.test(road.name || '')) {
      return; // Dedicated Westminster Bridge rendered by LondonThamesWaterfront
    }
    if (road.id && renderedBridgeIds.has(road.id)) return;
    if (road.id) renderedBridgeIds.add(road.id);

    const pts = road.points;
    if (!pts || pts.length < 2) return;
    const width = Math.max(4.5, road.width);
    const totalDx = pts[pts.length - 1][0] - pts[0][0];
    const totalDz = pts[pts.length - 1][1] - pts[0][1];
    const totalLen = Math.hypot(totalDx, totalDz);
    if (totalLen < 6) return;

    const crownH = Math.min(6.8, Math.max(2.6, totalLen * 0.045));
    let accum = 0;
    const lengths: number[] = [0];
    for (let i = 1; i < pts.length; i++) {
      accum += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      lengths.push(accum);
    }
    const trueLen = Math.max(1, accum);

    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 1.0) continue;

      const u1 = lengths[i] / trueLen;
      const u2 = lengths[i + 1] / trueLen;
      const uMid = (u1 + u2) * 0.5;
      const camberMid = Math.sin(uMid * Math.PI) * crownH;
      const groundMid = Math.max(0, sampler.sampleSceneY((x1 + x2) * 0.5, (z1 + z2) * 0.5));
      const yDeck = groundMid + 0.4 + camberMid;

      const angle = Math.atan2(dx, dz);
      const deckMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width + 1.2, 0.58, segLen + 0.8)),
        bridgeDeckMat
      );
      deckMesh.position.set((x1 + x2) * 0.5, yDeck - 0.25, (z1 + z2) * 0.5);
      deckMesh.rotation.y = angle;
      deckMesh.castShadow = !isSoftwareGl;
      deckMesh.receiveShadow = !isSoftwareGl;
      cityGroup.add(deckMesh);

      // Side parapets
      const nx = (dz / segLen) * (width * 0.5 + 0.45);
      const nz = (-dx / segLen) * (width * 0.5 + 0.45);
      [-1, 1].forEach((side) => {
        const rail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.28, 1.05, segLen + 0.4)),
          bridgeConcreteMat
        );
        rail.position.set((x1 + x2) * 0.5 + nx * side, yDeck + 0.45, (z1 + z2) * 0.5 + nz * side);
        rail.rotation.y = angle;
        cityGroup.add(rail);
      });

      // Support piers every segment
      if (camberMid > 0.9) {
        const pierH = Math.max(1.5, yDeck + 1.2);
        const pier = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width * 0.72, pierH, 1.4)),
          bridgeConcreteMat
        );
        pier.position.set((x1 + x2) * 0.5, yDeck - pierH * 0.5 - 0.3, (z1 + z2) * 0.5);
        pier.rotation.y = angle;
        cityGroup.add(pier);
      }

      bridgeSpans.push({
        x1,
        z1,
        x2,
        z2,
        dx,
        dz,
        len: segLen,
        halfWidth: width * 0.5 + 0.8,
        baseY: groundMid + 0.4,
        crownH: camberMid,
      });
    }
  };

  data.roads.forEach((road) => {
    if (road.bridge) buildBridgeForRoad(road);
  });

  // --------------------------------------------------------------------------
  // 4. REAL RAILWAYS, SLEEPERS & ANIMATED PASSENGER TRAINS / TRAMS
  // --------------------------------------------------------------------------
  const trainCarMovers: Array<{
    cars: THREE.Group[];
    points: Array<[number, number]>;
    cumDist: number[];
    totalLen: number;
    speed: number;
    phase: number;
  }> = [];

  const sleeperTransforms: THREE.Matrix4[] = [];
  const maxTotalSleepers = isSoftwareGl ? 700 : 1800;
  const sleeperDummy = new THREE.Object3D();

  const renderRailways = (list: RealCityRoad[], withAnimatedTrains: boolean) => {
    const trainCandidates: RealCityRoad[] = [];

    list.forEach((rail) => {
      if (!rail.points || rail.points.length < 2) return;
      if (rail.id && renderedRailwayIds.has(rail.id)) return;
      if (rail.id) renderedRailwayIds.add(rail.id);

      const isTram = rail.kind === 'tram';
      const isSubwayOpen = rail.kind === 'subway' || rail.kind === 'light_rail';
      const ballastW = isTram ? 2.6 : 3.8;
      const gaugeHalf = isTram ? 0.65 : 0.75;

      // Crushed stone ballast bed
      const ballastGeo = createContinuousRibbonGeometry(
        rail.points,
        ballastW,
        (x, z) => sampler.sampleSceneY(x, z) + 0.024
      );
      if (ballastGeo) {
        trackGeo(ballastGeo);
        cityGroup.add(new THREE.Mesh(ballastGeo, ballastMat));
      }

      // Twin parallel steel rails + cross-sleepers
      for (let i = 0; i < rail.points.length - 1; i++) {
        const [x1, z1] = rail.points[i];
        const [x2, z2] = rail.points[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const segLen = Math.hypot(dx, dz);
        if (segLen < 1.2) continue;

        const angle = Math.atan2(dx, dz);
        const midX = (x1 + x2) * 0.5;
        const midZ = (z1 + z2) * 0.5;
        const midY = sampler.sampleSceneY(midX, midZ);
        const nx = (dz / segLen) * gaugeHalf;
        const nz = (-dx / segLen) * gaugeHalf;

        [-1, 1].forEach((side) => {
          const rMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.11, 0.12, segLen + 0.25)),
            railSteelMat
          );
          rMesh.position.set(midX + nx * side, midY + 0.09, midZ + nz * side);
          rMesh.rotation.y = angle;
          cityGroup.add(rMesh);
        });

        // Cross-sleepers every 1.4 m
        if (sleeperTransforms.length < maxTotalSleepers && segLen > 2) {
          const step = Math.max(1.4, segLen / Math.min(18, Math.floor(segLen / 1.4)));
          for (let d = 0.7; d < segLen && sleeperTransforms.length < maxTotalSleepers; d += step) {
            const u = d / segLen;
            const sx = x1 + dx * u;
            const sz = z1 + dz * u;
            const sy = sampler.sampleSceneY(sx, sz);
            sleeperDummy.position.set(sx, sy + 0.045, sz);
            sleeperDummy.rotation.set(0, angle, 0);
            sleeperDummy.scale.set(1, 1, 1);
            sleeperDummy.updateMatrix();
            sleeperTransforms.push(sleeperDummy.matrix.clone());
          }
        }
      }

      if (withAnimatedTrains && (rail.kind === 'rail' || isTram || isSubwayOpen) && trainCandidates.length < 4) {
        trainCandidates.push(rail);
      }
    });

    if (withAnimatedTrains && trainCandidates.length > 0) {
      const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.3 }));
      const stripeTrainMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
      const winLitMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: 0xfde68a,
          emissiveIntensity: 0.45,
          roughness: 0.2,
        })
      );

      trainCandidates.forEach((rail, rIdx) => {
        const pts = rail.points;
        const cumDist: number[] = [0];
        for (let i = 1; i < pts.length; i++) {
          cumDist.push(cumDist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        }
        const totalLen = cumDist[cumDist.length - 1];
        if (totalLen < 60) return;

        const cars: THREE.Group[] = [];
        const carCount = rail.kind === 'tram' ? 2 : 3;
        for (let c = 0; c < carCount; c++) {
          const cg = new THREE.Group();
          const carBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 2.8, 12.2)), bodyMat);
          carBody.position.y = 1.65;
          carBody.castShadow = !isSoftwareGl;
          cg.add(carBody);

          const accent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.45, 12.24)), stripeTrainMat);
          accent.position.y = 0.85;
          cg.add(accent);

          const winBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.61, 0.95, 10.6)), winLitMat);
          winBand.position.y = 1.95;
          cg.add(winBand);

          cityGroup.add(cg);
          cars.push(cg);
        }

        trainCarMovers.push({
          cars,
          points: pts,
          cumDist,
          totalLen,
          speed: rail.kind === 'tram' ? 11.5 : 18.0,
          phase: rIdx * 0.31,
        });
      });
    }
  };

  if (data.railways) renderRailways(data.railways, true);
  if (data.regional?.railways) renderRailways(data.regional.railways, false);

  if (sleeperTransforms.length > 0) {
    const sleeperGeo = trackGeo(new THREE.BoxGeometry(2.35, 0.1, 0.28));
    const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperTransforms.length);
    for (let i = 0; i < sleeperTransforms.length; i++) {
      sleeperInst.setMatrixAt(i, sleeperTransforms[i]);
    }
    sleeperInst.instanceMatrix.needsUpdate = true;
    sleeperInst.computeBoundingSphere();
    cityGroup.add(sleeperInst);
  }

  // --------------------------------------------------------------------------
  // 5. FORESTS, SPORTS PITCHES, PLAZAS, FOUNTAINS, MARINAS, PORTS, PIERS, RUNWAYS
  // --------------------------------------------------------------------------
  const fountainJetMeshes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  const treeCoords: Array<{ x: number; z: number; scale: number; rot: number }> = [];
  const maxTrees = isSoftwareGl ? 650 : 1650;

  const tryPushTree = (x: number, z: number, scale: number, rot: number, allowPark = true) => {
    if (treeCoords.length >= maxTrees) return;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    if (isNearBuildings(x, z, data.buildings, 2.2)) return;
    if (isPointInCityWaters(x, z, 2.5)) return;
    if (!allowPark) return;
    treeCoords.push({ x, z, scale, rot });
  };

  // Explicit OSM mapped trees
  if (data.trees) {
    for (let i = 0; i < data.trees.length && treeCoords.length < maxTrees; i++) {
      const [tx, tz] = data.trees[i];
      tryPushTree(tx, tz, 0.85 + ((i * 19) % 35) / 100, (i * 1.7) % (Math.PI * 2));
    }
  }

  // Forests
  const renderForests = (forests: RealCityPolygonFeature[]) => {
    forests.forEach((f, fIdx) => {
      if (f.id && renderedForestIds.has(f.id)) return;
      if (f.id) renderedForestIds.add(f.id);

      const shape = pointArrayToShape(f.polygon);
      if (!shape) return;
      const geo = trackGeo(new THREE.ShapeGeometry(shape));
      geo.rotateX(-Math.PI / 2);
      const b = polygonBounds(f.polygon);
      const floorY = sampler.sampleSceneY(b.cx, b.cz);
      const mesh = new THREE.Mesh(geo, forestFloorMat);
      mesh.position.y = floorY + 0.016;
      mesh.receiveShadow = !isSoftwareGl;
      cityGroup.add(mesh);

      // Scatter woodland trees inside polygon
      const areaApprox = b.width * b.depth;
      const targetCount = Math.min(36, Math.max(4, Math.floor(areaApprox / 160)));
      for (let t = 0; t < targetCount * 2 && treeCoords.length < maxTrees; t++) {
        const h1 = Math.abs(Math.sin((fIdx + 1) * 19.3 + t * 7.7));
        const h2 = Math.abs(Math.cos((fIdx + 1) * 23.1 + t * 11.3));
        const px = b.minX + h1 * b.width;
        const pz = b.minZ + h2 * b.depth;
        if (pointInPolygon2D(px, pz, f.polygon)) {
          tryPushTree(px, pz, 0.8 + (h1 + h2) * 0.25, h1 * Math.PI * 2);
        }
      }
    });
  };
  if (data.forests) renderForests(data.forests);

  // Scatter trees inside OSM city parks
  data.parks.forEach((p, pIdx) => {
    if (treeCoords.length >= maxTrees) return;
    const b = polygonBounds(p.polygon);
    const targetCount = Math.min(20, Math.max(2, Math.floor((b.width * b.depth) / 260)));
    for (let t = 0; t < targetCount * 2 && treeCoords.length < maxTrees; t++) {
      const h1 = Math.abs(Math.sin((pIdx + 3) * 13.7 + t * 9.1));
      const h2 = Math.abs(Math.cos((pIdx + 5) * 17.9 + t * 5.3));
      const px = b.minX + h1 * b.width;
      const pz = b.minZ + h2 * b.depth;
      if (pointInPolygon2D(px, pz, p.polygon)) {
        tryPushTree(px, pz, 0.85 + h1 * 0.35, h2 * Math.PI * 2);
      }
    }
  });

  // Avenue trees along boulevards (width >= 9 m, non-bridge, non-runway)
  for (let rIdx = 0; rIdx < data.roads.length && treeCoords.length < maxTrees; rIdx++) {
    const road = data.roads[rIdx];
    if (road.bridge || road.kind === 'runway' || road.width < 9) continue;
    for (let i = 0; i < road.points.length - 1; i++) {
      const [x1, z1] = road.points[i];
      const [x2, z2] = road.points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 16) continue;
      const nx = (dz / segLen) * (road.width * 0.5 + 2.1);
      const nz = (-dx / segLen) * (road.width * 0.5 + 2.1);
      const count = Math.min(4, Math.floor(segLen / 18));
      for (let k = 1; k <= count && treeCoords.length < maxTrees; k++) {
        const u = k / (count + 1);
        const mx = x1 + dx * u;
        const mz = z1 + dz * u;
        tryPushTree(mx + nx, mz + nz, 0.9, u * 6.2);
        tryPushTree(mx - nx, mz - nz, 0.9, (1 - u) * 6.2);
      }
    }
  }

  // Sports Pitches & Stadium Fields
  const floodlightBulbs: THREE.MeshStandardMaterial[] = [];
  const renderPitches = (pitches: RealCityPolygonFeature[]) => {
    pitches.forEach((p) => {
      if (p.id && renderedPitchIds.has(p.id)) return;
      if (p.id) renderedPitchIds.add(p.id);
      const orient = polyOrientation(p.polygon);
      if (orient.width < 8 || orient.depth < 6) return;
      const y = sampler.sampleSceneY(orient.cx, orient.cz) + 0.025;

      const plane = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(orient.width, orient.depth)),
        pitchMat
      );
      plane.rotation.order = 'YXZ';
      plane.rotation.y = -orient.angle;
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(orient.cx, y, orient.cz);
      plane.receiveShadow = !isSoftwareGl;
      cityGroup.add(plane);

      // Stadium / Field floodlight masts on larger pitches
      if (Math.max(orient.width, orient.depth) >= 48) {
        const bulbMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xfffbeb,
            emissiveIntensity: 0,
          })
        );
        floodlightBulbs.push(bulbMat);
        const mastMat = bridgeConcreteMat;
        const hw = orient.width * 0.48;
        const hd = orient.depth * 0.48;
        const cosA = Math.cos(orient.angle);
        const sinA = Math.sin(orient.angle);
        [
          [-hw, -hd],
          [hw, -hd],
          [-hw, hd],
          [hw, hd],
        ].forEach(([lu, lv]) => {
          const px = orient.cx + lu * cosA - lv * sinA;
          const pz = orient.cz + lu * sinA + lv * cosA;
          const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 16, 6)), mastMat);
          pole.position.set(px, y + 8, pz);
          cityGroup.add(pole);

          const bank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.1, 0.45)), bulbMat);
          bank.position.set(px, y + 16.2, pz);
          bank.lookAt(orient.cx, y, orient.cz);
          cityGroup.add(bank);
        });
      }
    });
  };
  if (data.pitches) renderPitches(data.pitches);

  // Urban Plazas
  if (data.plazas) {
    data.plazas.forEach((pl) => {
      const shape = pointArrayToShape(pl.polygon);
      if (!shape) return;
      const b = polygonBounds(pl.polygon);
      const y = sampler.sampleSceneY(b.cx, b.cz) + 0.024;
      const geo = trackGeo(new THREE.ShapeGeometry(shape));
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, plazaMat);
      mesh.position.y = y;
      mesh.receiveShadow = !isSoftwareGl;
      cityGroup.add(mesh);
    });
  }

  // Fountains from geoPoints
  if (data.geoPoints) {
    const stoneRimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.72 }));
    data.geoPoints.forEach((gp, idx) => {
      if (gp.kind !== 'fountain') return;
      const y = sampler.sampleSceneY(gp.x, gp.z);
      const fg = new THREE.Group();
      fg.position.set(gp.x, y, gp.z);

      const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.5, 0.7, 20)), stoneRimMat);
      basin.position.y = 0.35;
      fg.add(basin);

      const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.85, 2.85, 0.14, 20)), fountainWaterMat);
      pool.position.y = 0.68;
      fg.add(pool);

      const column = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.68, 2.2, 14)), stoneRimMat);
      column.position.y = 1.4;
      fg.add(column);

      const jet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.55, 2.4, 10)), fountainWaterMat);
      jet.position.y = 2.9;
      fg.add(jet);
      fountainJetMeshes.push({ mesh: jet, baseY: 2.9, phase: idx * 1.3 });

      cityGroup.add(fg);
    });
  }

  // Marinas & Commercial Ports (with container ships & gantry cranes!)
  const boatHullColors = [0xffffff, 0x0284c7, 0xdc2626, 0x0f766e, 0xf59e0b];
  if (data.marinas && !isSantos) {
    data.marinas.forEach((m, mIdx) => {
      const shape = pointArrayToShape(m.polygon);
      if (!shape) return;
      const b = polygonBounds(m.polygon);
      const geo = trackGeo(new THREE.ShapeGeometry(shape));
      geo.rotateX(-Math.PI / 2);
      const basin = new THREE.Mesh(geo, oceanWaterMat);
      basin.position.y = 0.015;
      cityGroup.add(basin);

      // Docked yachts inside marina
      const yachtMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
      const mastMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 }));
      const count = Math.min(10, Math.max(3, Math.floor(Math.min(b.width, b.depth) / 14)));
      for (let yIdx = 0; yIdx < count; yIdx++) {
        const yx = b.minX + ((yIdx + 0.5) / count) * b.width * 0.75 + b.width * 0.12;
        const yz = b.cz + Math.sin(yIdx * 1.9 + mIdx) * b.depth * 0.22;
        if (!pointInPolygon2D(yx, yz, m.polygon)) continue;

        const boat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.0, 7.2)), yachtMat);
        boat.position.set(yx, 0.42, yz);
        boat.rotation.y = (yIdx % 2 === 0 ? 0.3 : -0.3) + mIdx * 0.4;
        cityGroup.add(boat);

        const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 7.5, 6)), mastMat);
        mast.position.set(yx, 4.1, yz);
        cityGroup.add(mast);
      }
    });
  }

  if (data.ports && !isSantos) {
    const craneOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55, metalness: 0.35 }));
    const shipHullMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    const containerColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706];
    const containerMats = containerColors.map((hex) =>
      trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.65 }))
    );

    data.ports.forEach((p, pIdx) => {
      const shape = pointArrayToShape(p.polygon);
      if (!shape) return;
      const b = polygonBounds(p.polygon);
      const geo = trackGeo(new THREE.ShapeGeometry(shape));
      geo.rotateX(-Math.PI / 2);
      const quay = new THREE.Mesh(geo, portQuayMat);
      quay.position.y = Math.max(0.02, sampler.sampleSceneY(b.cx, b.cz) + 0.02);
      cityGroup.add(quay);

      // Harbor gantry cranes along quay
      const craneCount = Math.min(4, Math.max(1, Math.floor(b.width / 80)));
      for (let c = 0; c < craneCount; c++) {
        const cx = b.minX + ((c + 0.5) / craneCount) * b.width;
        const cz = b.cz;
        const cg = new THREE.Group();
        cg.position.set(cx, 0.5, cz);

        [-3.2, 3.2].forEach((ox) => {
          const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 24, 1.1)), craneOrangeMat);
          leg.position.set(ox, 12, 0);
          cg.add(leg);
        });
        const boom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.6, 36)), craneOrangeMat);
        boom.position.set(0, 23.5, 8);
        cg.add(boom);

        if (c === 0) {
          // Stacked shipping containers
          for (let s = 0; s < 4; s++) {
            const box = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(2.5, 2.6, 6.4)),
              containerMats[(pIdx + s) % containerMats.length]
            );
            box.position.set(6.5, 1.3 + (s % 2) * 2.65, -4 + Math.floor(s / 2) * 7.2);
            cg.add(box);
          }
          // Moored cargo ship beside berth
          const ship = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 5.5, 42)), shipHullMat);
          ship.position.set(-14, 2.2, 4);
          cg.add(ship);
        }
        cityGroup.add(cg);
      }
    });
  }

  // Piers / Breakwaters
  if (data.piers && !isSantos) {
    data.piers.forEach((pier) => {
      if (!pier.points || pier.points.length < 2) return;
      const w = Math.max(2.6, pier.width || 4.0);
      const deckGeo = createContinuousRibbonGeometry(
        pier.points,
        w,
        (x, z) => Math.max(1.15, sampler.sampleSceneY(x, z) + 0.9)
      );
      if (deckGeo) {
        trackGeo(deckGeo);
        cityGroup.add(new THREE.Mesh(deckGeo, pierWoodMat));
      }
      for (let i = 0; i < pier.points.length; i++) {
        const [px, pz] = pier.points[i];
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.6, 6)), pierPostMat);
        post.position.set(px, 0.2, pz);
        cityGroup.add(post);
      }
    });
  }

  // Airport Runways & Parked Airliners
  const runwayRoads = data.roads.filter((r) => r.kind === 'runway');
  if (runwayRoads.length > 0) {
    const runwayDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 }));
    const runwayLineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    const fuselageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.35 }));
    const wingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.4 }));
    const tailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }));

    runwayRoads.forEach((rw, rIdx) => {
      for (let i = 0; i < rw.points.length - 1; i++) {
        const [x1, z1] = rw.points[i];
        const [x2, z2] = rw.points[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 15) continue;
        const angle = Math.atan2(dx, dz);
        const midX = (x1 + x2) * 0.5;
        const midZ = (z1 + z2) * 0.5;
        const y = sampler.sampleSceneY(midX, midZ) + 0.04;

        const strip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rw.width, len)), runwayDarkMat);
        strip.rotation.order = 'YXZ';
        strip.rotation.y = angle;
        strip.rotation.x = -Math.PI / 2;
        strip.position.set(midX, y, midZ);
        cityGroup.add(strip);

        // Centerline dashes
        const dashCount = Math.min(24, Math.floor(len / 18));
        for (let d = 0; d < dashCount; d++) {
          const u = (d + 0.5) / dashCount;
          const dash = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.9, 9)), runwayLineMat);
          dash.rotation.order = 'YXZ';
          dash.rotation.y = angle;
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(x1 + dx * u, y + 0.015, z1 + dz * u);
          cityGroup.add(dash);
        }

        // Parked airliner beside primary runway
        if (rIdx === 0 && i === 0) {
          const nx = (dz / len) * (rw.width * 0.8 + 18);
          const nz = (-dx / len) * (rw.width * 0.8 + 18);
          const ag = new THREE.Group();
          ag.position.set(midX + nx, y + 2.4, midZ + nz);
          ag.rotation.y = angle + 0.4;

          const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.0, 26, 14)), fuselageMat);
          body.rotation.x = Math.PI / 2;
          ag.add(body);

          const wings = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 0.45, 4.4)), wingMat);
          wings.position.set(0, -0.4, 0.5);
          ag.add(wings);

          const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 5.2, 3.6)), tailMat);
          fin.position.set(0, 3.2, -11.2);
          ag.add(fin);

          cityGroup.add(ag);
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // 6. URBAN STREETS EXTRAS: TRAFFIC SIGNALS & BUS STOPS
  // --------------------------------------------------------------------------
  const signalRedMats: THREE.MeshStandardMaterial[] = [];
  const signalGreenMats: THREE.MeshStandardMaterial[] = [];
  const signalAmberMats: THREE.MeshStandardMaterial[] = [];

  if (data.trafficSignals && data.trafficSignals.length > 0) {
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 }));
    const rMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0.2 }));
    const aMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0xf59e0b, emissiveIntensity: 0 }));
    const gMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 1.5 }));
    const rMatB = rMat.clone();
    const aMatB = aMat.clone();
    const gMatB = gMat.clone();
    trackMat(rMatB);
    trackMat(aMatB);
    trackMat(gMatB);
    signalRedMats.push(rMat, rMatB);
    signalAmberMats.push(aMat, aMatB);
    signalGreenMats.push(gMat, gMatB);

    const sigCount = Math.min(isSoftwareGl ? 18 : 42, data.trafficSignals.length);
    for (let i = 0; i < sigCount; i++) {
      const [sx, sz] = data.trafficSignals[i];
      if (isPointInCityWaters(sx, sz, 1.5)) continue;
      const y = sampler.sampleSceneY(sx, sz);
      const sg = new THREE.Group();
      sg.position.set(sx, y, sz);

      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 6)), poleMat);
      post.position.y = 2.2;
      sg.add(post);

      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.1, 0.1)), poleMat);
      arm.position.set(0.8, 4.3, 0);
      sg.add(arm);

      const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.92, 0.3)), poleMat);
      housing.position.set(1.3, 3.9, 0);
      sg.add(housing);

      const phaseGrp = i % 2;
      const redBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 6, 6)), signalRedMats[phaseGrp]);
      redBulb.position.set(1.3, 4.18, 0.16);
      sg.add(redBulb);
      const amberBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 6, 6)), signalAmberMats[phaseGrp]);
      amberBulb.position.set(1.3, 3.9, 0.16);
      sg.add(amberBulb);
      const greenBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 6, 6)), signalGreenMats[phaseGrp]);
      greenBulb.position.set(1.3, 3.62, 0.16);
      sg.add(greenBulb);

      cityGroup.add(sg);
    }
  }

  if (data.busStops && data.busStops.length > 0) {
    const shelterFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 }));
    const glassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42, roughness: 0.15 })
    );
    const benchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 }));

    const maxStops = Math.min(isSoftwareGl ? 14 : 30, data.busStops.length);
    for (let i = 0; i < maxStops; i++) {
      const [bx, bz] = data.busStops[i];
      if (isNearBuildings(bx, bz, data.buildings, 1.5) || isPointInCityWaters(bx, bz, 1.5)) continue;
      const y = sampler.sampleSceneY(bx, bz);
      const bg = new THREE.Group();
      bg.position.set(bx, y, bz);

      const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.12, 1.4)), shelterFrameMat);
      roof.position.y = 2.45;
      bg.add(roof);

      const backGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 2.2, 0.08)), glassMat);
      backGlass.position.set(0, 1.2, -0.62);
      bg.add(backGlass);

      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.14, 0.45)), benchMat);
      bench.position.set(0, 0.48, -0.35);
      bg.add(bench);

      cityGroup.add(bg);
    }
  }

  // --------------------------------------------------------------------------
  // 7. BIOME-ACCURATE ORGANIC MULTI-CLUSTER TREE INSTANCING
  // --------------------------------------------------------------------------
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.92 }));
  const foliageHex =
    biomeTree === 'conifer'
      ? 0x164e2e
      : biomeTree === 'palm'
        ? 0x2e7d32
        : profile.ambientBiome === 'rainforest_river'
          ? 0x15803d
          : 0x2d6a36;
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.84 }));

  const prepMergePart = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
    const clean = g.index ? g.toNonIndexed() : g;
    if (clean.getAttribute('uv')) clean.deleteAttribute('uv');
    clean.computeVertexNormals();
    if (clean !== g) g.dispose();
    return clean;
  };

  const buildTreeGeometries = (): { trunkGeo: THREE.BufferGeometry; crownGeo: THREE.BufferGeometry } => {
    const trunkParts: THREE.BufferGeometry[] = [];
    const crownParts: THREE.BufferGeometry[] = [];

    if (biomeTree === 'palm') {
      // Curved multi-segment palm trunk
      let curX = 0;
      let curY = 0;
      const segs = 5;
      const segH = 1.1;
      for (let i = 0; i < segs; i++) {
        const tilt = 0.04 + i * 0.025;
        const g = new THREE.CylinderGeometry(0.19 - i * 0.015, 0.22 - i * 0.015, segH, 7);
        g.rotateZ(-tilt);
        curX += Math.sin(tilt) * segH * 0.5;
        g.translate(curX, curY + segH * 0.5, 0);
        curX += Math.sin(tilt) * segH * 0.5;
        curY += segH * 0.96;
        trunkParts.push(prepMergePart(g));
      }
      // 7 radiating arched palm fronds
      const crownTopX = curX;
      const crownTopY = curY;
      for (let f = 0; f < 7; f++) {
        const yaw = (f / 7) * Math.PI * 2;
        const inner = new THREE.BoxGeometry(0.38, 0.06, 1.45);
        inner.translate(0, 0, 0.72);
        inner.rotateX(-0.24);
        inner.rotateY(yaw);
        inner.translate(crownTopX, crownTopY, 0);
        crownParts.push(prepMergePart(inner));

        const outer = new THREE.BoxGeometry(0.26, 0.05, 1.35);
        outer.translate(0, 0, 0.65);
        outer.rotateX(0.32);
        outer.translate(0, 0.3, 1.32);
        outer.rotateY(yaw);
        outer.translate(crownTopX, crownTopY, 0);
        crownParts.push(prepMergePart(outer));
      }
    } else if (biomeTree === 'conifer') {
      const mainTrunk = new THREE.CylinderGeometry(0.11, 0.26, 3.1, 7);
      mainTrunk.translate(0, 1.55, 0);
      trunkParts.push(prepMergePart(mainTrunk));

      const tiers: Array<[number, number, number]> = [
        [1.85, 2.15, 2.35],
        [1.5, 2.05, 3.45],
        [1.12, 1.85, 4.45],
        [0.72, 1.65, 5.4],
      ];
      tiers.forEach(([rad, h, yCenter], ti) => {
        const cone = new THREE.ConeGeometry(rad, h, 8);
        cone.rotateY(ti * 0.4);
        cone.translate(0, yCenter, 0);
        crownParts.push(prepMergePart(cone));
      });
    } else {
      // Broadleaf tree: tapered trunk + 3 lower structural limbs + 5-cluster irregular canopy
      const mainTrunk = new THREE.CylinderGeometry(0.14, 0.30, 2.75, 7);
      mainTrunk.translate(0, 1.375, 0);
      trunkParts.push(prepMergePart(mainTrunk));

      for (let b = 0; b < 3; b++) {
        const yaw = (b / 3) * Math.PI * 2 + 0.4;
        const limb = new THREE.CylinderGeometry(0.055, 0.11, 1.35, 5);
        limb.translate(0, 0.65, 0);
        limb.rotateZ(0.55);
        limb.rotateY(yaw);
        limb.translate(0, 2.05, 0);
        trunkParts.push(prepMergePart(limb));
      }

      const clusters: Array<[number, number, number, number]> = [
        [1.48, 0, 3.95, 0],
        [1.22, 0.92, 3.35, 0.42],
        [1.18, -0.86, 3.42, 0.36],
        [1.24, 0.14, 3.3, -0.92],
        [1.06, -0.28, 4.48, -0.22],
      ];
      clusters.forEach(([rad, lx, ly, lz], ci) => {
        const blob = new THREE.IcosahedronGeometry(rad, 1);
        blob.scale(1.06, 0.88, 1.02);
        blob.rotateY(ci * 0.7);
        blob.translate(lx, ly, lz);
        crownParts.push(prepMergePart(blob));
      });
    }

    const mergedTrunk = mergeGeometries(trunkParts, false) ?? new THREE.CylinderGeometry(0.16, 0.26, 2.6, 6);
    const mergedCrown = mergeGeometries(crownParts, false) ?? new THREE.DodecahedronGeometry(1.8, 1);
    trunkParts.forEach((p) => p.dispose());
    crownParts.forEach((p) => p.dispose());
    return {
      trunkGeo: trackGeo(mergedTrunk),
      crownGeo: trackGeo(mergedCrown),
    };
  };

  const { trunkGeo, crownGeo } = buildTreeGeometries();

  const spawnTreeInstances = (coords: Array<{ x: number; z: number; scale: number; rot: number }>) => {
    if (coords.length === 0) return;
    const tInst = new THREE.InstancedMesh(trunkGeo, trunkMat, coords.length);
    const cInst = new THREE.InstancedMesh(crownGeo, foliageMat, coords.length);
    cInst.castShadow = !isSoftwareGl;
    cInst.receiveShadow = !isSoftwareGl;

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    coords.forEach((pt, idx) => {
      const y = sampler.sampleSceneY(pt.x, pt.z);
      dummy.position.set(pt.x, y, pt.z);
      dummy.rotation.set(0, pt.rot, 0);
      dummy.scale.setScalar(pt.scale);
      dummy.updateMatrix();
      tInst.setMatrixAt(idx, dummy.matrix);
      cInst.setMatrixAt(idx, dummy.matrix);

      const shade = 0.84 + ((idx * 17) % 32) / 100;
      col.setHex(foliageHex).multiplyScalar(shade);
      cInst.setColorAt(idx, col);
    });
    tInst.instanceMatrix.needsUpdate = true;
    tInst.computeBoundingSphere();
    cInst.instanceMatrix.needsUpdate = true;
    if (cInst.instanceColor) cInst.instanceColor.needsUpdate = true;
    cInst.computeBoundingSphere();
    cityGroup.add(tInst);
    cityGroup.add(cInst);
  };

  spawnTreeInstances(treeCoords);

  // Unused color ref helper check
  void boatHullColors;

  return {
    isInsideWater: isPointInCityWaters,
    bridgeDeckHeightAt: (x: number, z: number): number => {
      for (let i = 0; i < bridgeSpans.length; i++) {
        const s = bridgeSpans[i];
        const segLenSq = s.dx * s.dx + s.dz * s.dz;
        if (segLenSq < 1) continue;
        const proj = ((x - s.x1) * s.dx + (z - s.z1) * s.dz) / segLenSq;
        if (proj < -0.05 || proj > 1.05) continue;
        const cx = s.x1 + proj * s.dx;
        const cz = s.z1 + proj * s.dz;
        const distSq = (x - cx) * (x - cx) + (z - cz) * (z - cz);
        if (distSq <= s.halfWidth * s.halfWidth) {
          return s.baseY + s.crownH;
        }
      }
      return -999;
    },
    appendChunk: (chunk: RealCityChunkData, chunkSwGl: boolean) => {
      if (chunk.waterways.length > 0) renderWaterways(chunk.waterways, false);
      if (chunk.railways.length > 0) renderRailways(chunk.railways, false);
      if (chunk.forests.length > 0) renderForests(chunk.forests);
      if (chunk.pitches.length > 0) renderPitches(chunk.pitches);
      chunk.roads.forEach((road) => {
        if (road.bridge) buildBridgeForRoad(road);
      });

      // Render newly streamed park & water polygons + trees inside parks
      const newParkTrees: Array<{ x: number; z: number; scale: number; rot: number }> = [];
      chunk.parks.forEach((p, idx) => {
        const shape = pointArrayToShape(p.polygon);
        if (!shape) return;
        const b = polygonBounds(p.polygon);
        const geo = trackGeo(new THREE.ShapeGeometry(shape));
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, forestFloorMat);
        mesh.position.y = sampler.sampleSceneY(b.cx, b.cz) + 0.015;
        mesh.receiveShadow = !chunkSwGl;
        cityGroup.add(mesh);

        for (let k = 0; k < 5; k++) {
          const h1 = Math.abs(Math.sin((idx + 1) * 11.7 + k * 7.1));
          const h2 = Math.abs(Math.cos((idx + 2) * 19.3 + k * 4.3));
          const tx = b.minX + h1 * b.width;
          const tz = b.minZ + h2 * b.depth;
          if (pointInPolygon2D(tx, tz, p.polygon) && !isPointInCityWaters(tx, tz, 2)) {
            newParkTrees.push({ x: tx, z: tz, scale: 0.9, rot: h1 * 6.2 });
          }
        }
      });
      chunk.waters.forEach((w) => {
        const shape = pointArrayToShape(w.polygon);
        if (!shape) return;
        const b = polygonBounds(w.polygon);
        const geo = trackGeo(new THREE.ShapeGeometry(shape));
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, riverWaterMat);
        mesh.position.y = Math.min(0.014, sampler.sampleSceneY(b.cx, b.cz) + 0.012);
        cityGroup.add(mesh);
      });
      chunk.beaches.forEach((be) => {
        const shape = pointArrayToShape(be.polygon);
        if (!shape) return;
        const geo = trackGeo(new THREE.ShapeGeometry(shape));
        geo.rotateX(-Math.PI / 2);
        const sandMesh = new THREE.Mesh(
          geo,
          trackMat(new THREE.MeshStandardMaterial({ color: 0xe6c88a, roughness: 0.94, side: THREE.DoubleSide }))
        );
        sandMesh.position.y = 0.022;
        cityGroup.add(sandMesh);
      });
      if (newParkTrees.length > 0) spawnTreeInstances(newParkTrees);
    },
    update: (elapsedSec: number, _deltaSec: number, polesOn: boolean) => {
      oceanNormalTex.offset.set((elapsedSec * 0.014) % 1, (elapsedSec * 0.009) % 1);
      riverNormalTex.offset.set((elapsedSec * 0.01) % 1, (elapsedSec * 0.022) % 1);

      if (surfFoamMeshes.length > 0) {
        surfFoamMat.opacity = 0.42 + 0.26 * (0.5 + 0.5 * Math.sin(elapsedSec * 1.45));
      }

      floodlightBulbs.forEach((mat) => {
        mat.emissiveIntensity = polesOn ? 2.4 : 0;
      });

      fountainJetMeshes.forEach((fj) => {
        const pulse = 0.88 + 0.22 * Math.sin(elapsedSec * 6.5 + fj.phase);
        fj.mesh.scale.set(1, pulse, 1);
        fj.mesh.position.y = fj.baseY * (0.94 + 0.06 * pulse);
      });

      // Realistic N-S vs E-W alternating traffic light cycles (~16 s cycle)
      if (signalRedMats.length === 2) {
        const cyc = elapsedSec % 16;
        const updatePhase = (idx: number, greenWin: boolean, amberWin: boolean) => {
          signalGreenMats[idx].emissiveIntensity = greenWin ? (polesOn ? 2.4 : 1.5) : 0;
          signalAmberMats[idx].emissiveIntensity = amberWin ? (polesOn ? 2.2 : 1.4) : 0;
          signalRedMats[idx].emissiveIntensity = !greenWin && !amberWin ? (polesOn ? 2.4 : 1.5) : 0;
        };
        updatePhase(0, cyc < 6.5, cyc >= 6.5 && cyc < 8.0);
        updatePhase(1, cyc >= 8.0 && cyc < 14.5, cyc >= 14.5);
      }

      // Move boats back and forth smoothly along real city rivers
      for (let i = 0; i < boatMovers.length; i++) {
        const b = boatMovers[i];
        const span = Math.max(10, b.totalLen - 16);
        const pingPong = Math.abs((((elapsedSec * b.speed + b.phase * span) % (span * 2)) + span * 2) % (span * 2) - span);
        const dirSign = (((elapsedSec * b.speed + b.phase * span) % (span * 2)) + span * 2) % (span * 2) > span ? -1 : 1;
        const pos = samplePolylinePoint(b.points, b.cumDist, 8 + pingPong);
        b.group.position.set(pos.x, b.baseY + Math.sin(elapsedSec * 2.1 + b.phase) * b.bobAmp, pos.z);
        b.group.rotation.y = pos.yaw + (dirSign < 0 ? Math.PI : 0);
      }

      // Move multi-car trains & trams along real OSM rail corridors
      for (let i = 0; i < trainCarMovers.length; i++) {
        const tr = trainCarMovers[i];
        const span = Math.max(20, tr.totalLen - 36);
        const cycle = (elapsedSec * tr.speed + tr.phase * span) % (span * 2);
        const dirSign = cycle > span ? -1 : 1;
        const leadDist = 18 + (dirSign > 0 ? cycle : span * 2 - cycle);
        for (let c = 0; c < tr.cars.length; c++) {
          const carDist = leadDist - dirSign * c * 12.8;
          const pt = samplePolylinePoint(tr.points, tr.cumDist, carDist);
          const gy = sampler.sampleSceneY(pt.x, pt.z);
          tr.cars[c].position.set(pt.x, gy + 0.06, pt.z);
          tr.cars[c].rotation.y = pt.yaw + (dirSign < 0 ? Math.PI : 0);
        }
      }
    },
  };
}
