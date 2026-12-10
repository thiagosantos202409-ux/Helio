import * as THREE from 'three';
import { RealCityData } from '../types/solar';
import { IntegratedTerrainHeightSampler } from '../services/customTerrainAssetLoader';
import {
  REAL_CITY_TRAFFIC_POOL_CAPS,
  RealCityTrafficState,
} from '../services/realCityTrafficService';
import { humanWalkSpeedFromSeed } from './RealisticHumanBuilder';
import {
  buildCitizenDemographicProfile,
  CitizenDemographicProfile,
  describeThermalWardrobeBand,
  RealCityClimateCrowdContext,
  RealCityPopulationSnapshot,
  Resolved3DOutfit,
  resolveOutfitForClimate,
} from '../services/realCityPopulationService';

interface PolylineChain {
  pts: Array<[number, number]>;
  segLengths: number[];
  cumLengths: number[];
  totalLen: number;
  dirX: number[];
  dirZ: number[];
  nextIndices: number[];
  primaryAxis: 'ns' | 'ew';
}

interface VehicleAgent {
  kind: 'car' | 'bus' | 'truck';
  poolIdx: number;
  chainIdx: number;
  distAlong: number;
  speed: number;
  maxSpeed: number;
  lengthM: number;
  braking: boolean;
  phase: number;
}

interface BikeAgent {
  poolIdx: number;
  chainIdx: number;
  distAlong: number;
  speed: number;
  phase: number;
}

interface PedestrianAgent {
  poolIdx: number;
  chainIdx: number;
  distAlong: number;
  direction: 1 | -1;
  speed: number;
  walkPhase: number;
  profile: CitizenDemographicProfile;
  outfit: Resolved3DOutfit;
}

export interface RealCityLivingTrafficRig {
  update: (
    deltaSec: number,
    elapsedSec: number,
    polesOn: boolean,
    trafficState?: RealCityTrafficState,
    climateCtx?: RealCityClimateCrowdContext
  ) => void;
  getPopulationSnapshot: () => RealCityPopulationSnapshot;
  dispose: () => void;
}

function offsetPolyline(
  pts: Array<[number, number]>,
  rightOffsetM: number,
  reverse: boolean
): Array<[number, number]> {
  const ordered = reverse ? [...pts].reverse() : pts;
  const out: Array<[number, number]> = [];
  for (let i = 0; i < ordered.length; i++) {
    const [x, z] = ordered[i];
    const prev = ordered[Math.max(0, i - 1)];
    const next = ordered[Math.min(ordered.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) {
      out.push([x, z]);
      continue;
    }
    const ux = dx / len;
    const uz = dz / len;
    out.push([x + -uz * rightOffsetM, z + ux * rightOffsetM]);
  }
  return out;
}

function subdividePolyline(pts: Array<[number, number]>, maxSegM = 120): Array<[number, number]> {
  if (pts.length < 2) return pts;
  const out: Array<[number, number]> = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len > maxSegM) {
      const steps = Math.ceil(len / maxSegM);
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        out.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
      }
    } else {
      out.push([x1, z1]);
    }
  }
  return out;
}

function buildChain(pts: Array<[number, number]>): PolylineChain | null {
  const sub = subdividePolyline(pts, 120);
  if (sub.length < 2) return null;
  const clean: Array<[number, number]> = [sub[0]];
  for (let i = 1; i < sub.length; i++) {
    const prev = clean[clean.length - 1];
    if (Math.hypot(sub[i][0] - prev[0], sub[i][1] - prev[1]) >= 1.2) {
      clean.push(sub[i]);
    }
  }
  if (clean.length < 2) return null;

  const segLengths: number[] = [];
  const cumLengths: number[] = [0];
  const dirX: number[] = [];
  const dirZ: number[] = [];
  let totalLen = 0;

  for (let i = 0; i < clean.length - 1; i++) {
    const dx = clean[i + 1][0] - clean[i][0];
    const dz = clean[i + 1][1] - clean[i][1];
    const len = Math.hypot(dx, dz);
    segLengths.push(len);
    totalLen += len;
    cumLengths.push(totalLen);
    dirX.push(len > 1e-4 ? dx / len : 1);
    dirZ.push(len > 1e-4 ? dz / len : 0);
  }
  if (totalLen < 6) return null;

  const overallDx = Math.abs(clean[clean.length - 1][0] - clean[0][0]);
  const overallDz = Math.abs(clean[clean.length - 1][1] - clean[0][1]);
  return {
    pts: clean,
    segLengths,
    cumLengths,
    totalLen,
    dirX,
    dirZ,
    nextIndices: [],
    primaryAxis: overallDz >= overallDx ? 'ns' : 'ew',
  };
}

function sortChainsBySpawnProximity(chains: PolylineChain[], sx: number, sz: number): void {
  chains.sort((a, b) => {
    const am = a.pts[Math.floor(a.pts.length / 2)];
    const bm = b.pts[Math.floor(b.pts.length / 2)];
    return Math.hypot(am[0] - sx, am[1] - sz) - Math.hypot(bm[0] - sx, bm[1] - sz);
  });
}

function connectChains(chains: PolylineChain[], maxLinkDist = 8.5): void {
  for (let i = 0; i < chains.length; i++) {
    const endPt = chains[i].pts[chains[i].pts.length - 1];
    const endDirX = chains[i].dirX[chains[i].dirX.length - 1];
    const endDirZ = chains[i].dirZ[chains[i].dirZ.length - 1];
    const candidates: number[] = [];

    for (let j = 0; j < chains.length; j++) {
      if (i === j) continue;
      const startPt = chains[j].pts[0];
      const dist = Math.hypot(startPt[0] - endPt[0], startPt[1] - endPt[1]);
      if (dist <= maxLinkDist) {
        const dot = endDirX * chains[j].dirX[0] + endDirZ * chains[j].dirZ[0];
        if (dot > -0.78) {
          candidates.push(j);
        }
      }
    }
    chains[i].nextIndices = candidates;
  }
}

function sampleChainPoint(
  chain: PolylineChain,
  distAlong: number,
  outPos: { x: number; z: number; yaw: number; dirX: number; dirZ: number }
): void {
  const clamped = Math.max(0, Math.min(chain.totalLen, distAlong));
  let seg = 0;
  for (let i = 0; i < chain.segLengths.length; i++) {
    if (clamped <= chain.cumLengths[i + 1] || i === chain.segLengths.length - 1) {
      seg = i;
      break;
    }
  }
  const segStart = chain.cumLengths[seg];
  const segLen = Math.max(0.001, chain.segLengths[seg]);
  const t = Math.max(0, Math.min(1, (clamped - segStart) / segLen));
  const p0 = chain.pts[seg];
  const p1 = chain.pts[seg + 1];
  outPos.x = p0[0] + (p1[0] - p0[0]) * t;
  outPos.z = p0[1] + (p1[1] - p0[1]) * t;
  outPos.dirX = chain.dirX[seg];
  outPos.dirZ = chain.dirZ[seg];
  outPos.yaw = Math.atan2(outPos.dirX, outPos.dirZ);
}

function seededRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

const DEFAULT_CLIMATE_CTX: RealCityClimateCrowdContext = {
  temperatureC: 21,
  feelsLikeC: 21,
  conditionId: 'partly_cloudy',
  precipKind: 'none',
  windSpeedKmh: 12,
  localHourFraction: 14,
  hasFrost: false,
  isCoastalOrWaterfront: false,
  multipleGestationBoost: 0,
};

const NON_MOTORIZED_ROAD_KINDS = new Set([
  'footway',
  'pedestrian',
  'cycleway',
  'steps',
  'path',
  'track',
  'bridleway',
  'runway',
]);

function isLeftHandTrafficCountry(country: string, lat: number, lng: number): boolean {
  const c = (country || '').toLowerCase();
  if (
    /united kingdom|reino unido|england|inglaterra|scotland|esc[oó]cia|wales|irlanda|ireland|japan|jap[aã]o|australia|austr[aá]lia|new zealand|nova zel[aâ]ndia|india|[ií]ndia|thailand|tail[aâ]ndia|singapore|cingapura|singapura|malaysia|mal[aá]sia|indonesia|indon[eé]sia|south africa|[aá]frica do sul|hong kong|kenya|qu[eê]nia|pakistan|paquist[aã]o|bangladesh|sri lanka|jamaica|bahamas|malta|cyprus|chipre/i.test(
      c
    )
  ) {
    return true;
  }
  // Fallback coordinate checks for major LHT cities (London / Tokyo / Sydney) if country metadata omitted
  if (Math.abs(lat - 51.507) < 0.8 && Math.abs(lng - -0.127) < 1.2) return true;
  if (Math.abs(lat - 35.676) < 0.8 && Math.abs(lng - 139.65) < 1.2) return true;
  if (Math.abs(lat - -33.868) < 0.8 && Math.abs(lng - 151.209) < 1.2) return true;
  return false;
}

export function buildRealCityLivingTraffic(
  cityGroup: THREE.Group,
  data: RealCityData,
  sampler: IntegratedTerrainHeightSampler,
  isSoftwareGl: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): RealCityLivingTrafficRig {
  const driveChains: PolylineChain[] = [];
  const bikeChains: PolylineChain[] = [];
  const pedChains: PolylineChain[] = [];

  const leftHandTraffic = isLeftHandTrafficCountry(data.country, data.latitude, data.longitude);
  const laneSign = leftHandTraffic ? -1 : 1;

  const usableRoads = data.roads.filter((r) => r.points.length >= 2 && r.kind !== 'runway');
  let driveCandidates = usableRoads.filter(
    (r) => !NON_MOTORIZED_ROAD_KINDS.has(r.kind) && (r.kind !== 'service' || (r.width || 0) >= 4.2)
  );
  if (driveCandidates.length < 2) {
    driveCandidates = usableRoads.filter((r) => !NON_MOTORIZED_ROAD_KINDS.has(r.kind));
  }

  driveCandidates.forEach((road) => {
    const w = Math.max(3.6, road.width || 6);
    const laneOff = Math.max(1.15, Math.min(2.15, w * 0.24)) * laneSign;
    const fwdDrive = buildChain(offsetPolyline(road.points, laneOff, false));
    const revDrive = buildChain(offsetPolyline(road.points, laneOff, true));
    if (fwdDrive) driveChains.push(fwdDrive);
    if (revDrive) driveChains.push(revDrive);
  });

  usableRoads.forEach((road) => {
    const w = Math.max(3.2, road.width || 6);
    const isPedOnly =
      road.kind === 'footway' ||
      road.kind === 'pedestrian' ||
      road.kind === 'steps' ||
      road.kind === 'path';

    if (road.kind === 'cycleway') {
      const fwdBike = buildChain(offsetPolyline(road.points, 0.75 * laneSign, false));
      const revBike = buildChain(offsetPolyline(road.points, 0.75 * laneSign, true));
      if (fwdBike) bikeChains.push(fwdBike);
      if (revBike) bikeChains.push(revBike);
    } else if (!isPedOnly && w >= 4.5) {
      const bikeOff = Math.max(1.9, Math.min(3.4, w * 0.43)) * laneSign;
      const fwdBike = buildChain(offsetPolyline(road.points, bikeOff, false));
      const revBike = buildChain(offsetPolyline(road.points, bikeOff, true));
      if (fwdBike) bikeChains.push(fwdBike);
      if (revBike) bikeChains.push(revBike);
    }

    const pedOff = isPedOnly ? 0.75 : Math.max(2.6, Math.min(4.8, w * 0.58 + 0.55));
    const sideA = buildChain(offsetPolyline(road.points, pedOff, false));
    const sideB = buildChain(offsetPolyline(road.points, -pedOff, false));
    if (sideA) pedChains.push(sideA);
    if (sideB) pedChains.push(sideB);
  });

  data.parks.slice(0, 24).forEach((park) => {
    if (park.polygon.length >= 3) {
      const closed = [...park.polygon, park.polygon[0]];
      const pChain = buildChain(closed);
      if (pChain) pedChains.push(pChain);
    }
  });

  if (driveChains.length < 2) {
    const [sx, sz] = data.spawnPoint;
    const loopPts: Array<[number, number]> = [
      [sx - 48, sz - 48],
      [sx + 48, sz - 48],
      [sx + 48, sz + 48],
      [sx - 48, sz + 48],
      [sx - 48, sz - 48],
    ];
    const c1 = buildChain(offsetPolyline(loopPts, 1.8 * laneSign, false));
    const c2 = buildChain(offsetPolyline(loopPts, 1.8 * laneSign, true));
    if (c1) driveChains.push(c1);
    if (c2) driveChains.push(c2);
    const b1 = buildChain(offsetPolyline(loopPts, 3.0 * laneSign, false));
    if (b1) bikeChains.push(b1);
    const p1 = buildChain(offsetPolyline(loopPts, 4.2, false));
    if (p1) pedChains.push(p1);
  }
  if (bikeChains.length === 0) bikeChains.push(...driveChains);
  if (pedChains.length === 0) pedChains.push(...bikeChains);

  const [spawnX, spawnZ] = data.spawnPoint;
  sortChainsBySpawnProximity(driveChains, spawnX, spawnZ);
  sortChainsBySpawnProximity(bikeChains, spawnX, spawnZ);
  sortChainsBySpawnProximity(pedChains, spawnX, spawnZ);

  connectChains(driveChains, 9.5);
  connectChains(bikeChains, 10.0);
  connectChains(pedChains, 10.0);

  const isLondon =
    /london|londres/i.test(data.cityName) ||
    (Math.abs(data.latitude - 51.507) < 0.35 && Math.abs(data.longitude - -0.127) < 0.45);

  const capScale = isSoftwareGl ? 0.65 : 1.0;
  const maxCars = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.cars * capScale);
  const maxBuses = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.buses * capScale);
  const maxTrucks = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.trucks * capScale);
  const maxBikes = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.bikes * capScale);
  const maxPeds = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.pedestrians * capScale);

  // Vehicle Materials
  const carPaintMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.52 }));
  const cabinGlassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.78 }));
  const headLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef3c7, emissiveIntensity: 0.25, roughness: 0.2 })
  );
  const tailLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.6, roughness: 0.25 })
  );
  const busBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.28 }));
  const busWinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xfef08a,
      emissiveIntensity: 0.15,
      roughness: 0.2,
      metalness: 0.5,
    })
  );
  const truckCabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.32 }));
  const truckCargoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.15 }));
  const bikeFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 }));
  const bikeRiderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));

  // Pedestrian Multi-Part Instanced Wardrobe & Anatomy Materials
  const pedClothMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));
  const pedSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 }));
  const pedUmbrellaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, side: THREE.DoubleSide })
  );
  const pedCaneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.48, metalness: 0.22 }));

  // Vehicle Instanced Meshes
  const carBodyInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1.86, 0.64, 4.15)), carPaintMat, maxCars);
  const carCabinInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1.56, 0.54, 2.15)), cabinGlassMat, maxCars);
  const carHeadInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1.48, 0.14, 0.1)), headLightMat, maxCars);
  const carTailInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1.48, 0.14, 0.1)), tailLightMat, maxCars);

  const busHeight = isLondon ? 3.55 : 2.68;
  const busBodyInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(2.42, busHeight, 9.2)), busBodyMat, maxBuses);
  const busWinInst = new THREE.InstancedMesh(
    trackGeo(new THREE.BoxGeometry(2.46, isLondon ? 2.05 : 1.05, 8.2)),
    busWinMat,
    maxBuses
  );
  const busHeadInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1.95, 0.22, 0.12)), headLightMat, maxBuses);
  const busTailInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1.95, 0.22, 0.12)), tailLightMat, maxBuses);

  const truckCabInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(2.26, 2.35, 2.25)), truckCabMat, maxTrucks);
  const truckCargoInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(2.38, 2.68, 6.2)), truckCargoMat, maxTrucks);
  const truckHeadInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1.85, 0.2, 0.12)), headLightMat, maxTrucks);
  const truckTailInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1.9, 0.2, 0.12)), tailLightMat, maxTrucks);

  const bikeFrameInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(0.24, 0.68, 1.56)), bikeFrameMat, maxBikes);
  const bikeRiderInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(0.46, 0.92, 0.56)), bikeRiderMat, maxBikes);

  // Articulated Hyper-Realistic 3D Pedestrians (Ages 0-120, Carried 0-Yr Babies, Pregnant Bellies 0-9m Normal & Multi, Seasonal Wardrobe)
  const pedTorsoGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.145, 0.54, 12));
  pedTorsoGeo.scale(1.06, 1.0, 0.68);
  const pedTorsoInst = new THREE.InstancedMesh(pedTorsoGeo, pedClothMat, maxPeds);

  const pedHeadGeo = trackGeo(new THREE.SphereGeometry(0.118, 12, 10));
  pedHeadGeo.scale(0.92, 1.08, 0.98);
  const pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, pedSkinMat, maxPeds);

  const pedHairGeo = trackGeo(new THREE.SphereGeometry(0.128, 10, 8));
  const pedHairInst = new THREE.InstancedMesh(pedHairGeo, pedClothMat, maxPeds);

  const pedArmGeo = trackGeo(new THREE.CapsuleGeometry(0.045, 0.36, 5, 8));
  pedArmGeo.translate(0, -0.22, 0);
  const pedArmLInst = new THREE.InstancedMesh(pedArmGeo, pedClothMat, maxPeds);
  const pedArmRInst = new THREE.InstancedMesh(pedArmGeo, pedClothMat, maxPeds);

  const pedUpperLegGeo = trackGeo(new THREE.CapsuleGeometry(0.064, 0.22, 5, 8));
  pedUpperLegGeo.translate(0, -0.17, 0);
  const pedUpperLegLInst = new THREE.InstancedMesh(pedUpperLegGeo, pedClothMat, maxPeds);
  const pedUpperLegRInst = new THREE.InstancedMesh(pedUpperLegGeo, pedClothMat, maxPeds);

  const pedLowerLegGeo = trackGeo(new THREE.CapsuleGeometry(0.052, 0.24, 5, 8));
  pedLowerLegGeo.translate(0, -0.5, 0);
  const pedLowerLegLInst = new THREE.InstancedMesh(pedLowerLegGeo, pedClothMat, maxPeds);
  const pedLowerLegRInst = new THREE.InstancedMesh(pedLowerLegGeo, pedClothMat, maxPeds);

  const pedShoeGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.12, 4, 8));
  pedShoeGeo.rotateX(Math.PI / 2);
  pedShoeGeo.scale(1.05, 0.72, 1.0);
  pedShoeGeo.translate(0, -0.665, 0.035);
  const pedShoeLInst = new THREE.InstancedMesh(pedShoeGeo, pedClothMat, maxPeds);
  const pedShoeRInst = new THREE.InstancedMesh(pedShoeGeo, pedClothMat, maxPeds);

  const pedSkirtGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.26, 0.62, 12));
  pedSkirtGeo.translate(0, -0.32, 0);
  const pedSkirtInst = new THREE.InstancedMesh(pedSkirtGeo, pedClothMat, maxPeds);

  const pedBellyGeo = trackGeo(new THREE.SphereGeometry(0.18, 12, 10));
  const pedBellyInst = new THREE.InstancedMesh(pedBellyGeo, pedClothMat, maxPeds);

  const pedBabyTorsoGeo = trackGeo(new THREE.CapsuleGeometry(0.09, 0.18, 4, 8));
  const pedBabyTorsoInst = new THREE.InstancedMesh(pedBabyTorsoGeo, pedClothMat, maxPeds);
  const pedBabyHeadGeo = trackGeo(new THREE.SphereGeometry(0.088, 10, 8));
  const pedBabyHeadInst = new THREE.InstancedMesh(pedBabyHeadGeo, pedSkinMat, maxPeds);

  const pedUmbrellaGeo = trackGeo(new THREE.ConeGeometry(0.55, 0.17, 10));
  const pedUmbrellaInst = new THREE.InstancedMesh(pedUmbrellaGeo, pedUmbrellaMat, maxPeds);

  const pedCaneGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.013, 0.8, 6));
  pedCaneGeo.translate(0, -0.4, 0);
  const pedCaneInst = new THREE.InstancedMesh(pedCaneGeo, pedCaneMat, maxPeds);

  const allInsts = [
    carBodyInst,
    carCabinInst,
    carHeadInst,
    carTailInst,
    busBodyInst,
    busWinInst,
    busHeadInst,
    busTailInst,
    truckCabInst,
    truckCargoInst,
    truckHeadInst,
    truckTailInst,
    bikeFrameInst,
    bikeRiderInst,
    pedTorsoInst,
    pedHeadInst,
    pedHairInst,
    pedArmLInst,
    pedArmRInst,
    pedUpperLegLInst,
    pedUpperLegRInst,
    pedLowerLegLInst,
    pedLowerLegRInst,
    pedShoeLInst,
    pedShoeRInst,
    pedSkirtInst,
    pedBellyInst,
    pedBabyTorsoInst,
    pedBabyHeadInst,
    pedUmbrellaInst,
    pedCaneInst,
  ];
  allInsts.forEach((inst) => {
    inst.frustumCulled = false;
    inst.castShadow = false;
    inst.receiveShadow = false;
    cityGroup.add(inst);
  });

  // Color Palettes
  const carPalette = [0xe2e8f0, 0x334155, 0x1e3a8a, 0x991b1b, 0x0f766e, 0xfacc15, 0x475569, 0xf8fafc, 0x0284c7];
  const busPalette = isLondon ? [0xc8102e, 0xdc2626] : [0x2563eb, 0x059669, 0xd97706, 0x0284c7, 0xdc2626];
  const truckCabPalette = [0xf8fafc, 0x1d4ed8, 0xb91c1c, 0x334155, 0x047857];
  const truckCargoPalette = [0xf1f5f9, 0xe2e8f0, 0xcbd5e1, 0xfef3c7, 0xdbeafe];
  const riderPalette = [0xef4444, 0x3b82f6, 0x22c55e, 0xf59e0b, 0xa855f7, 0x06b6d4];
  const babyBlanketColors = [0xbae6fd, 0xfbcfe8, 0xfef08a, 0xa7f3d0, 0xf8fafc, 0xddd6fe];

  const cTmp = new THREE.Color();
  const vehicleAgents: VehicleAgent[] = [];
  const bikeAgents: BikeAgent[] = [];
  const pedAgents: PedestrianAgent[] = [];

  const pickBiasedChainIdx = (i: number, totalChains: number, stride = 1): number => {
    if (totalChains <= 1) return 0;
    const coreCount = Math.max(1, Math.min(totalChains, Math.ceil(totalChains * 0.42)));
    if (i % 4 !== 3) {
      return (i * stride) % coreCount;
    }
    return (i * stride) % totalChains;
  };

  for (let i = 0; i < maxCars; i++) {
    const chainIdx = pickBiasedChainIdx(i, driveChains.length, 1);
    const ch = driveChains[chainIdx];
    vehicleAgents.push({
      kind: 'car',
      poolIdx: i,
      chainIdx,
      distAlong: seededRand(i * 3.1 + 1) * ch.totalLen,
      speed: 8.5 + seededRand(i * 5.7) * 4.5,
      maxSpeed: 9.5 + seededRand(i * 7.3) * 5.5,
      lengthM: 4.3,
      braking: false,
      phase: seededRand(i * 11.3) * 10,
    });
    cTmp.setHex(carPalette[i % carPalette.length]);
    carBodyInst.setColorAt(i, cTmp);
    cTmp.setHex(0xffffff);
    carHeadInst.setColorAt(i, cTmp);
    cTmp.setHex(0xef4444);
    carTailInst.setColorAt(i, cTmp);
  }

  for (let i = 0; i < maxBuses; i++) {
    const chainIdx = pickBiasedChainIdx(i, driveChains.length, 2);
    const ch = driveChains[chainIdx];
    vehicleAgents.push({
      kind: 'bus',
      poolIdx: i,
      chainIdx,
      distAlong: seededRand(i * 4.9 + 19) * ch.totalLen,
      speed: 6.8 + seededRand(i * 6.1) * 2.5,
      maxSpeed: 7.2 + seededRand(i * 8.1) * 2.8,
      lengthM: 9.4,
      braking: false,
      phase: seededRand(i * 13.7) * 10,
    });
    cTmp.setHex(busPalette[i % busPalette.length]);
    busBodyInst.setColorAt(i, cTmp);
    cTmp.setHex(0xffffff);
    busHeadInst.setColorAt(i, cTmp);
    cTmp.setHex(0xef4444);
    busTailInst.setColorAt(i, cTmp);
  }

  for (let i = 0; i < maxTrucks; i++) {
    const chainIdx = pickBiasedChainIdx(i, driveChains.length, 3);
    const ch = driveChains[chainIdx];
    vehicleAgents.push({
      kind: 'truck',
      poolIdx: i,
      chainIdx,
      distAlong: seededRand(i * 6.7 + 41) * ch.totalLen,
      speed: 6.2 + seededRand(i * 3.9) * 2.4,
      maxSpeed: 6.8 + seededRand(i * 9.3) * 2.6,
      lengthM: 8.8,
      braking: false,
      phase: seededRand(i * 17.1) * 10,
    });
    cTmp.setHex(truckCabPalette[i % truckCabPalette.length]);
    truckCabInst.setColorAt(i, cTmp);
    cTmp.setHex(truckCargoPalette[(i * 2) % truckCargoPalette.length]);
    truckCargoInst.setColorAt(i, cTmp);
    cTmp.setHex(0xffffff);
    truckHeadInst.setColorAt(i, cTmp);
    cTmp.setHex(0xef4444);
    truckTailInst.setColorAt(i, cTmp);
  }

  for (let i = 0; i < maxBikes; i++) {
    const chainIdx = pickBiasedChainIdx(i, bikeChains.length, 1);
    const ch = bikeChains[chainIdx];
    bikeAgents.push({
      poolIdx: i,
      chainIdx,
      distAlong: seededRand(i * 8.3 + 77) * ch.totalLen,
      speed: 4.2 + seededRand(i * 2.9) * 2.2,
      phase: seededRand(i * 19.3) * Math.PI * 2,
    });
    cTmp.setHex(riderPalette[i % riderPalette.length]);
    bikeRiderInst.setColorAt(i, cTmp);
  }

  let currentClimateCtx: RealCityClimateCrowdContext = { ...DEFAULT_CLIMATE_CTX };
  let lastOutfitKey = '';
  let lastActivePeds = maxPeds;

  const applyCitizenColors = (idx: number, profile: CitizenDemographicProfile, outfit: Resolved3DOutfit, ctx: RealCityClimateCrowdContext) => {
    cTmp.setHex(outfit.torsoColorHex);
    pedTorsoInst.setColorAt(idx, cTmp);
    pedBellyInst.setColorAt(idx, cTmp);

    cTmp.setHex(profile.skinColorHex);
    pedHeadInst.setColorAt(idx, cTmp);

    cTmp.setHex(outfit.wearsWinterCap ? outfit.outerCoatHex : profile.hairColorHex);
    pedHairInst.setColorAt(idx, cTmp);

    cTmp.setHex(outfit.armColorHex);
    pedArmLInst.setColorAt(idx, cTmp);
    pedArmRInst.setColorAt(idx, cTmp);

    cTmp.setHex(outfit.upperLegColorHex);
    pedUpperLegLInst.setColorAt(idx, cTmp);
    pedUpperLegRInst.setColorAt(idx, cTmp);

    cTmp.setHex(outfit.lowerLegColorHex);
    pedLowerLegLInst.setColorAt(idx, cTmp);
    pedLowerLegRInst.setColorAt(idx, cTmp);

    cTmp.setHex(outfit.shoeColorHex);
    pedShoeLInst.setColorAt(idx, cTmp);
    pedShoeRInst.setColorAt(idx, cTmp);

    cTmp.setHex(outfit.skirtColorHex);
    pedSkirtInst.setColorAt(idx, cTmp);

    cTmp.setHex(outfit.umbrellaColorHex);
    pedUmbrellaInst.setColorAt(idx, cTmp);

    cTmp.setHex(profile.infantSkinHex);
    pedBabyHeadInst.setColorAt(idx, cTmp);

    const babyClothHex =
      ctx.feelsLikeC <= 12
        ? babyBlanketColors[profile.infantOutfitStyleSeed % babyBlanketColors.length]
        : 0xffffff;
    cTmp.setHex(
      ctx.feelsLikeC <= 12
        ? babyClothHex
        : babyBlanketColors[(profile.infantOutfitStyleSeed + 2) % babyBlanketColors.length]
    );
    pedBabyTorsoInst.setColorAt(idx, cTmp);
  };

  for (let i = 0; i < maxPeds; i++) {
    const chainIdx = pickBiasedChainIdx(i, pedChains.length, 1);
    const ch = pedChains[chainIdx];
    const profile = buildCitizenDemographicProfile(i, 0);
    const outfit = resolveOutfitForClimate(profile, currentClimateCtx);
    pedAgents.push({
      poolIdx: i,
      chainIdx,
      distAlong: seededRand(i * 9.7 + 101) * ch.totalLen,
      direction: i % 2 === 0 ? 1 : -1,
      speed: humanWalkSpeedFromSeed(i + 7) * profile.walkSpeedMult,
      walkPhase: seededRand(i * 15.1) * Math.PI * 2,
      profile,
      outfit,
    });
    applyCitizenColors(i, profile, outfit, currentClimateCtx);
  }

  const markPedColorsDirty = () => {
    [
      pedTorsoInst,
      pedBellyInst,
      pedHeadInst,
      pedHairInst,
      pedArmLInst,
      pedArmRInst,
      pedUpperLegLInst,
      pedUpperLegRInst,
      pedLowerLegLInst,
      pedLowerLegRInst,
      pedShoeLInst,
      pedShoeRInst,
      pedSkirtInst,
      pedBabyTorsoInst,
      pedBabyHeadInst,
      pedUmbrellaInst,
    ].forEach((inst) => {
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    });
  };

  [
    carBodyInst,
    carHeadInst,
    carTailInst,
    busBodyInst,
    busHeadInst,
    busTailInst,
    truckCabInst,
    truckCargoInst,
    truckHeadInst,
    truckTailInst,
    bikeRiderInst,
  ].forEach((inst) => {
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  });
  markPedColorsDirty();

  const dummyPos = { x: 0, z: 0, yaw: 0, dirX: 0, dirZ: 1 };
  const mat4 = new THREE.Matrix4();
  const posVec = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scaleOne = new THREE.Vector3(1, 1, 1);
  const scaleVec = new THREE.Vector3(1, 1, 1);
  const zeroScale = new THREE.Vector3(0, 0, 0);
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const brakeColor = new THREE.Color();

  return {
    update: (deltaSec, elapsedSec, polesOn, trafficState, climateCtx) => {
      const dt = Math.min(0.1, Math.max(0.001, deltaSec));
      if (climateCtx) {
        currentClimateCtx = climateCtx;
        const boost = Math.max(0, Math.round(climateCtx.multipleGestationBoost ?? 0));
        const hourBucket = Math.floor(climateCtx.localHourFraction);
        const outfitKey = `${Math.round(climateCtx.feelsLikeC * 2)}_${climateCtx.conditionId}_${climateCtx.precipKind}_${climateCtx.windSpeedKmh >= 32 ? 1 : 0}_${hourBucket}_${climateCtx.isCoastalOrWaterfront ? 1 : 0}_${boost}`;
        if (outfitKey !== lastOutfitKey) {
          lastOutfitKey = outfitKey;
          for (let i = 0; i < pedAgents.length; i++) {
            const agent = pedAgents[i];
            if (boost !== undefined) {
              agent.profile = buildCitizenDemographicProfile(i, boost);
              agent.speed = humanWalkSpeedFromSeed(i + 7) * agent.profile.walkSpeedMult;
            }
            agent.outfit = resolveOutfitForClimate(agent.profile, climateCtx);
            applyCitizenColors(i, agent.profile, agent.outfit, climateCtx);
          }
          markPedColorsDirty();
        }
      }

      const carRatio = trafficState ? trafficState.carRatio : 0.45;
      const busRatio = trafficState ? trafficState.busRatio : 0.45;
      const truckRatio = trafficState ? trafficState.truckRatio : 0.45;
      const bikeRatio = trafficState ? trafficState.bikeRatio : 0.45;
      const pedRatio = trafficState ? trafficState.pedestrianRatio : 0.45;
      const speedMult = trafficState ? trafficState.speedMultiplier : 1.0;
      const congestion = trafficState ? trafficState.congestionFactor : 0.35;

      const activeCars = Math.min(maxCars, Math.round(maxCars * carRatio));
      const activeBuses = Math.min(maxBuses, Math.round(maxBuses * busRatio));
      const activeTrucks = Math.min(maxTrucks, Math.round(maxTrucks * truckRatio));
      const activeBikes = Math.min(maxBikes, Math.round(maxBikes * bikeRatio));
      const activePeds = Math.min(maxPeds, Math.round(maxPeds * pedRatio));
      lastActivePeds = activePeds;

      carBodyInst.count = activeCars;
      carCabinInst.count = activeCars;
      carHeadInst.count = activeCars;
      carTailInst.count = activeCars;
      carBodyInst.visible = activeCars > 0;
      carCabinInst.visible = activeCars > 0;
      carHeadInst.visible = activeCars > 0;
      carTailInst.visible = activeCars > 0;

      busBodyInst.count = activeBuses;
      busWinInst.count = activeBuses;
      busHeadInst.count = activeBuses;
      busTailInst.count = activeBuses;
      busBodyInst.visible = activeBuses > 0;
      busWinInst.visible = activeBuses > 0;
      busHeadInst.visible = activeBuses > 0;
      busTailInst.visible = activeBuses > 0;

      truckCabInst.count = activeTrucks;
      truckCargoInst.count = activeTrucks;
      truckHeadInst.count = activeTrucks;
      truckTailInst.count = activeTrucks;
      truckCabInst.visible = activeTrucks > 0;
      truckCargoInst.visible = activeTrucks > 0;
      truckHeadInst.visible = activeTrucks > 0;
      truckTailInst.visible = activeTrucks > 0;

      bikeFrameInst.count = activeBikes;
      bikeRiderInst.count = activeBikes;
      bikeFrameInst.visible = activeBikes > 0;
      bikeRiderInst.visible = activeBikes > 0;

      [
        pedTorsoInst,
        pedHeadInst,
        pedHairInst,
        pedArmLInst,
        pedArmRInst,
        pedUpperLegLInst,
        pedUpperLegRInst,
        pedLowerLegLInst,
        pedLowerLegRInst,
        pedShoeLInst,
        pedShoeRInst,
        pedSkirtInst,
        pedBellyInst,
        pedBabyTorsoInst,
        pedBabyHeadInst,
        pedUmbrellaInst,
        pedCaneInst,
      ].forEach((inst) => {
        inst.count = activePeds;
        inst.visible = activePeds > 0;
      });

      headLightMat.emissiveIntensity = polesOn ? 2.8 : 0.25;
      tailLightMat.emissiveIntensity = polesOn ? 1.55 : 0.75;
      busWinMat.emissiveIntensity = polesOn ? 1.45 : 0.12;

      const greenAxis: 'ns' | 'ew' = Math.floor(elapsedSec / 14) % 2 === 0 ? 'ns' : 'ew';
      const totalActiveVehicles = activeCars + activeBuses + activeTrucks;

      let tailColorDirty = false;
      for (let i = 0; i < vehicleAgents.length; i++) {
        const v = vehicleAgents[i];
        const isActive =
          (v.kind === 'car' && v.poolIdx < activeCars) ||
          (v.kind === 'bus' && v.poolIdx < activeBuses) ||
          (v.kind === 'truck' && v.poolIdx < activeTrucks);
        if (!isActive) continue;

        const chain = driveChains[v.chainIdx];
        let targetSpeed = v.maxSpeed * speedMult;
        let shouldBrake = false;

        if (congestion >= 0.32 && chain.primaryAxis !== greenAxis) {
          const distToEnd = chain.totalLen - v.distAlong;
          if (distToEnd > 1.5 && distToEnd < 10.5) {
            targetSpeed = 0;
            shouldBrake = true;
          }
        }

        const minHeadway = v.lengthM + 2.8 + congestion * 2.5;
        for (let j = 0; j < vehicleAgents.length; j++) {
          if (i === j) continue;
          const other = vehicleAgents[j];
          if (other.chainIdx !== v.chainIdx) continue;
          const otherActive =
            (other.kind === 'car' && other.poolIdx < activeCars) ||
            (other.kind === 'bus' && other.poolIdx < activeBuses) ||
            (other.kind === 'truck' && other.poolIdx < activeTrucks);
          if (!otherActive) continue;

          const gap = other.distAlong - v.distAlong - (v.lengthM * 0.5 + other.lengthM * 0.5);
          if (gap > -0.5 && gap < minHeadway + 8.0) {
            if (gap < minHeadway) {
              targetSpeed = Math.min(targetSpeed, other.speed * 0.55);
              shouldBrake = true;
            } else {
              targetSpeed = Math.min(targetSpeed, other.speed * 0.95);
            }
          }
        }

        const accel = targetSpeed < v.speed ? 14.0 : 5.5;
        v.speed += (targetSpeed - v.speed) * Math.min(1, accel * dt);
        if (v.speed < 0.08 && targetSpeed === 0) v.speed = 0;
        v.braking = shouldBrake || (targetSpeed < v.speed - 0.6);

        v.distAlong += v.speed * dt;
        if (v.distAlong >= chain.totalLen) {
          if (chain.nextIndices.length > 0) {
            const pick = Math.floor(seededRand(v.poolIdx * 3.7 + elapsedSec * 0.5) * chain.nextIndices.length);
            v.chainIdx = chain.nextIndices[pick % chain.nextIndices.length];
            v.distAlong = 0.5;
          } else {
            v.chainIdx = (v.chainIdx + 1) % driveChains.length;
            v.distAlong = 0.5;
          }
        }

        const curChain = driveChains[v.chainIdx];
        sampleChainPoint(curChain, v.distAlong, dummyPos);
        const groundY = Math.max(0, sampler.sampleSceneY(dummyPos.x, dummyPos.z));

        euler.set(0, dummyPos.yaw, 0);
        quat.setFromEuler(euler);

        if (v.kind === 'car') {
          posVec.set(dummyPos.x, groundY + 0.44, dummyPos.z);
          mat4.compose(posVec, quat, scaleOne);
          carBodyInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x - dummyPos.dirX * 0.15, groundY + 0.96, dummyPos.z - dummyPos.dirZ * 0.15);
          mat4.compose(posVec, quat, scaleOne);
          carCabinInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x + dummyPos.dirX * 2.08, groundY + 0.46, dummyPos.z + dummyPos.dirZ * 2.08);
          mat4.compose(posVec, quat, scaleOne);
          carHeadInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x - dummyPos.dirX * 2.08, groundY + 0.48, dummyPos.z - dummyPos.dirZ * 2.08);
          mat4.compose(posVec, quat, scaleOne);
          carTailInst.setMatrixAt(v.poolIdx, mat4);

          brakeColor.setRGB(v.braking ? 2.4 : polesOn ? 1.1 : 0.45, v.braking ? 0.12 : 0.05, 0.05);
          carTailInst.setColorAt(v.poolIdx, brakeColor);
          tailColorDirty = true;
        } else if (v.kind === 'bus') {
          posVec.set(dummyPos.x, groundY + busHeight * 0.5 + 0.22, dummyPos.z);
          mat4.compose(posVec, quat, scaleOne);
          busBodyInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x, groundY + busHeight * 0.56 + 0.22, dummyPos.z);
          mat4.compose(posVec, quat, scaleOne);
          busWinInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x + dummyPos.dirX * 4.61, groundY + 0.68, dummyPos.z + dummyPos.dirZ * 4.61);
          mat4.compose(posVec, quat, scaleOne);
          busHeadInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x - dummyPos.dirX * 4.61, groundY + 0.72, dummyPos.z - dummyPos.dirZ * 4.61);
          mat4.compose(posVec, quat, scaleOne);
          busTailInst.setMatrixAt(v.poolIdx, mat4);

          brakeColor.setRGB(v.braking ? 2.4 : polesOn ? 1.1 : 0.45, v.braking ? 0.12 : 0.05, 0.05);
          busTailInst.setColorAt(v.poolIdx, brakeColor);
          tailColorDirty = true;
        } else {
          posVec.set(dummyPos.x + dummyPos.dirX * 3.1, groundY + 1.38, dummyPos.z + dummyPos.dirZ * 3.1);
          mat4.compose(posVec, quat, scaleOne);
          truckCabInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x - dummyPos.dirX * 1.25, groundY + 1.56, dummyPos.z - dummyPos.dirZ * 1.25);
          mat4.compose(posVec, quat, scaleOne);
          truckCargoInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x + dummyPos.dirX * 4.24, groundY + 0.64, dummyPos.z + dummyPos.dirZ * 4.24);
          mat4.compose(posVec, quat, scaleOne);
          truckHeadInst.setMatrixAt(v.poolIdx, mat4);

          posVec.set(dummyPos.x - dummyPos.dirX * 4.36, groundY + 0.68, dummyPos.z - dummyPos.dirZ * 4.36);
          mat4.compose(posVec, quat, scaleOne);
          truckTailInst.setMatrixAt(v.poolIdx, mat4);

          brakeColor.setRGB(v.braking ? 2.4 : polesOn ? 1.1 : 0.45, v.braking ? 0.12 : 0.05, 0.05);
          truckTailInst.setColorAt(v.poolIdx, brakeColor);
          tailColorDirty = true;
        }
      }

      if (totalActiveVehicles > 0) {
        if (activeCars > 0) {
          carBodyInst.instanceMatrix.needsUpdate = true;
          carCabinInst.instanceMatrix.needsUpdate = true;
          carHeadInst.instanceMatrix.needsUpdate = true;
          carTailInst.instanceMatrix.needsUpdate = true;
          if (tailColorDirty && carTailInst.instanceColor) carTailInst.instanceColor.needsUpdate = true;
        }
        if (activeBuses > 0) {
          busBodyInst.instanceMatrix.needsUpdate = true;
          busWinInst.instanceMatrix.needsUpdate = true;
          busHeadInst.instanceMatrix.needsUpdate = true;
          busTailInst.instanceMatrix.needsUpdate = true;
          if (tailColorDirty && busTailInst.instanceColor) busTailInst.instanceColor.needsUpdate = true;
        }
        if (activeTrucks > 0) {
          truckCabInst.instanceMatrix.needsUpdate = true;
          truckCargoInst.instanceMatrix.needsUpdate = true;
          truckHeadInst.instanceMatrix.needsUpdate = true;
          truckTailInst.instanceMatrix.needsUpdate = true;
          if (tailColorDirty && truckTailInst.instanceColor) truckTailInst.instanceColor.needsUpdate = true;
        }
      }

      for (let i = 0; i < activeBikes; i++) {
        const b = bikeAgents[i];
        const chain = bikeChains[b.chainIdx];
        b.distAlong += b.speed * (0.72 + 0.28 * speedMult) * dt;
        if (b.distAlong >= chain.totalLen) {
          if (chain.nextIndices.length > 0) {
            const pick = Math.floor(seededRand(b.poolIdx * 2.3 + elapsedSec * 0.4) * chain.nextIndices.length);
            b.chainIdx = chain.nextIndices[pick % chain.nextIndices.length];
            b.distAlong = 0.4;
          } else {
            b.chainIdx = (b.chainIdx + 1) % bikeChains.length;
            b.distAlong = 0.4;
          }
        }
        const curChain = bikeChains[b.chainIdx];
        sampleChainPoint(curChain, b.distAlong, dummyPos);
        const groundY = Math.max(0, sampler.sampleSceneY(dummyPos.x, dummyPos.z));
        const sway = Math.sin(elapsedSec * 4.5 + b.phase) * 0.04;

        euler.set(0, dummyPos.yaw, sway);
        quat.setFromEuler(euler);
        posVec.set(dummyPos.x, groundY + 0.36, dummyPos.z);
        mat4.compose(posVec, quat, scaleOne);
        bikeFrameInst.setMatrixAt(i, mat4);

        euler.set(0.18, dummyPos.yaw, sway);
        quat.setFromEuler(euler);
        posVec.set(dummyPos.x, groundY + 1.06, dummyPos.z);
        mat4.compose(posVec, quat, scaleOne);
        bikeRiderInst.setMatrixAt(i, mat4);
      }
      if (activeBikes > 0) {
        bikeFrameInst.instanceMatrix.needsUpdate = true;
        bikeRiderInst.instanceMatrix.needsUpdate = true;
      }

      // Update Articulated Pedestrians (Ages 0-120, Carried 0-Yr Babies, Pregnant Bellies 0-9m Normal & Multi, Seasonal Wardrobe)
      for (let i = 0; i < activePeds; i++) {
        const p = pedAgents[i];
        const pr = p.profile;
        const out = p.outfit;
        const chain = pedChains[p.chainIdx];
        p.distAlong += p.direction * p.speed * dt;
        if (p.distAlong >= chain.totalLen) {
          p.distAlong = chain.totalLen;
          p.direction = -1;
        } else if (p.distAlong <= 0) {
          p.distAlong = 0;
          p.direction = 1;
        }
        p.walkPhase += p.speed * dt * 3.85;

        sampleChainPoint(chain, p.distAlong, dummyPos);
        const walkYaw = p.direction === 1 ? dummyPos.yaw : dummyPos.yaw + Math.PI;
        const fwdX = Math.sin(walkYaw);
        const fwdZ = Math.cos(walkYaw);
        const rightX = Math.cos(walkYaw);
        const rightZ = -Math.sin(walkYaw);
        const groundY = Math.max(0, sampler.sampleSceneY(dummyPos.x, dummyPos.z));

        const h = pr.heightScale;
        const w = pr.widthScale;
        const bob = Math.abs(Math.sin(p.walkPhase)) * 0.04 * h;
        const puffX = w * (1 + out.coatPuffiness * 0.28);
        const puffZ = w * (1 + out.coatPuffiness * 0.42);
        const stoop = pr.stoopRad;

        // 1. Torso
        euler.set(stoop, walkYaw, 0);
        quat.setFromEuler(euler);
        posVec.set(dummyPos.x + fwdX * stoop * 0.14, groundY + 1.0 * h + bob, dummyPos.z + fwdZ * stoop * 0.14);
        scaleVec.set(puffX, h, puffZ);
        mat4.compose(posVec, quat, scaleVec);
        pedTorsoInst.setMatrixAt(i, mat4);

        // 2. Head & Hair / Winter Cap
        euler.set(stoop * 0.55, walkYaw, 0);
        quat.setFromEuler(euler);
        posVec.set(dummyPos.x + fwdX * stoop * 0.25, groundY + 1.44 * h + bob, dummyPos.z + fwdZ * stoop * 0.25);
        scaleVec.set(h, h, h);
        mat4.compose(posVec, quat, scaleVec);
        pedHeadInst.setMatrixAt(i, mat4);

        if (out.wearsWinterCap) {
          posVec.set(dummyPos.x + fwdX * stoop * 0.25, groundY + 1.52 * h + bob, dummyPos.z + fwdZ * stoop * 0.25);
          scaleVec.set(h * 1.06, h * 0.58, h * 1.06);
        } else if (pr.hairStyle === 'long') {
          posVec.set(dummyPos.x - fwdX * 0.03 * h + fwdX * stoop * 0.25, groundY + 1.38 * h + bob, dummyPos.z - fwdZ * 0.03 * h + fwdZ * stoop * 0.25);
          scaleVec.set(h * 1.04, h * 1.38, h * 0.96);
        } else {
          posVec.set(dummyPos.x + fwdX * stoop * 0.25, groundY + 1.51 * h + bob, dummyPos.z + fwdZ * stoop * 0.25);
          scaleVec.set(h * 0.98, h * 0.42, h * 0.98);
        }
        mat4.compose(posVec, quat, scaleVec);
        pedHairInst.setMatrixAt(i, mat4);

        // 3. Pregnant Belly (0..9 months, Normal 1 fetus OR Unlimited Multi-Fetus!)
        if (pr.isPregnant && pr.gestationMonths >= 0.5) {
          const mRatio = Math.min(1, pr.gestationMonths / 9);
          const multiScale = 1 + 0.34 * Math.log2(Math.max(1, pr.fetusCount));
          const bellyR = (0.36 + 0.84 * mRatio) * multiScale * h;
          const bellyFwd = (0.11 + 0.14 * mRatio * multiScale) * h;
          posVec.set(dummyPos.x + fwdX * bellyFwd, groundY + 0.86 * h + bob, dummyPos.z + fwdZ * bellyFwd);
          euler.set(stoop * 0.5, walkYaw, 0);
          quat.setFromEuler(euler);
          scaleVec.set(bellyR * 0.96, bellyR * 0.95, bellyR * 1.12);
          mat4.compose(posVec, quat, scaleVec);
          pedBellyInst.setMatrixAt(i, mat4);
        } else {
          mat4.compose(posVec, quat, zeroScale);
          pedBellyInst.setMatrixAt(i, mat4);
        }

        // 4. Carried 0-Year-Old Infant ("0 anos no colo")
        if (pr.carriesInfant) {
          const babyFwd = 0.24 * h;
          const babyY = groundY + 1.03 * h + bob;
          euler.set(0.32, walkYaw + 0.45, 0.95);
          quat.setFromEuler(euler);
          posVec.set(dummyPos.x + fwdX * babyFwd, babyY, dummyPos.z + fwdZ * babyFwd);
          scaleVec.set(1, 1, 1);
          mat4.compose(posVec, quat, scaleVec);
          pedBabyTorsoInst.setMatrixAt(i, mat4);

          posVec.set(
            dummyPos.x + fwdX * (babyFwd + 0.04) - rightX * 0.17,
            babyY + 0.11,
            dummyPos.z + fwdZ * (babyFwd + 0.04) - rightZ * 0.17
          );
          mat4.compose(posVec, quat, scaleOne);
          pedBabyHeadInst.setMatrixAt(i, mat4);
        } else {
          mat4.compose(posVec, quat, zeroScale);
          pedBabyTorsoInst.setMatrixAt(i, mat4);
          pedBabyHeadInst.setMatrixAt(i, mat4);
        }

        // 5. Legs (Upper thigh + Lower shin for shorts/skirts/swimwear visibility) & Footwear
        const strideAmp = pr.ageStage === 'centenarian' ? 0.28 : pr.ageStage === 'senior' ? 0.38 : 0.52;
        const stride = Math.sin(p.walkPhase) * strideAmp;
        const hipOff = 0.105 * h * w;
        const hipY = groundY + 0.71 * h + bob;
        const isBoot = out.footwearLabel === 'Coturno' || out.footwearLabel === 'Bota';
        const isFlat = out.footwearLabel === 'Chinelo' || out.footwearLabel === 'Rasteirinha';
        const shoeScaleY = isBoot ? h * 1.55 : isFlat ? h * 0.55 : h;

        euler.set(stride, walkYaw, 0);
        quat.setFromEuler(euler);
        posVec.set(dummyPos.x - rightX * hipOff, hipY, dummyPos.z - rightZ * hipOff);
        scaleVec.set(w, h, w);
        mat4.compose(posVec, quat, scaleVec);
        pedUpperLegLInst.setMatrixAt(i, mat4);
        pedLowerLegLInst.setMatrixAt(i, mat4);
        scaleVec.set(w, shoeScaleY, h);
        mat4.compose(posVec, quat, scaleVec);
        pedShoeLInst.setMatrixAt(i, mat4);

        euler.set(-stride, walkYaw, 0);
        quat.setFromEuler(euler);
        posVec.set(dummyPos.x + rightX * hipOff, hipY, dummyPos.z + rightZ * hipOff);
        scaleVec.set(w, h, w);
        mat4.compose(posVec, quat, scaleVec);
        pedUpperLegRInst.setMatrixAt(i, mat4);
        pedLowerLegRInst.setMatrixAt(i, mat4);
        scaleVec.set(w, shoeScaleY, h);
        mat4.compose(posVec, quat, scaleVec);
        pedShoeRInst.setMatrixAt(i, mat4);

        // 6. Skirt / Dress / Trench Coat / Parka Hem
        if (out.skirtKind !== 'none') {
          const skYScale =
            out.skirtKind === 'short' ? 0.42 * h : out.skirtKind === 'midi' ? 0.72 * h : 1.02 * h;
          euler.set(stoop * 0.35, walkYaw, 0);
          quat.setFromEuler(euler);
          posVec.set(dummyPos.x, groundY + 0.78 * h + bob, dummyPos.z);
          scaleVec.set(puffX, skYScale, puffZ);
          mat4.compose(posVec, quat, scaleVec);
          pedSkirtInst.setMatrixAt(i, mat4);
        } else {
          mat4.compose(posVec, quat, zeroScale);
          pedSkirtInst.setMatrixAt(i, mat4);
        }

        // 7. Arms (cradle baby, hold umbrella, hold walking cane, or natural swing)
        const shOff = (0.24 + out.coatPuffiness * 0.04) * h * w;
        const shY = groundY + 1.24 * h + bob;
        const armSwingL = pr.carriesInfant ? -0.92 : -stride * 0.78;
        const armSwingR = pr.carriesInfant ? -0.92 : out.hasUmbrella ? -1.15 : pr.hasCane ? -0.32 : stride * 0.78;

        euler.set(armSwingL, walkYaw, pr.carriesInfant ? 0.28 : 0.05);
        quat.setFromEuler(euler);
        posVec.set(dummyPos.x - rightX * shOff, shY, dummyPos.z - rightZ * shOff);
        scaleVec.set(w * (1 + out.coatPuffiness * 0.2), h, w * (1 + out.coatPuffiness * 0.2));
        mat4.compose(posVec, quat, scaleVec);
        pedArmLInst.setMatrixAt(i, mat4);

        euler.set(armSwingR, walkYaw, pr.carriesInfant ? -0.28 : -0.05);
        quat.setFromEuler(euler);
        posVec.set(dummyPos.x + rightX * shOff, shY, dummyPos.z + rightZ * shOff);
        mat4.compose(posVec, quat, scaleVec);
        pedArmRInst.setMatrixAt(i, mat4);

        // 8. Rain Umbrella Canopy (when raining / drizzling / thunderstorm / hail)
        if (out.hasUmbrella) {
          euler.set(0, walkYaw, 0);
          quat.setFromEuler(euler);
          posVec.set(dummyPos.x + fwdX * 0.14 * h, groundY + 1.85 * h + bob, dummyPos.z + fwdZ * 0.14 * h);
          scaleVec.set(Math.max(0.75, h), Math.max(0.75, h), Math.max(0.75, h));
          mat4.compose(posVec, quat, scaleVec);
          pedUmbrellaInst.setMatrixAt(i, mat4);
        } else {
          mat4.compose(posVec, quat, zeroScale);
          pedUmbrellaInst.setMatrixAt(i, mat4);
        }

        // 9. Walking Cane for Seniors & Centenarians (up to 120 years)
        if (pr.hasCane) {
          euler.set(0.08, walkYaw, 0);
          quat.setFromEuler(euler);
          posVec.set(dummyPos.x + rightX * (shOff + 0.06) + fwdX * 0.18, groundY + 0.8 * h, dummyPos.z + rightZ * (shOff + 0.06) + fwdZ * 0.18);
          scaleVec.set(1, h, 1);
          mat4.compose(posVec, quat, scaleVec);
          pedCaneInst.setMatrixAt(i, mat4);
        } else {
          mat4.compose(posVec, quat, zeroScale);
          pedCaneInst.setMatrixAt(i, mat4);
        }
      }

      if (activePeds > 0) {
        [
          pedTorsoInst,
          pedHeadInst,
          pedHairInst,
          pedArmLInst,
          pedArmRInst,
          pedUpperLegLInst,
          pedUpperLegRInst,
          pedLowerLegLInst,
          pedLowerLegRInst,
          pedShoeLInst,
          pedShoeRInst,
          pedSkirtInst,
          pedBellyInst,
          pedBabyTorsoInst,
          pedBabyHeadInst,
          pedUmbrellaInst,
          pedCaneInst,
        ].forEach((inst) => {
          inst.instanceMatrix.needsUpdate = true;
        });
      }
    },
    getPopulationSnapshot: (): RealCityPopulationSnapshot => {
      const activeCount = Math.max(0, Math.min(pedAgents.length, lastActivePeds));
      let carriedBabies0Years = 0;
      let childrenYouth1To17 = 0;
      let adults18To59 = 0;
      let seniors60To120 = 0;
      let maxAgeObserved = 0;
      let pregnantCount = 0;
      let pregnantNormalCount = 0;
      let pregnantMultipleCount = 0;
      let maxFetusCountObserved = 0;

      const malePieces = new Set<string>();
      const femalePieces = new Set<string>();
      const sampleProfiles: RealCityPopulationSnapshot['sampleProfiles'] = [];

      for (let i = 0; i < activeCount; i++) {
        const { profile: pr, outfit: out } = pedAgents[i];
        if (pr.ageYears > maxAgeObserved) maxAgeObserved = pr.ageYears;
        if (pr.carriesInfant) carriedBabies0Years++;
        if (pr.ageYears <= 17) childrenYouth1To17++;
        else if (pr.ageYears <= 59) adults18To59++;
        else seniors60To120++;

        if (pr.isPregnant) {
          pregnantCount++;
          if (pr.fetusCount <= 1) pregnantNormalCount++;
          else pregnantMultipleCount++;
          if (pr.fetusCount > maxFetusCountObserved) maxFetusCountObserved = pr.fetusCount;
        }

        if (pr.gender === 'M') {
          malePieces.add(out.topLabel);
          malePieces.add(out.bottomLabel);
          if (out.outerLabel !== 'Sem casaco') malePieces.add(out.outerLabel);
          malePieces.add(out.footwearLabel);
          malePieces.add(out.intimateBeachLabel);
        } else {
          femalePieces.add(out.topLabel);
          if (out.bottomLabel !== out.topLabel) femalePieces.add(out.bottomLabel);
          if (out.outerLabel !== 'Sem casaco') femalePieces.add(out.outerLabel);
          femalePieces.add(out.footwearLabel);
          femalePieces.add(out.intimateBeachLabel);
        }
      }

      // Build curated diverse highlight samples (baby-carrier, centenarian up to 120, normal/multiple pregnant, etc.)
      const pickedIds = new Set<number>();
      const pickFirst = (pred: (a: PedestrianAgent) => boolean) => {
        for (let i = 0; i < activeCount; i++) {
          const a = pedAgents[i];
          if (!pickedIds.has(a.poolIdx) && pred(a)) {
            pickedIds.add(a.poolIdx);
            sampleProfiles.push({
              ageYears: a.profile.ageYears,
              gender: a.profile.gender,
              stageLabel: a.profile.carriesInfant
                ? `${a.profile.ageYears} anos (com bebê 0 anos no colo)`
                : a.profile.ageYears >= 90
                  ? `${a.profile.ageYears} anos (Centenário/Idoso)`
                  : `${a.profile.ageYears} anos`,
              outfitSummary: a.outfit.summaryLabel,
              pregnancyLabel: a.profile.isPregnant ? a.profile.pregnancyLabel : undefined,
              carriesBaby: a.profile.carriesInfant,
            });
            break;
          }
        }
      };

      pickFirst((a) => a.profile.carriesInfant);
      pickFirst((a) => a.profile.isPregnant && a.profile.fetusCount >= 2);
      pickFirst((a) => a.profile.isPregnant && a.profile.fetusCount === 1);
      pickFirst((a) => a.profile.ageYears >= 100);
      pickFirst((a) => a.profile.ageYears <= 12);
      pickFirst((a) => a.profile.gender === 'M' && a.profile.ageYears >= 18 && a.profile.ageYears <= 59);

      return {
        totalActive: activeCount,
        carriedBabies0Years,
        childrenYouth1To17,
        adults18To59,
        seniors60To120,
        maxAgeObserved,
        pregnantCount,
        pregnantNormalCount,
        pregnantMultipleCount,
        maxFetusCountObserved,
        thermalBandLabel: describeThermalWardrobeBand(currentClimateCtx.feelsLikeC, currentClimateCtx),
        activeMalePieces: Array.from(malePieces),
        activeFemalePieces: Array.from(femalePieces),
        sampleProfiles,
      };
    },
    dispose: () => {
      // Geometries & materials are tracked by RealCitySceneBuilder's trackGeo/trackMat arrays
    },
  };
}
