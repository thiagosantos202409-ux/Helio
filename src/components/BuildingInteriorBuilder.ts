import * as THREE from 'three';
import {
  ActiveBuildingInteriorTelemetry,
  BuildingInteriorArchetype,
  CustomTvReportData,
  EnterableBuildingTarget,
  RealCityTvContentMode,
} from '../types/solar';
import {
  animateHyperRealisticHuman,
  createHumanGeometryPool,
  createHyperRealisticHumanMesh,
  HyperRealisticHumanActor,
} from './RealisticHumanBuilder';

export interface TvStudioInteriorState {
  mode: RealCityTvContentMode;
  cityName: string;
  tempC: number;
  weatherLabel: string;
  humidityPct: number;
  windKmh: number;
  solarAltitudeDeg: number;
  moonIllumPct: number;
  activeCameraLabel: string;
  localTimeStr: string;
  customReport?: CustomTvReportData | null;
}

export interface BuildingInteriorWalkSample {
  x: number;
  floorY: number;
  z: number;
  telemetry: ActiveBuildingInteriorTelemetry;
  triggerExitOutside: boolean;
}

export interface BuildingInteriorHandle {
  group: THREE.Group;
  target: EnterableBuildingTarget;
  floorCount: number;
  floorHeight: number;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  getFloorSpawn: (floorIndex: number) => { x: number; floorY: number; z: number; yaw: number };
  getEmergencyStairSpawn: (floorIndex: number) => { x: number; floorY: number; z: number; yaw: number };
  sampleInteriorWalk: (
    curX: number,
    curFloorY: number,
    curZ: number,
    targetX: number,
    targetZ: number
  ) => BuildingInteriorWalkSample;
  update: (
    solarAltitudeDeg: number,
    elapsedSec: number,
    deltaSec: number,
    tvState?: TvStudioInteriorState
  ) => void;
  dispose: () => void;
}

interface InteriorAABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorIndex: number; // -1 applies to all interior floors
}

interface FireDoorRef {
  pivot: THREE.Group;
  openFactor: number;
  floorIndex: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createWoodPlankTexture(baseHex: string, grainHex: string, repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, 512, plankH);

    ctx.strokeStyle = grainHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    const offset = (row % 2) * 128 + 64;
    ctx.beginPath();
    ctx.moveTo(offset, y);
    ctx.lineTo(offset, y + plankH);
    ctx.moveTo((offset + 256) % 512, y);
    ctx.lineTo((offset + 256) % 512, y + plankH);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.045)';
    for (let g = 0; g < 6; g++) {
      ctx.fillRect(0, y + 8 + g * 9, 512, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTileTexture(lightHex: string, darkHex: string, repeat = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const cell = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? lightHex : darkHex;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += cell) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExitSignTexture(text: string, subText: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#052e16';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 148);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 64);
  ctx.fillStyle = '#bbf7d0';
  ctx.font = 'bold 24px ui-monospace, monospace';
  ctx.fillText(subText, 256, 120);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaqueTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 26), 256, 72);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 24px ui-monospace, monospace';
  ctx.fillText(subtitle.slice(0, 34), 256, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Reusable exterior galvanized-steel fire escape staircase & entrance door assembly
 * for outdoor buildings across all 8 3D scenarios.
 */
export function createExteriorFireEscapeGroup(params: {
  buildingHeight: number;
  floors: number;
  scale?: number;
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat?: <T extends THREE.Material>(m: T) => T;
}): THREE.Group {
  const { buildingHeight, floors, scale = 1.0, trackGeo, trackMat } = params;
  const tg = trackGeo ?? (<T extends THREE.BufferGeometry>(g: T) => g);
  const tm = trackMat ?? (<T extends THREE.Material>(m: T) => m);

  const grp = new THREE.Group();
  const steelMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.42,
      metalness: 0.78,
    })
  );
  const darkIronMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.72,
    })
  );
  const fireDoorMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.48,
      metalness: 0.25,
    })
  );
  const exitSignMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    })
  );

  const safeFloors = Math.max(2, Math.min(8, floors));
  const fH = Math.max(1.8, buildingHeight / safeFloors);
  const deckW = 1.15 * scale;
  const deckD = 2.1 * scale;

  // Vertical support columns on outer corners
  const colGeo = tg(new THREE.CylinderGeometry(0.045 * scale, 0.05 * scale, buildingHeight + 0.4, 8));
  for (const cx of [deckW * 0.92]) {
    for (const cz of [-deckD * 0.46, deckD * 0.46]) {
      const col = new THREE.Mesh(colGeo, darkIronMat);
      col.position.set(cx, buildingHeight * 0.5, cz);
      col.castShadow = true;
      grp.add(col);
    }
  }

  const deckGeo = tg(new THREE.BoxGeometry(deckW, 0.09 * scale, deckD));
  const railFrontGeo = tg(new THREE.BoxGeometry(0.05 * scale, 0.85 * scale, deckD));
  const railSideGeo = tg(new THREE.BoxGeometry(deckW, 0.85 * scale, 0.05 * scale));
  const doorGeo = tg(new THREE.BoxGeometry(0.08 * scale, Math.min(1.8 * scale, fH * 0.74), 0.78 * scale));
  const signGeo = tg(new THREE.BoxGeometry(0.08 * scale, 0.16 * scale, 0.46 * scale));

  for (let f = 0; f < safeFloors; f++) {
    const y = f === 0 ? 0.12 : f * fH;

    // Red fire door on wall face + green exit sign above door
    const door = new THREE.Mesh(doorGeo, fireDoorMat);
    door.position.set(0.02 * scale, y + Math.min(0.9 * scale, fH * 0.38), -0.35 * scale);
    grp.add(door);

    const sign = new THREE.Mesh(signGeo, exitSignMat);
    sign.position.set(0.04 * scale, y + Math.min(1.92 * scale, fH * 0.78), -0.35 * scale);
    grp.add(sign);

    if (f > 0) {
      const deck = new THREE.Mesh(deckGeo, steelMat);
      deck.position.set(deckW * 0.5, y, 0);
      deck.castShadow = true;
      deck.receiveShadow = true;
      grp.add(deck);

      const railOuter = new THREE.Mesh(railFrontGeo, darkIronMat);
      railOuter.position.set(deckW - 0.03 * scale, y + 0.44 * scale, 0);
      grp.add(railOuter);

      const railN = new THREE.Mesh(railSideGeo, darkIronMat);
      railN.position.set(deckW * 0.5, y + 0.44 * scale, -deckD * 0.48);
      grp.add(railN);

      const railS = new THREE.Mesh(railSideGeo, darkIronMat);
      railS.position.set(deckW * 0.5, y + 0.44 * scale, deckD * 0.48);
      grp.add(railS);
    }

    // Diagonal flight connecting f to f+1 (or drop-down emergency stair from f=1 to ground)
    if (f < safeFloors - 1 || safeFloors === 2) {
      const nextY = f === 0 ? fH : (f + 1) * fH;
      if (f === 0 && safeFloors >= 2) {
        const rise = nextY - y;
        const run = 1.45 * scale;
        const len = Math.hypot(rise, run);
        const angle = Math.atan2(rise, run);
        const stringerGeo = tg(new THREE.BoxGeometry(0.45 * scale, 0.08 * scale, len));
        const flight = new THREE.Mesh(stringerGeo, steelMat);
        flight.position.set(deckW * 0.58, y + rise * 0.5, 0.32 * scale);
        flight.rotation.x = (f % 2 === 0 ? -1 : 1) * angle;
        flight.castShadow = true;
        grp.add(flight);
      } else if (f > 0 && f < safeFloors - 1) {
        const rise = nextY - y;
        const run = 1.45 * scale;
        const len = Math.hypot(rise, run);
        const angle = Math.atan2(rise, run);
        const stringerGeo = tg(new THREE.BoxGeometry(0.42 * scale, 0.08 * scale, len));
        const flight = new THREE.Mesh(stringerGeo, steelMat);
        flight.position.set(deckW * 0.58, y + rise * 0.5, 0.32 * scale);
        flight.rotation.x = (f % 2 === 0 ? -1 : 1) * angle;
        flight.castShadow = true;
        grp.add(flight);
      }
    }
  }

  return grp;
}

export function buildBuildingInteriorScene(
  target: EnterableBuildingTarget,
  maxAnisotropy = 4
): BuildingInteriorHandle {
  const group = new THREE.Group();
  group.name = `interior_${target.id}`;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T) => {
    t.anisotropy = maxAnisotropy;
    texs.push(t);
    return t;
  };

  const isTvStudio = target.archetype === 'tv_studio';
  const isCommercial =
    isTvStudio ||
    target.archetype === 'skyscraper_office' ||
    target.archetype === 'apartment_midrise';
  const isBarn = target.archetype === 'barn_loft';
  const isLighthouse = target.archetype === 'lighthouse';
  const isRustic =
    target.archetype === 'farmhouse' ||
    target.archetype === 'alpine_chalet' ||
    target.archetype === 'stone_observatory' ||
    target.archetype === 'troglodyte_lodge' ||
    target.archetype === 'tropical_bungalow' ||
    target.archetype === 'adobe_desert' ||
    target.archetype === 'yurt_camp';
  const isPolar =
    target.archetype === 'polar_lodge' || target.archetype === 'polar_research';

  const floorCount = isBarn
    ? 2
    : isLighthouse
      ? 4
      : Math.max(2, Math.min(5, target.floors || 2));
  const floorHeight = isCommercial ? 3.3 : 3.2;
  const halfW = isCommercial ? 7.0 : isLighthouse ? 5.2 : 6.0;
  const halfD = isCommercial ? 5.5 : isLighthouse ? 4.8 : 5.0;

  // Materials & Textures
  const woodFloorTex = trackTex(createWoodPlankTexture('#8c5a32', '#523219', 4, 4));
  const tileFloorTex = trackTex(createTileTexture('#e2e8f0', '#cbd5e1', 4));
  const lobbyFloorTex = trackTex(createTileTexture('#f1f5f9', '#94a3b8', 5));

  const floorWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.72, metalness: 0.05 })
  );
  const floorTileMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tileFloorTex, roughness: 0.45, metalness: 0.08 })
  );
  const lobbyFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ map: lobbyFloorTex, roughness: 0.3, metalness: 0.12 })
  );
  const wallOuterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: target.wallColorHex || (isRustic ? 0xded4c3 : 0xf1f5f9),
      roughness: 0.84,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const wallInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isBarn ? 0x7c4a26 : isPolar ? 0xe0f2fe : 0xe8e4dc,
      roughness: 0.82,
      metalness: 0.03,
      side: THREE.DoubleSide,
    })
  );
  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, side: THREE.DoubleSide })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x452815, roughness: 0.75, metalness: 0.06 })
  );
  const mediumWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.78, metalness: 0.05 })
  );
  const stainlessMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.76 })
  );
  const steelGrateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.44, metalness: 0.75 })
  );
  const sofaFabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isCommercial ? 0x334155 : isRustic ? 0x7c2d12 : 0x1e40af,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isRustic ? 0x991b1b : 0x475569,
      roughness: 0.96,
      metalness: 0.01,
    })
  );
  const linenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 })
  );
  const blanketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isRustic ? 0xb45309 : 0x0284c7,
      roughness: 0.9,
    })
  );
  const glassWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const glassRailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  const fireDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.35 })
  );
  const hayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a83e, roughness: 0.95 })
  );
  const plantLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 })
  );
  const ceramicMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05 })
  );
  const screenGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    })
  );
  const exitSignTex = trackTex(createExitSignTexture('SAÍDA / EXIT', 'ESCADA DE EMERGÊNCIA →'));
  const exitSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: exitSignTex,
      emissive: 0x22c55e,
      emissiveMap: exitSignTex,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    })
  );
  const ceilingBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xffd599,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  const emergencyLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xecfdf5,
      emissive: 0x34d399,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );

  // Interior Ceiling & Emergency PointLights (kept small & efficient: 2 interior + 1 roof/fire light)
  const mainRoomLight = new THREE.PointLight(0xffe4be, 26, 26, 1.35);
  mainRoomLight.position.set(1.2, 2.75, 0.5);
  group.add(mainRoomLight);

  const upperRoomLight = new THREE.PointLight(0xffedd5, 22, 24, 1.4);
  upperRoomLight.position.set(1.2, floorHeight + 2.75, 0.2);
  group.add(upperRoomLight);

  const fireEscapeLight = new THREE.PointLight(0xa7f3d0, 12, 18, 1.5);
  fireEscapeLight.position.set(halfW + 1.4, floorHeight * 0.7, 0.0);
  group.add(fireEscapeLight);

  // Helper to place solid box & optional collider
  const colliders: InteriorAABB[] = [];
  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    colliderFloor: number | null = null,
    cast = false
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = cast;
    group.add(mesh);
    if (colliderFloor !== null) {
      colliders.push({
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
        floorIndex: colliderFloor,
      });
    }
    return mesh;
  };

  // Core coordinate zones:
  // Interior stairwell bay on West-Rear: X in [-halfW, -2.25], Z in [-halfD, +0.2]
  const stairSepX = -2.25;
  const stairFrontZ = 0.2;
  const wallThick = 0.22;
  const fireDoors: FireDoorRef[] = [];

  // Build Interior Floors + Furniture + Interior Stairs + Exterior Fire Escape per Floor
  for (let f = 0; f < floorCount; f++) {
    const baseY = f * floorHeight;
    const isGround = f === 0;
    const activeFloorMat = isGround && isCommercial ? lobbyFloorMat : floorWoodMat;

    // 1. Floor Slab split cleanly around interior stairwell hole (except on f = 0 ground floor where floor covers full footprint)
    if (isGround) {
      addBox(halfW * 2 + 0.4, 0.24, halfD * 2 + 0.4, 0, -0.12, 0, activeFloorMat, null);
    } else {
      // Main right zone (X in [stairSepX, halfW])
      const rightW = halfW - stairSepX;
      addBox(rightW, 0.2, halfD * 2, stairSepX + rightW * 0.5, baseY - 0.1, 0, activeFloorMat, null);
      // Front-left landing/room zone (X in [-halfW, stairSepX], Z in [stairFrontZ, halfD])
      const leftW = stairSepX - -halfW;
      const frontD = halfD - stairFrontZ;
      addBox(
        leftW,
        0.2,
        frontD,
        -halfW + leftW * 0.5,
        baseY - 0.1,
        stairFrontZ + frontD * 0.5,
        activeFloorMat,
        null
      );

      // Glass + dark iron guardrail along stairwell opening on upper floors
      // Guardrail along X = stairSepX (Z in [-halfD, stairFrontZ]) so player walks cleanly through front opening
      addBox(0.08, 1.0, halfD + stairFrontZ, stairSepX, baseY + 0.5, (-halfD + stairFrontZ) * 0.5, glassRailMat, f);
      addBox(0.12, 0.08, halfD + stairFrontZ, stairSepX, baseY + 1.02, (-halfD + stairFrontZ) * 0.5, darkWoodMat, null);

      // Small corner post on far-left wall edge; if top floor, guard Flight A so no climbing above roof
      if (f >= floorCount - 1) {
        const postW = 0.25;
        addBox(postW, 1.0, 0.08, -halfW + postW * 0.5, baseY + 0.5, stairFrontZ, glassRailMat, null);
      }
    }

    // 2. Exterior Perimeter Walls with FULL PANORAMIC GLASS CURTAIN WINDOWS on all 4 facades
    // so the real city, streets, cars, pedestrians and skyline remain visible from every room!
    const panSillH = isTvStudio || isCommercial ? (f === 1 && isTvStudio ? 0.16 : 0.28) : 0.52;
    const panHeaderH = 0.28;
    const panGlassH = Math.max(1.2, floorHeight - panSillH - panHeaderH);
    const panGlassY = baseY + panSillH + panGlassH * 0.5;
    const pillarW = 0.58;

    // Back / North Wall (Z = -halfD): Floor-to-ceiling wide panoramic glass view toward North (-Z)
    addBox(halfW * 2, panSillH, wallThick, 0, baseY + panSillH * 0.5, -halfD, wallOuterMat, null);
    addBox(halfW * 2, panHeaderH, wallThick, 0, baseY + floorHeight - panHeaderH * 0.5, -halfD, wallOuterMat, null);
    addBox(pillarW, panGlassH, wallThick, -halfW + pillarW * 0.5, panGlassY, -halfD, wallOuterMat, null);
    addBox(pillarW, panGlassH, wallThick, halfW - pillarW * 0.5, panGlassY, -halfD, wallOuterMat, null);
    addBox(halfW * 2 - pillarW * 2, panGlassH, 0.04, 0, panGlassY, -halfD, glassWindowMat, null);

    // West Wall (X = -halfW): Full panoramic glass overlooking West (-X)
    addBox(wallThick, panSillH, halfD * 2, -halfW, baseY + panSillH * 0.5, 0, wallOuterMat, null);
    addBox(wallThick, panHeaderH, halfD * 2, -halfW, baseY + floorHeight - panHeaderH * 0.5, 0, wallOuterMat, null);
    addBox(wallThick, panGlassH, pillarW, -halfW, panGlassY, -halfD + pillarW * 0.5, wallOuterMat, null);
    addBox(wallThick, panGlassH, pillarW, -halfW, panGlassY, halfD - pillarW * 0.5, wallOuterMat, null);
    addBox(0.04, panGlassH, halfD * 2 - pillarW * 2, -halfW, panGlassY, 0, glassWindowMat, null);

    // Front / South Wall (Z = +halfD): Ground floor keeps Main Double Door opening at X in [-1.05, +1.05] with glazed side wings; upper floors have full panoramic glass
    if (isGround) {
      const sideW = halfW - 1.05;
      const wingGlassW = Math.max(1.0, sideW - pillarW * 1.4);
      addBox(sideW, panSillH, wallThick, -halfW + sideW * 0.5, baseY + panSillH * 0.5, halfD, wallOuterMat, null);
      addBox(sideW, panSillH, wallThick, halfW - sideW * 0.5, baseY + panSillH * 0.5, halfD, wallOuterMat, null);
      addBox(halfW * 2, 0.68, wallThick, 0, baseY + floorHeight - 0.34, halfD, wallOuterMat, null);
      addBox(pillarW * 0.7, panGlassH, wallThick, -halfW + pillarW * 0.35, panGlassY, halfD, wallOuterMat, null);
      addBox(pillarW * 0.7, panGlassH, wallThick, -1.05 - pillarW * 0.35, panGlassY, halfD, wallOuterMat, null);
      addBox(pillarW * 0.7, panGlassH, wallThick, 1.05 + pillarW * 0.35, panGlassY, halfD, wallOuterMat, null);
      addBox(pillarW * 0.7, panGlassH, wallThick, halfW - pillarW * 0.35, panGlassY, halfD, wallOuterMat, null);
      addBox(wingGlassW, panGlassH, 0.04, -1.05 - pillarW * 0.7 - wingGlassW * 0.5, panGlassY, halfD, glassWindowMat, null);
      addBox(wingGlassW, panGlassH, 0.04, 1.05 + pillarW * 0.7 + wingGlassW * 0.5, panGlassY, halfD, glassWindowMat, null);

      // Decorative Double Door Leaves (open slightly outward for welcoming realistic entry)
      const leftLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.35, 0.08)), darkWoodMat);
      leftLeaf.position.set(-1.02, 1.18, halfD + 0.32);
      leftLeaf.rotation.y = 0.45;
      group.add(leftLeaf);
      const rightLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.35, 0.08)), darkWoodMat);
      rightLeaf.position.set(1.02, 1.18, halfD + 0.32);
      rightLeaf.rotation.y = -0.45;
      group.add(rightLeaf);

      // Welcome Doormat + Building Plaque beside Entrance
      addBox(2.0, 0.03, 0.9, 0, 0.02, halfD - 0.55, rugMat, null);
      const plaqueTex = trackTex(createPlaqueTexture(target.name, `SAÍDA PRINCIPAL · ${floorCount} PAVIMENTOS`));
      const plaqueMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.5, 0.52, 0.05)),
        trackMat(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 }))
      );
      plaqueMesh.position.set(1.95, 1.65, halfD - 0.14);
      group.add(plaqueMesh);
    } else {
      addBox(halfW * 2, panSillH, wallThick, 0, baseY + panSillH * 0.5, halfD, wallOuterMat, null);
      addBox(halfW * 2, panHeaderH, wallThick, 0, baseY + floorHeight - panHeaderH * 0.5, halfD, wallOuterMat, null);
      addBox(pillarW, panGlassH, wallThick, -halfW + pillarW * 0.5, panGlassY, halfD, wallOuterMat, null);
      addBox(pillarW, panGlassH, wallThick, halfW - pillarW * 0.5, panGlassY, halfD, wallOuterMat, null);
      addBox(halfW * 2 - pillarW * 2, panGlassH, 0.04, 0, panGlassY, halfD, glassWindowMat, null);
    }

    // East Wall (X = +halfW): Emergency Fire Exit Doorway at Z in [-0.75, +0.75] + Glazed East Panorama Wings
    const doorHalfZ = 0.75;
    const wallNorthD = halfD - doorHalfZ;
    const eastWinD = Math.max(0.8, wallNorthD - pillarW * 1.4);
    addBox(wallThick, panSillH, wallNorthD, halfW, baseY + panSillH * 0.5, -halfD + wallNorthD * 0.5, wallOuterMat, null);
    addBox(wallThick, panSillH, wallNorthD, halfW, baseY + panSillH * 0.5, halfD - wallNorthD * 0.5, wallOuterMat, null);
    addBox(wallThick, panHeaderH, wallNorthD, halfW, baseY + floorHeight - panHeaderH * 0.5, -halfD + wallNorthD * 0.5, wallOuterMat, null);
    addBox(wallThick, panHeaderH, wallNorthD, halfW, baseY + floorHeight - panHeaderH * 0.5, halfD - wallNorthD * 0.5, wallOuterMat, null);
    addBox(wallThick, panGlassH, pillarW * 0.7, halfW, panGlassY, -halfD + pillarW * 0.35, wallOuterMat, null);
    addBox(wallThick, panGlassH, pillarW * 0.7, halfW, panGlassY, -doorHalfZ - pillarW * 0.35, wallOuterMat, null);
    addBox(wallThick, panGlassH, pillarW * 0.7, halfW, panGlassY, doorHalfZ + pillarW * 0.35, wallOuterMat, null);
    addBox(wallThick, panGlassH, pillarW * 0.7, halfW, panGlassY, halfD - pillarW * 0.35, wallOuterMat, null);
    addBox(0.04, panGlassH, eastWinD, halfW, panGlassY, -doorHalfZ - pillarW * 0.7 - eastWinD * 0.5, glassWindowMat, null);
    addBox(0.04, panGlassH, eastWinD, halfW, panGlassY, doorHalfZ + pillarW * 0.7 + eastWinD * 0.5, glassWindowMat, null);
    addBox(wallThick, floorHeight - 2.35, doorHalfZ * 2, halfW, baseY + 2.35 + (floorHeight - 2.35) * 0.5, 0, wallOuterMat, null);

    // Animated Swing Fire Door ("Porta Corta-Fogo") + Panic Push Bar + Green EXIT Sign + Fire Extinguisher
    const fireDoorPivot = new THREE.Group();
    fireDoorPivot.position.set(halfW, baseY, -0.72);
    const fireDoorLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.28, 1.42)), fireDoorMat);
    fireDoorLeaf.position.set(0, 1.14, 0.71);
    fireDoorPivot.add(fireDoorLeaf);
    const panicBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.08, 1.05)), stainlessMat);
    panicBar.position.set(-0.04, 1.05, 0.71);
    fireDoorPivot.add(panicBar);
    group.add(fireDoorPivot);
    fireDoors.push({ pivot: fireDoorPivot, openFactor: 0, floorIndex: f });

    // Glowing Green "SAÍDA / EXIT" sign above Fire Door inside & outside
    const signInner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.86)), exitSignMat);
    signInner.position.set(halfW - 0.14, baseY + 2.52, 0);
    group.add(signInner);

    // Wall-mounted Red Fire Extinguisher beside Fire Door
    const extBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.55, 12)), fireDoorMat);
    extBody.position.set(halfW - 0.22, baseY + 1.15, -1.05);
    group.add(extBody);
    const extNozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 8)), darkIronMat);
    extNozzle.position.set(halfW - 0.22, baseY + 1.46, -1.05);
    group.add(extNozzle);

    // Ceiling Lamp Fixtures on each floor
    for (const [lx, lz] of [
      [1.8, 2.5],
      [2.8, -2.5],
      [-3.8, 2.5],
    ]) {
      addBox(0.95, 0.06, 0.32, lx, baseY + floorHeight - 0.15, lz, ceilingBulbMat, null);
    }

    // 3. INTERIOR U-SHAPED STAIRCASE connecting floor f -> f+1 (in West-Rear shaft X in [-halfW+0.25, -2.35])
    const midY = baseY + floorHeight * 0.5;
    // Flight A: West lane (X in [-halfW + 0.3, -4.05]), climbs from Z = stairFrontZ (baseY) -> Z = -3.3 (midY)
    const flightAX = (-halfW + 0.3 + -4.05) * 0.5;
    const flightAW = Math.abs(-4.05 - (-halfW + 0.3));
    const stepCountA = 10;
    const zStart = stairFrontZ;
    const zEnd = -3.3;
    for (let s = 0; s < stepCountA; s++) {
      const t = (s + 0.5) / stepCountA;
      const sy = baseY + t * (floorHeight * 0.5);
      const sz = zStart + (zEnd - zStart) * t;
      const stepD = Math.abs(zEnd - zStart) / stepCountA + 0.04;
      addBox(flightAW, 0.14, stepD, flightAX, sy - 0.05, sz, mediumWoodMat, null, true);
    }
    // Handrail Flight A
    const railLenA = Math.hypot(zEnd - zStart, floorHeight * 0.5);
    const railAngA = Math.atan2(floorHeight * 0.5, Math.abs(zEnd - zStart));
    const railA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, railLenA)), darkIronMat);
    railA.position.set(-4.02, baseY + floorHeight * 0.25 + 0.92, (zStart + zEnd) * 0.5);
    railA.rotation.x = railAngA;
    group.add(railA);

    // Mid Landing (X in [-halfW + 0.2, stairSepX - 0.05], Z in [-halfD + 0.2, -3.3])
    const landW = stairSepX - 0.05 - (-halfW + 0.2);
    const landD = -3.3 - (-halfD + 0.2);
    addBox(landW, 0.16, landD, -halfW + 0.2 + landW * 0.5, midY - 0.08, -halfD + 0.2 + landD * 0.5, floorWoodMat, null, true);

    // Flight B: East lane (X in [-3.85, stairSepX - 0.12]), climbs from Z = -3.3 (midY) -> Z = stairFrontZ (baseY + floorHeight)
    const flightBX = (-3.85 + (stairSepX - 0.12)) * 0.5;
    const flightBW = Math.abs(stairSepX - 0.12 - -3.85);
    for (let s = 0; s < stepCountA; s++) {
      const t = (s + 0.5) / stepCountA;
      const sy = midY + t * (floorHeight * 0.5);
      const sz = zEnd + (zStart - zEnd) * t;
      const stepD = Math.abs(zEnd - zStart) / stepCountA + 0.04;
      addBox(flightBW, 0.14, stepD, flightBX, sy - 0.05, sz, mediumWoodMat, null, true);
    }
    const railB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, railLenA)), darkIronMat);
    railB.position.set(-3.88, midY + floorHeight * 0.25 + 0.92, (zStart + zEnd) * 0.5);
    railB.rotation.x = -railAngA;
    group.add(railB);

    // 4. INTERIOR PARTITIONS & REALISTIC ROOM FURNITURE ("CÔMODOS REALISTAS")
    if (isBarn && isGround) {
      // Rustic Timber Livestock Stalls + Hay Bales + Workbench
      for (const sz of [-2.4, 0.4]) {
        addBox(3.4, 1.35, 0.16, halfW - 1.8, 0.68, sz, mediumWoodMat, 0, true);
      }
      addBox(0.16, 1.35, 2.2, halfW - 3.4, 0.68, -3.5, mediumWoodMat, 0, true);
      for (const [hx, hy, hz] of [
        [halfW - 1.2, 0.42, -3.7],
        [halfW - 2.3, 0.42, -3.7],
        [halfW - 1.6, 1.24, -3.7],
        [1.2, 0.42, -3.6],
      ]) {
        addBox(0.95, 0.8, 0.85, hx, hy, hz, hayMat, 0, true);
      }
      // Ranch workbench
      addBox(2.2, 0.92, 0.85, -3.8, 0.46, 3.8, darkWoodMat, 0, true);
    } else if (isBarn && !isGround) {
      // Loft floor stacked hay bales & country lounge table
      for (const [hx, hy, hz] of [
        [halfW - 1.4, baseY + 0.42, -3.4],
        [halfW - 2.5, baseY + 0.42, -3.4],
        [halfW - 1.9, baseY + 1.24, -3.4],
        [0.8, baseY + 0.42, 3.6],
      ]) {
        addBox(1.0, 0.8, 0.85, hx, hy, hz, hayMat, f, true);
      }
    } else if (isTvStudio && f === 1) {
      // TV STUDIO LIVE SET ON FLOOR 1 FACING NORTH (-Z) WITH CITY SKYLINE BEHIND THE GLASS!
      // Studio Raised Platform & Anchor Desk (Bancada TV Cidade Real)
      addBox(4.8, 0.14, 2.3, 1.5, baseY + 0.07, -2.0, lobbyFloorMat, null, true);
      addBox(3.4, 0.92, 0.95, 1.5, baseY + 0.54, -1.6, darkWoodMat, 1, true);
      addBox(3.5, 0.08, 1.02, 1.5, baseY + 1.02, -1.6, glassWindowMat, null);
      addBox(0.75, 0.45, 0.05, 1.5, baseY + 1.24, -1.45, screenGlowMat, null); // Desk Teleprompter Monitor

      // Studio 3D Broadcast Camera on Tripod + Rail facing North (-Z)
      addBox(0.55, 1.15, 0.65, 0.45, baseY + 0.58, 1.35, darkIronMat, 1, true);
      addBox(0.32, 0.28, 0.78, 0.45, baseY + 1.32, 1.25, darkIronMat, null);
      addBox(0.14, 0.14, 0.34, 0.45, baseY + 1.32, 0.78, stainlessMat, null);

      // Studio Overhead LED Light Panels + Red NO AR Sign above North Panorama
      addBox(2.2, 0.08, 0.55, 1.5, baseY + floorHeight - 0.2, -1.4, ceilingBulbMat, null);
      addBox(1.8, 0.34, 0.12, 1.5, baseY + floorHeight - 0.52, -halfD + 0.25, fireDoorMat, null);
    } else if (isCommercial) {
      // Ground Lobby vs Office/Apartment Upper Floors
      if (isGround) {
        // Reception Desk + Monitor (Left-Front)
        addBox(2.4, 1.05, 0.78, -3.9, 0.525, 2.7, darkWoodMat, 0, true);
        addBox(0.75, 0.48, 0.06, -3.9, 1.32, 2.6, screenGlowMat, null);
        // Lobby Lounge Sofa & Coffee Table
        addBox(2.8, 0.78, 0.95, 2.2, 0.39, 3.3, sofaFabricMat, 0, true);
        addBox(1.5, 0.42, 0.85, 2.2, 0.21, 1.9, mediumWoodMat, 0, true);
        // Restroom Core (Center-Rear: X in [-2.0, +0.6], Z in [-halfD, -2.0])
        addBox(2.6, floorHeight, 0.18, -0.7, floorHeight * 0.5, -2.0, wallInnerMat, 0); // Front divider with door gap handled on X=+0.6
        addBox(0.18, floorHeight, halfD - 2.6, 0.6, floorHeight * 0.5, -halfD + (halfD - 2.6) * 0.5, wallInnerMat, 0);
        // Tiled bathroom floor patch + Toilet + Vanity
        addBox(2.5, 0.03, halfD - 2.1, -0.75, 0.02, -halfD + (halfD - 2.1) * 0.5, floorTileMat, null);
        addBox(0.5, 0.46, 0.62, -1.4, 0.23, -halfD + 0.5, ceramicMat, 0);
        addBox(0.95, 0.86, 0.55, 0.0, 0.43, -halfD + 0.45, ceramicMat, 0);
        // Potted Lobby Plants
        for (const [px, pz] of [
          [-1.55, halfD - 0.55],
          [1.55, halfD - 0.55],
          [halfW - 0.65, 2.8],
        ]) {
          addBox(0.45, 0.5, 0.45, px, 0.25, pz, ceramicMat, 0);
          addBox(0.65, 0.9, 0.65, px, 0.95, pz, plantLeafMat, null);
        }
        // Decorative Elevator Doors Wall (Z = -2.2, X in [+2.4, +4.8])
        addBox(2.4, floorHeight, 0.35, 3.6, floorHeight * 0.5, -halfD + 0.25, stainlessMat, 0);
        addBox(1.1, 2.3, 0.4, 3.6, 1.15, -halfD + 0.26, darkIronMat, null);
      } else {
        // Upper Corporate / Residential Apartment Floor: Workstations, Conference Table & Kitchenette
        // Open-plan desks (Front-Right)
        for (const dz of [1.8, 3.6]) {
          addBox(2.0, 0.76, 0.85, 2.6, baseY + 0.38, dz, mediumWoodMat, f, true);
          addBox(0.68, 0.42, 0.05, 2.6, baseY + 0.99, dz, screenGlowMat, null);
          addBox(0.55, 0.95, 0.55, 2.6, baseY + 0.48, dz + 0.72, darkIronMat, null);
        }
        // Glass Meeting Room / Living Lounge (Back-Right)
        addBox(2.6, 0.76, 1.35, 3.8, baseY + 0.38, -2.6, darkWoodMat, f, true);
        addBox(1.4, 0.04, 0.8, 3.8, baseY + 0.79, -2.6, rugMat, null);
        // Restroom Core
        addBox(2.4, 0.03, halfD - 2.2, -0.75, baseY + 0.02, -halfD + (halfD - 2.2) * 0.5, floorTileMat, null);
        addBox(0.48, 0.46, 0.6, -1.3, baseY + 0.23, -halfD + 0.5, ceramicMat, f);
        addBox(0.95, 0.86, 0.55, 0.0, baseY + 0.43, -halfD + 0.45, ceramicMat, f);
        // Lounge / Break Kitchenette Counter (Left-Front)
        addBox(2.6, 0.92, 0.75, -4.1, baseY + 0.46, halfD - 0.55, ceramicMat, f, true);
        addBox(0.85, 1.85, 0.78, -5.85, baseY + 0.925, halfD - 0.55, stainlessMat, f, true);
      }
    } else if (isGround) {
      // RESIDENTIAL GROUND FLOOR: Sala de Estar (Living Room) + Cozinha + Sala de Jantar + Banheiro Social
      // 1. Living Room (Sala de Estar) on Right-Front (X in [+1.2, +halfW], Z in [+0.6, +halfD])
      addBox(2.7, 0.02, 2.0, 3.3, 0.015, 2.5, rugMat, null);
      addBox(2.5, 0.78, 0.92, 3.3, 0.39, 1.45, sofaFabricMat, 0, true); // Sofa
      addBox(1.25, 0.42, 0.72, 3.3, 0.21, 2.75, mediumWoodMat, 0, true); // Coffee Table
      addBox(0.95, 0.72, 0.92, 1.45, 0.36, 2.4, sofaFabricMat, 0, true); // Armchair
      // TV & Console against front/side
      addBox(1.9, 0.55, 0.48, halfW - 0.45, 0.28, 2.8, darkWoodMat, 0, true);
      addBox(0.08, 0.95, 1.65, halfW - 0.28, 1.48, 2.8, screenGlowMat, null);
      // Potted plant near Front Window
      addBox(0.42, 0.48, 0.42, -3.5, 0.24, halfD - 0.55, ceramicMat, 0);
      addBox(0.65, 0.95, 0.65, -3.5, 0.95, halfD - 0.55, plantLeafMat, null);

      // 2. Kitchen & Dining Room (Cozinha & Jantar) on Right-Rear (X in [+1.4, +halfW], Z in [-halfD, -1.2])
      addBox(3.4, 0.92, 0.72, 3.1, 0.46, -halfD + 0.55, ceramicMat, 0, true); // Kitchen Counter
      addBox(0.75, 0.05, 0.55, 2.3, 0.94, -halfD + 0.55, stainlessMat, null); // Sink
      addBox(0.78, 0.06, 0.58, 3.7, 0.94, -halfD + 0.55, darkIronMat, null); // 4-Burner Stove
      addBox(0.82, 0.45, 0.62, 3.7, 2.15, -halfD + 0.55, stainlessMat, null); // Range Hood
      addBox(0.88, 1.92, 0.82, halfW - 0.65, 0.96, -halfD + 0.58, stainlessMat, 0, true); // Refrigerator
      // Dining Table & Chairs
      addBox(1.8, 0.76, 1.05, 2.8, 0.38, -2.55, mediumWoodMat, 0, true);
      for (const [cx, cz] of [
        [2.3, -1.85],
        [3.3, -1.85],
        [2.3, -3.25],
        [3.3, -3.25],
      ]) {
        addBox(0.46, 0.45, 0.46, cx, 0.23, cz, darkWoodMat, null);
      }

      // 3. Social Bathroom (Banheiro) on Center-Rear (X in [-2.1, +0.6], Z in [-halfD, -2.1])
      addBox(2.6, 0.03, halfD - 2.1, -0.75, 0.02, -halfD + (halfD - 2.1) * 0.5, floorTileMat, null);
      addBox(1.5, floorHeight, 0.16, -1.35, floorHeight * 0.5, -2.1, wallInnerMat, 0); // Bathroom partition wall leaving open doorway X in [-0.6, +0.55]
      addBox(0.16, floorHeight, halfD - 2.1, 0.62, floorHeight * 0.5, -halfD + (halfD - 2.1) * 0.5, wallInnerMat, 0);
      addBox(0.46, 0.44, 0.58, -1.5, 0.22, -halfD + 0.48, ceramicMat, 0); // Toilet
      addBox(0.9, 0.85, 0.52, -0.25, 0.425, -halfD + 0.44, ceramicMat, 0); // Vanity Sink
      addBox(0.95, 2.1, 0.06, -0.25, 1.25, -halfD + 0.16, glassWindowMat, null); // Mirror
      addBox(0.06, 2.05, 1.05, -1.0, 1.05, -halfD + 1.65, glassRailMat, null); // Glass Shower Screen
    } else {
      // RESIDENTIAL UPPER FLOOR: Suíte / Quartos + Escritório + Banheiro Completo
      // Bedroom (Quarto Principal) on Right-Front (X in [+1.2, +halfW], Z in [+0.8, +halfD])
      addBox(1.75, 0.48, 2.15, 3.6, baseY + 0.24, 3.25, linenMat, f, true); // Mattress & Bed
      addBox(1.85, 0.65, 1.45, 3.6, baseY + 0.34, 3.55, blanketMat, null); // Duvet Blanket
      addBox(1.85, 1.05, 0.14, 3.6, baseY + 0.525, halfD - 0.24, darkWoodMat, f, true); // Headboard
      // Nightstands + Warm Lamps
      for (const nx of [2.4, 4.8]) {
        addBox(0.48, 0.55, 0.44, nx, baseY + 0.275, halfD - 0.4, mediumWoodMat, f);
        addBox(0.22, 0.28, 0.22, nx, baseY + 0.7, halfD - 0.4, ceilingBulbMat, null);
      }
      // Wardrobe / Closet (Armário)
      addBox(0.7, 2.25, 2.1, halfW - 0.48, baseY + 1.125, 2.4, darkWoodMat, f, true);

      // Study / Secondary Bedroom (Escritório) on Right-Rear (X in [+1.2, +halfW], Z in [-halfD, -1.4])
      addBox(1.85, 0.76, 0.85, 3.3, baseY + 0.38, -halfD + 0.65, mediumWoodMat, f, true); // Study Desk
      addBox(0.62, 0.42, 0.05, 3.3, baseY + 0.98, -halfD + 0.55, screenGlowMat, null); // Laptop/Monitor
      addBox(0.55, 0.92, 0.55, 3.3, baseY + 0.46, -halfD + 1.4, darkIronMat, null); // Chair
      addBox(0.55, 2.2, 1.85, halfW - 0.42, baseY + 1.1, -2.9, darkWoodMat, f, true); // Bookshelf

      // Upper Full Bathroom (Center-Rear)
      addBox(2.6, 0.03, halfD - 2.1, -0.75, baseY + 0.02, -halfD + (halfD - 2.1) * 0.5, floorTileMat, null);
      addBox(1.5, floorHeight, 0.16, -1.35, baseY + floorHeight * 0.5, -2.1, wallInnerMat, f);
      addBox(0.16, floorHeight, halfD - 2.1, 0.62, baseY + floorHeight * 0.5, -halfD + (halfD - 2.1) * 0.5, wallInnerMat, f);
      addBox(0.46, 0.44, 0.58, -1.5, baseY + 0.22, -halfD + 0.48, ceramicMat, f);
      addBox(0.9, 0.85, 0.52, -0.25, baseY + 0.425, -halfD + 0.44, ceramicMat, f);
      addBox(0.06, 2.05, 1.05, -1.0, baseY + 1.05, -halfD + 1.65, glassRailMat, null);

      // Cozy Front-Left Reading Nook (X in [-halfW + 0.6, -2.8], Z in [+1.2, +halfD - 0.6])
      addBox(1.3, 0.72, 0.95, -4.3, baseY + 0.36, 3.2, sofaFabricMat, f, true);
      addBox(0.85, 0.45, 0.85, -4.3, baseY + 0.225, 1.9, mediumWoodMat, f);
    }

    // 5. EXTERIOR EMERGENCY FIRE ESCAPE BALCONY & ZIG-ZAG STAIRS (East Wall: X in [halfW, halfW + 2.65])
    const feY = baseY;
    const feInnerX = halfW + 0.68;
    const feOuterX = halfW + 1.98;
    // Main Fire Balcony outside the Fire Door at Z in [-1.3, +1.3]
    addBox(2.65, 0.12, 2.65, halfW + 1.325, feY - 0.06, 0, steelGrateMat, null, true);
    // Steel guardrails around Fire Balcony (East edge always; North edge open ONLY on Ground Floor f=0 to exit outside)
    addBox(0.08, 1.05, 2.65, halfW + 2.62, feY + 0.52, 0, darkIronMat, null);
    if (!isGround) {
      addBox(2.65, 1.05, 0.08, halfW + 1.325, feY + 0.52, -1.3, darkIronMat, null);
    } else {
      // Glowing green street exit frame at North end of Ground Fire Balcony
      const groundExitSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.28, 0.08)), exitSignMat);
      groundExitSign.position.set(halfW + 1.32, 2.35, -1.28);
      group.add(groundExitSign);
    }

    // Exterior Steel Columns supporting Fire Escape
    if (isGround) {
      for (const cz of [-1.25, 1.25, 5.25]) {
        const col = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.07, 0.08, floorCount * floorHeight + 1.3, 8)),
          darkIronMat
        );
        col.position.set(halfW + 2.58, (floorCount * floorHeight + 1.1) * 0.5, cz);
        group.add(col);
      }
    }

    // Emergency Zig-Zag Staircase connecting Floor f <-> Floor f+1 (including up to Roof Deck!)
    const feMidY = baseY + floorHeight * 0.5;
    const feZStart = 1.32;
    const feZEnd = 4.15;
    const feSteps = 10;
    // Outer Lane (Ascend f -> f+0.5)
    for (let s = 0; s < feSteps; s++) {
      const t = (s + 0.5) / feSteps;
      const sy = baseY + t * (floorHeight * 0.5);
      const sz = feZStart + (feZEnd - feZStart) * t;
      addBox(1.18, 0.1, 0.34, feOuterX, sy - 0.04, sz, steelGrateMat, null, true);
    }
    // Mid-Floor Fire Escape Turnaround Landing (Z in [4.15, 5.35], y = feMidY)
    addBox(2.65, 0.12, 1.25, halfW + 1.325, feMidY - 0.06, 4.75, steelGrateMat, null, true);
    addBox(2.65, 1.02, 0.08, halfW + 1.325, feMidY + 0.51, 5.34, darkIronMat, null);
    addBox(0.08, 1.02, 1.25, halfW + 2.62, feMidY + 0.51, 4.75, darkIronMat, null);

    // Inner Lane (Ascend f+0.5 -> f+1)
    for (let s = 0; s < feSteps; s++) {
      const t = (s + 0.5) / feSteps;
      const sy = feMidY + t * (floorHeight * 0.5);
      const sz = feZEnd + (feZStart - feZEnd) * t;
      addBox(1.18, 0.1, 0.34, feInnerX, sy - 0.04, sz, steelGrateMat, null, true);
    }
    // Handrail between inner & outer emergency flights
    const feFlightLen = Math.hypot(feZEnd - feZStart, floorHeight * 0.5);
    const feAng = Math.atan2(floorHeight * 0.5, feZEnd - feZStart);
    const feMidRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, feFlightLen)), darkIronMat);
    feMidRail.position.set(halfW + 1.32, baseY + floorHeight * 0.25 + 0.92, (feZStart + feZEnd) * 0.5);
    feMidRail.rotation.x = -feAng;
    group.add(feMidRail);

    // Emergency green beacon lamp on Fire Escape Landing
    const emLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.12)), emergencyLightMat);
    emLamp.position.set(halfW + 0.12, baseY + 2.65, -0.95);
    group.add(emLamp);
  }

  // 6. ROOFTOP TERRACE / COBERTURA (y = floorCount * floorHeight)
  const roofY = floorCount * floorHeight;
  const roofRightW = halfW - stairSepX;
  addBox(roofRightW, 0.24, halfD * 2, stairSepX + roofRightW * 0.5, roofY - 0.12, 0, ceilingMat, null);
  const roofLeftW = stairSepX - -halfW;
  const roofFrontD = halfD - stairFrontZ;
  addBox(roofLeftW, 0.24, roofFrontD, -halfW + roofLeftW * 0.5, roofY - 0.12, stairFrontZ + roofFrontD * 0.5, ceilingMat, null);

  // Rooftop Guardrail Parapets + Open Gate on East Wall connecting to Fire Escape Roof Landing!
  addBox(halfW * 2, 1.05, 0.2, 0, roofY + 0.52, -halfD, wallOuterMat, null);
  addBox(halfW * 2, 1.05, 0.2, 0, roofY + 0.52, halfD, wallOuterMat, null);
  addBox(0.2, 1.05, halfD * 2, -halfW, roofY + 0.52, 0, wallOuterMat, null);
  addBox(0.2, 1.05, halfD - 0.85, halfW, roofY + 0.52, -halfD + (halfD - 0.85) * 0.5, wallOuterMat, null);
  addBox(0.2, 1.05, halfD - 0.85, halfW, roofY + 0.52, halfD - (halfD - 0.85) * 0.5, wallOuterMat, null);

  // Roof Stairwell Glass Rail + Fire Escape Top Landing
  addBox(0.08, 1.0, halfD + stairFrontZ, stairSepX, roofY + 0.5, (-halfD + stairFrontZ) * 0.5, glassRailMat, null);
  const roofRailW = (-4.05) - (-halfW);
  if (roofRailW > 0.2) {
    addBox(roofRailW, 1.0, 0.08, -halfW + roofRailW * 0.5, roofY + 0.5, stairFrontZ, glassRailMat, null);
  }
  addBox(2.65, 0.12, 2.65, halfW + 1.325, roofY - 0.06, 0, steelGrateMat, null);
  addBox(0.08, 1.05, 2.65, halfW + 2.62, roofY + 0.52, 0, darkIronMat, null);
  addBox(2.65, 1.05, 0.08, halfW + 1.325, roofY + 0.52, -1.3, darkIronMat, null);
  addBox(1.25, 1.05, 0.08, halfW + 1.98, roofY + 0.52, 1.3, darkIronMat, null);

  // Rooftop HVAC + Solar Heater + Terrace Bench
  addBox(1.4, 0.95, 1.1, 3.8, roofY + 0.48, -3.2, stainlessMat, floorCount, true);
  addBox(2.2, 0.62, 0.72, 2.4, roofY + 0.31, 3.4, mediumWoodMat, floorCount, true);

  // If Lighthouse archetype, add glowing Fresnel Lantern Cupola at the Rooftop Center!
  if (isLighthouse) {
    const cupolaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfde047,
        emissiveIntensity: 1.5,
      })
    );
    const lanternGlass = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 1.6, 16)),
      cupolaMat
    );
    lanternGlass.position.set(1.5, roofY + 0.9, 0.0);
    group.add(lanternGlass);
    colliders.push({ minX: 0.3, maxX: 2.7, minZ: -1.2, maxZ: 1.2, floorIndex: floorCount });
  }

  // Interactive TV Studio Live Monitor & Hyper-Realistic Studio Crew (when isTvStudio === true)
  const humanPool = isTvStudio ? createHumanGeometryPool() : null;
  const studioCrew: Array<{ actor: HyperRealisticHumanActor; baseRotY: number; phase: number }> = [];
  let tvCanvas: HTMLCanvasElement | null = null;
  let tvCtx: CanvasRenderingContext2D | null = null;
  let tvTex: THREE.CanvasTexture | null = null;
  let lastTvSig = '';
  let lastTvState: TvStudioInteriorState | undefined;
  let loadedReportImg: HTMLImageElement | null = null;
  let loadedReportImgSrc = '';
  let loadedReportImgReady = false;

  const drawWrappedText = (
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
    maxLines: number
  ) => {
    const words = String(text || '').trim().split(/\s+/);
    let line = '';
    let lineIdx = 0;
    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, y + lineIdx * lineHeight);
        line = words[i];
        lineIdx++;
        if (lineIdx >= maxLines) return;
      } else {
        line = testLine;
      }
    }
    if (line && lineIdx < maxLines) {
      ctx.fillText(line, x, y + lineIdx * lineHeight);
    }
  };

  const renderTvScreen = (tvState?: TvStudioInteriorState) => {
    if (!tvCtx || !tvCanvas || !tvTex) return;
    lastTvState = tvState;
    const mode: RealCityTvContentMode = tvState?.mode ?? 'weather';
    const cityName = tvState?.cityName || 'Cidade Real';
    const tempC = tvState?.tempC ?? 24.5;
    const weatherLabel = tvState?.weatherLabel || 'Céu Limpo com Sol';
    const humidity = Math.round(tvState?.humidityPct ?? 64);
    const windKmh = Math.round(tvState?.windKmh ?? 14);
    const solarAltDeg = tvState?.solarAltitudeDeg ?? 32;
    const moonPct = Math.round(tvState?.moonIllumPct ?? 52);
    const activeCamLabel = tvState?.activeCameraLabel || 'Estúdio Central · Norte 0°';
    const localTimeStr = tvState?.localTimeStr || '12:00:00';
    const cr = tvState?.customReport;
    const crImgSrc = cr?.enabled && cr.imageDataUrl ? cr.imageDataUrl : '';

    if (crImgSrc && crImgSrc !== loadedReportImgSrc) {
      loadedReportImgSrc = crImgSrc;
      loadedReportImgReady = false;
      const img = new Image();
      img.onload = () => {
        if (loadedReportImgSrc === crImgSrc) {
          loadedReportImg = img;
          loadedReportImgReady = true;
          lastTvSig = '';
          renderTvScreen(lastTvState);
        }
      };
      img.src = crImgSrc;
    } else if (!crImgSrc) {
      loadedReportImgSrc = '';
      loadedReportImg = null;
      loadedReportImgReady = false;
    }

    const crSig = cr?.enabled
      ? `1|${cr.headline}|${cr.reporterName}|${cr.tickerText}|${cr.locationTag}|${cr.imageCaption}|${loadedReportImgReady ? crImgSrc.length : 0}`
      : '0';

    const sig = `${mode}|${cityName}|${tempC.toFixed(1)}|${weatherLabel}|${humidity}|${windKmh}|${Math.round(solarAltDeg)}|${moonPct}|${activeCamLabel}|${localTimeStr}|${crSig}`;
    if (sig === lastTvSig) return;
    lastTvSig = sig;

    const ctx = tvCtx;
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, 1024, 512);

    // Top Broadcast Header Bar
    ctx.fillStyle = mode === 'report' ? '#4c0519' : mode === 'work' ? '#1e1b4b' : '#0c4a6e';
    ctx.fillRect(20, 18, 984, 78);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(34, 34, 130, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('● NO AR', 48, 65);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`TV CIDADE REAL — ${cityName.toUpperCase()}`, 184, 65);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(localTimeStr, 860, 65);

    if (mode === 'weather') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(24, 114, 580, 326);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 114, 580, 326);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText('🌤️ PREVISÃO DO TEMPO AO VIVO', 50, 166);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 78px system-ui, sans-serif';
      ctx.fillText(`${tempC.toFixed(1)}°C`, 50, 260);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(weatherLabel, 50, 314);
      ctx.fillStyle = '#34d399';
      ctx.font = '24px monospace';
      ctx.fillText(`Umidade: ${humidity}%   Vento: ${windKmh} km/h`, 50, 365);
      ctx.fillStyle = '#a5b4fc';
      ctx.fillText(`Altura Solar: ${solarAltDeg.toFixed(1)}°   Lua: ${moonPct}%`, 50, 405);

      ctx.fillStyle = '#091124';
      ctx.fillRect(626, 114, 378, 326);
      ctx.strokeStyle = '#0ea5e9';
      ctx.strokeRect(626, 114, 378, 326);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText('RADAR METEOROLÓGICO NORTE', 648, 158);
      ctx.beginPath();
      ctx.arc(815, 290, 96, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(815, 290, 28, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'report') {
      if (cr?.enabled) {
        // User Custom News Report + Image
        const imgBoxX = 24;
        const imgBoxY = 114;
        const imgBoxW = 500;
        const imgBoxH = 326;
        ctx.fillStyle = '#090d1a';
        ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);

        if (loadedReportImg && loadedReportImgReady && loadedReportImg.width > 0 && loadedReportImg.height > 0) {
          const ir = loadedReportImg.width / loadedReportImg.height;
          const br = imgBoxW / imgBoxH;
          let sx = 0;
          let sy = 0;
          let sw = loadedReportImg.width;
          let sh = loadedReportImg.height;
          if (ir > br) {
            sw = loadedReportImg.height * br;
            sx = (loadedReportImg.width - sw) * 0.5;
          } else {
            sh = loadedReportImg.width / br;
            sy = (loadedReportImg.height - sh) * 0.5;
          }
          ctx.drawImage(loadedReportImg, sx, sy, sw, sh, imgBoxX, imgBoxY, imgBoxW, imgBoxH);
        } else {
          ctx.fillStyle = '#1e1b4b';
          ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
          ctx.fillStyle = '#fda4af';
          ctx.font = 'bold 26px system-ui, sans-serif';
          ctx.fillText('📸 IMAGEM DA REPORTAGEM', imgBoxX + 70, imgBoxY + 158);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '20px system-ui, sans-serif';
          ctx.fillText('Envie foto ou capture da Câmera 3D', imgBoxX + 75, imgBoxY + 196);
        }

        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 4;
        ctx.strokeRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);

        // Live badge on photo corner
        ctx.fillStyle = 'rgba(225, 29, 72, 0.92)';
        ctx.fillRect(imgBoxX + 12, imgBoxY + 12, 230, 34);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.fillText(`📍 ${(cr.locationTag || cityName).slice(0, 22)}`, imgBoxX + 20, imgBoxY + 35);

        // Right Editorial Box
        ctx.fillStyle = '#110b1c';
        ctx.fillRect(542, 114, 462, 326);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.strokeRect(542, 114, 462, 326);

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(`🎙️ REPÓRTER: ${(cr.reporterName || 'Repórter Local').toUpperCase().slice(0, 26)}`, 562, 150);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px system-ui, sans-serif';
        drawWrappedText(ctx, cr.headline || 'REPORTAGEM ESPECIAL AO VIVO', 562, 198, 424, 36, 3);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '22px system-ui, sans-serif';
        drawWrappedText(
          ctx,
          cr.imageCaption || `Transmissão direta com câmera rodeando ${cityName}.`,
          562,
          324,
          424,
          28,
          4
        );
      } else {
        ctx.fillStyle = '#110b1c';
        ctx.fillRect(24, 114, 980, 326);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 4;
        ctx.strokeRect(24, 114, 980, 326);

        ctx.fillStyle = '#fda4af';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.fillText('🎙️ REPORTAGEM ESPECIAL NA CIDADE REAL', 50, 168);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px system-ui, sans-serif';
        ctx.fillText(`Câmera Conectada: ${activeCamLabel}`, 50, 224);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '24px system-ui, sans-serif';
        ctx.fillText(`• Equipe de jornalismo transmitindo direto de ${cityName}`, 50, 280);
        ctx.fillStyle = '#34d399';
        ctx.fillText(`• Fluxo nas vias principais e pedestres em tempo real (${windKmh} km/h vento)`, 50, 326);
        ctx.fillStyle = '#fde047';
        ctx.fillText('• Estúdio panorâmico voltado para o Norte captando o horizonte urbano', 50, 372);
      }
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(24, 114, 980, 326);
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 114, 980, 326);

      ctx.fillStyle = '#a5b4fc';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText('💼 TRABALHO · REDAÇÃO & PRODUÇÃO DE TV', 50, 168);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 25px monospace';
      ctx.fillText(`[1] ÂNCORA & TELEPROMPTER      — AO VIVO (${localTimeStr})`, 50, 226);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`[2] METEOROLOGIA & SOL         — ${tempC.toFixed(1)}°C / Sol ${solarAltDeg.toFixed(1)}°`, 50, 274);
      ctx.fillStyle = '#34d399';
      ctx.fillText(`[3] CÂMERAS DA CIDADE          — ${activeCamLabel}`, 50, 322);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`[4] REDAÇÃO TÉRREO             — Edição & Roteiro em Andamento`, 50, 370);
    }

    // Bottom Broadcast Ticker
    ctx.fillStyle = cr?.enabled && mode === 'report' ? '#7f1d1d' : '#0f172a';
    ctx.fillRect(20, 452, 984, 42);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 20px monospace';
    const tickerLine =
      cr?.enabled && mode === 'report' && cr.tickerText.trim()
        ? `PLANTÃO: ${cr.tickerText.trim().slice(0, 72)}`
        : `ESTÚDIO INTERNO NORTE · ${cityName} · TEMP ${tempC.toFixed(1)}°C · ALT SOLAR ${solarAltDeg.toFixed(1)}° · MODO: ${
            mode === 'weather' ? 'PREVISÃO DO TEMPO' : mode === 'report' ? 'REPORTAGEM' : 'TRABALHO'
          }`;
    ctx.fillText(tickerLine, 36, 480);

    tvTex.needsUpdate = true;
  };

  if (isTvStudio && humanPool) {
    const studioBaseY = floorHeight;
    tvCanvas = document.createElement('canvas');
    tvCanvas.width = 1024;
    tvCanvas.height = 512;
    tvCtx = tvCanvas.getContext('2d');
    tvTex = trackTex(new THREE.CanvasTexture(tvCanvas));
    renderTvScreen();

    const tvScreenMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tvTex,
        emissiveMap: tvTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.25,
      })
    );
    const tvHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.95, 2.08, 0.14)), darkIronMat);
    tvHousing.position.set(4.1, studioBaseY + 1.85, -3.5);
    tvHousing.rotation.y = -0.34;
    group.add(tvHousing);

    const tvScreenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.75, 1.88)), tvScreenMat);
    tvScreenMesh.position.set(4.1, studioBaseY + 1.85, -3.41);
    tvScreenMesh.rotation.y = -0.34;
    group.add(tvScreenMesh);

    colliders.push({ minX: 2.3, maxX: 5.9, minZ: -4.2, maxZ: -2.8, floorIndex: 1 });

    // Anchor behind desk (facing +Z toward camera)
    const anchorHuman = createHyperRealisticHumanMesh(humanPool, {
      seed: 101,
      shirtHex: 0x1e3a8a,
      pantsHex: 0x0f172a,
    });
    anchorHuman.root.position.set(1.5, studioBaseY, -2.35);
    anchorHuman.root.rotation.y = 0;
    group.add(anchorHuman.root);
    studioCrew.push({ actor: anchorHuman, baseRotY: 0, phase: 0.4 });

    // Weather / City Reporter standing beside interactive TV screen
    const reporterHuman = createHyperRealisticHumanMesh(humanPool, {
      seed: 204,
      shirtHex: 0xb91c1c,
      pantsHex: 0x1e293b,
    });
    reporterHuman.root.position.set(2.95, studioBaseY, -2.55);
    reporterHuman.root.rotation.y = -0.45;
    group.add(reporterHuman.root);
    studioCrew.push({ actor: reporterHuman, baseRotY: -0.45, phase: 1.9 });

    // Camera Operator standing behind 3D Camera aiming North (-Z)
    const camOpHuman = createHyperRealisticHumanMesh(humanPool, {
      seed: 309,
      shirtHex: 0x334155,
      pantsHex: 0x0f172a,
      hasPhoneCamera: true,
    });
    camOpHuman.root.position.set(0.45, studioBaseY, 2.05);
    camOpHuman.root.rotation.y = Math.PI;
    group.add(camOpHuman.root);
    studioCrew.push({ actor: camOpHuman, baseRotY: Math.PI, phase: 3.1 });

    // Newsroom Producer working on Ground Floor Desk (f = 0)
    const prodHuman = createHyperRealisticHumanMesh(humanPool, {
      seed: 412,
      shirtHex: 0x0f766e,
      pantsHex: 0x1e293b,
    });
    prodHuman.root.position.set(2.8, 0, -1.35);
    prodHuman.root.rotation.y = 0.25;
    group.add(prodHuman.root);
    studioCrew.push({ actor: prodHuman, baseRotY: 0.25, phase: 2.4 });
  }

  // Spawn inside Ground Lobby facing inward (+Z -> -Z), or inside Studio for Floor 1 of tv_studio
  const spawnPos = new THREE.Vector3(0, 1.68, halfD - 1.15);
  const spawnYaw = 0.08;

  const getFloorSpawn = (floorIndex: number) => {
    const safeF = clamp(Math.round(floorIndex), 0, floorCount);
    if (safeF === 0) {
      return { x: 0, floorY: 0, z: halfD - 1.15, yaw: 0.08 };
    }
    if (isTvStudio && safeF === 1) {
      return {
        x: 1.5,
        floorY: safeF * floorHeight,
        z: 2.75,
        yaw: 0.02,
      };
    }
    return {
      x: 0.6,
      floorY: safeF * floorHeight,
      z: 1.2,
      yaw: 0.35,
    };
  };

  const getEmergencyStairSpawn = (floorIndex: number) => {
    const safeF = clamp(Math.round(floorIndex), 0, floorCount);
    return {
      x: halfW + 0.9,
      floorY: safeF * floorHeight,
      z: 0.0,
      yaw: Math.PI,
    };
  };

  const getRoomLabel = (x: number, z: number, floorIdx: number, onFireEsc: boolean, onStairs: boolean): string => {
    if (onFireEsc) return '🚨 Escada de Emergência Externa';
    if (onStairs) return '🪜 Escadaria Principal';
    if (floorIdx >= floorCount) return '🌤️ Terraço / Cobertura Panorâmica';
    if (isTvStudio) {
      if (floorIdx === 0) {
        if (x < -2 && z > 1) return '🏢 Recepção Emissora TV';
        return '💼 Redação & Área de Trabalho';
      }
      if (floorIdx === 1) return '📺 Estúdio de TV Ao Vivo · Virado ao Norte';
      return '📡 Sala Técnica & Mirante Norte';
    }
    if (isBarn) return floorIdx === 0 ? '🐴 Baias & Oficina do Celeiro' : '🌾 Sótão do Feno';
    if (isLighthouse && floorIdx === floorCount - 1) return '🗼 Câmara da Lanterna';
    if (isCommercial) {
      if (floorIdx === 0) {
        if (x < -2 && z > 1) return '🏢 Recepção & Portaria';
        if (x > -2 && x < 0.8 && z < -1.8) return '🚻 Banheiro Térreo';
        return '🏛️ Lobby Principal';
      }
      if (x > -2 && x < 0.8 && z < -1.8) return '🚻 Sanitário do Andar';
      if (z < -1.0 && x > 1.2) return '📊 Sala de Reuniões';
      if (x < -2.3 && z > 1.2) return '☕ Copa & Estar';
      return '💼 Estações de Trabalho';
    }
    if (floorIdx === 0) {
      if (x > -2.1 && x < 0.7 && z < -1.9) return '🚿 Banheiro Social';
      if (x >= 0.7 && z < -0.5) return '🍳 Cozinha & Sala de Jantar';
      if (x >= 0.5 && z >= -0.5) return '🛋️ Sala de Estar';
      if (z > halfD - 1.7 && Math.abs(x) < 1.6) return '🚪 Hall de Entrada';
      return '🚶 Corredor Principal';
    }
    if (x > -2.1 && x < 0.7 && z < -1.9) return '🛁 Banheiro da Suíte';
    if (x >= 0.7 && z < -0.5) return '💻 Escritório / Quarto 2';
    if (x >= 0.5 && z >= -0.5) return '🛏️ Suíte Principal';
    return '📖 Sala Íntima / Corredor';
  };

  const sampleInteriorWalk = (
    curX: number,
    curFloorY: number,
    curZ: number,
    targetX: number,
    targetZ: number
  ): BuildingInteriorWalkSample => {
    let nx = targetX;
    let nz = targetZ;
    let nextFloorY = curFloorY;
    let triggerExitOutside = false;

    const inFireZone = curX > halfW - 0.15 || (nx > halfW - 0.15 && Math.abs(nz) <= 0.78);
    const inInteriorStairZone =
      nx < stairSepX + 0.05 && nz <= stairFrontZ + 0.05;

    // Auto-swing Fire Door on the active floor when player is close
    const curFloorIdxApprox = Math.round(curFloorY / floorHeight);
    for (let i = 0; i < fireDoors.length; i++) {
      const fd = fireDoors[i];
      if (fd.floorIndex === curFloorIdxApprox && nx > halfW - 2.6 && nx < halfW + 2.5 && Math.abs(nz) < 1.6) {
        fd.openFactor = 1.0;
      } else {
        fd.openFactor = 0.2;
      }
    }

    // 1. Check Exterior Emergency Fire Escape Zone (X in [halfW - 0.1, halfW + 2.45])
    if (inFireZone && nx > halfW - 0.15) {
      nx = clamp(nx, halfW - 0.1, halfW + 2.42);
      nz = clamp(nz, -1.45, 5.15);

      const maxH = floorCount * floorHeight;
      const baseF = clamp(Math.round(curFloorY / floorHeight), 0, floorCount);
      const fracNorm = ((curFloorY / floorHeight) % 1 + 1) % 1;
      const nearMidLanding = Math.abs(fracNorm - 0.5) < 0.18;
      const k = clamp(Math.floor(curFloorY / floorHeight + 0.05), 0, floorCount - 1);

      if (curFloorY < 0.25 && nz < -1.22) {
        triggerExitOutside = true;
        nz = -1.22;
      } else if (nearMidLanding && nz >= 4.0) {
        nz = clamp(nz, 4.0, 5.15);
        nextFloorY = (k + 0.5) * floorHeight;
      } else if (nz > 1.32 && nz < 4.15) {
        const t = clamp((nz - 1.32) / (4.15 - 1.32), 0, 1);
        if (curX >= halfW + 1.3) {
          const flightK = Math.min(floorCount - 1, Math.floor((curFloorY + 0.1) / floorHeight));
          if (curFloorY >= maxH - 0.25) {
            nz = 1.32;
            nextFloorY = maxH;
          } else {
            nx = clamp(nx, halfW + 1.36, halfW + 2.42);
            nextFloorY = (flightK + 0.5 * t) * floorHeight;
          }
        } else {
          const flightK = clamp(Math.floor((curFloorY - 0.1) / floorHeight), 0, floorCount - 1);
          if (curFloorY < 0.25) {
            nz = 1.32;
            nextFloorY = 0;
          } else {
            nx = clamp(nx, halfW + 0.12, halfW + 1.24);
            nextFloorY = (flightK + 0.5 + 0.5 * (1 - t)) * floorHeight;
          }
        }
      } else {
        nz = clamp(nz, baseF === 0 ? -1.4 : -1.12, 1.32);
        nextFloorY = baseF * floorHeight;
      }

      const nearestF = clamp(Math.round(nextFloorY / floorHeight), 0, floorCount);
      return {
        x: nx,
        floorY: nextFloorY,
        z: nz,
        triggerExitOutside,
        telemetry: {
          buildingId: target.id,
          buildingName: target.name,
          archetype: target.archetype,
          totalFloors: floorCount,
          currentFloor: nearestF,
          currentFloorLabel:
            nearestF >= floorCount ? 'Terraço / Cobertura' : nearestF === 0 ? 'Térreo' : `${nearestF}º Andar`,
          currentRoomLabel: '🚨 Escada de Emergência Externa',
          hasEmergencyStairs: true,
          onEmergencyStairs: true,
          nearMainExit: false,
          nearEmergencyGroundExit: nextFloorY < 0.25,
          nearEmergencyDoor: false,
          actionHintPt:
            nextFloorY < 0.25
              ? 'Caminhe ao Norte (-Z) ou clique "Sair do Imóvel" para sair pela Rota de Emergência'
              : 'Suba até o Terraço ou desça ao Térreo pela Escada de Emergência',
        },
      };
    }

    // 2. Check Interior U-Shaped Staircase Zone (X in [-halfW + 0.25, stairSepX], Z in [-halfD + 0.25, stairFrontZ])
    const snappedFloorIdx = clamp(Math.round(curFloorY / floorHeight), 0, floorCount);
    const stairFrac = ((curFloorY / floorHeight) % 1 + 1) % 1;
    const onStairMid = Math.abs(stairFrac - 0.5) < 0.18;
    const onAnyStairSlope = Math.abs(curFloorY - snappedFloorIdx * floorHeight) > 0.25;

    if (inInteriorStairZone && (onAnyStairSlope || curZ <= stairFrontZ + 0.12)) {
      if (!onAnyStairSlope && curFloorY < 0.25 && curX >= -3.95 && curZ > stairFrontZ - 0.05) {
        // Prevent Ground Floor walking straight under upper Flight B
        nz = stairFrontZ;
      } else {
        nx = clamp(nx, -halfW + 0.35, stairSepX - 0.15);
        nz = clamp(nz, -halfD + 0.35, stairFrontZ + 0.12);

        if (onStairMid && nz <= -3.3) {
          const k = clamp(Math.floor(curFloorY / floorHeight + 0.05), 0, floorCount - 1);
          nextFloorY = (k + 0.5) * floorHeight;
        } else if (nz < stairFrontZ && nz > -3.3) {
          const t = clamp((stairFrontZ - nz) / (stairFrontZ - -3.3), 0, 1);
          if (curX < -3.95) {
            const fLevel = Math.min(floorCount - 1, Math.floor((curFloorY + 0.15) / floorHeight));
            if (curFloorY >= floorCount * floorHeight - 0.2) {
              nz = stairFrontZ;
              nextFloorY = floorCount * floorHeight;
            } else {
              nx = clamp(nx, -halfW + 0.38, -4.1);
              nextFloorY = (fLevel + 0.5 * t) * floorHeight;
            }
          } else {
            const fLevel = clamp(Math.floor((curFloorY - 0.1) / floorHeight), 0, floorCount - 1);
            if (curFloorY < 0.2 && curZ >= stairFrontZ - 0.1) {
              nz = stairFrontZ;
              nextFloorY = 0;
            } else {
              nx = clamp(nx, -3.82, stairSepX - 0.18);
              nextFloorY = (fLevel + 0.5 + 0.5 * (1 - t)) * floorHeight;
            }
          }
        } else if (nz >= stairFrontZ - 0.05) {
          nextFloorY = snappedFloorIdx * floorHeight;
        }

        const nearestF = clamp(Math.round(nextFloorY / floorHeight), 0, floorCount);
        return {
          x: nx,
          floorY: nextFloorY,
          z: nz,
          triggerExitOutside: false,
          telemetry: {
            buildingId: target.id,
            buildingName: target.name,
            archetype: target.archetype,
            totalFloors: floorCount,
            currentFloor: nearestF,
            currentFloorLabel:
              nearestF >= floorCount ? 'Terraço / Cobertura' : nearestF === 0 ? 'Térreo' : `${nearestF}º Andar`,
            currentRoomLabel: '🪜 Escadaria Principal',
            hasEmergencyStairs: true,
            onEmergencyStairs: false,
            nearMainExit: false,
            nearEmergencyGroundExit: false,
            nearEmergencyDoor: false,
            actionHintPt: 'Use W/S para subir ou descer entre os pavimentos',
          },
        };
      }
    }

    // 3. Regular Interior Floor / Rooftop Walk
    const activeFloorIdx = clamp(Math.round(curFloorY / floorHeight), 0, floorCount);
    nextFloorY = activeFloorIdx * floorHeight;

    // Check Main Ground Front Exit Doorway (Z > halfD - 0.25 && |X| < 1.05)
    if (activeFloorIdx === 0 && Math.abs(nx) < 1.05 && nz > halfD - 0.12) {
      triggerExitOutside = true;
      nz = halfD - 0.12;
    }

    // Clamp inside perimeter walls (allowing East Fire Doorway gap Z in [-0.72, +0.72])
    const maxWallX = Math.abs(nz) <= 0.72 ? halfW + 0.8 : halfW - 0.35;
    nx = clamp(nx, -halfW + 0.35, maxWallX);
    nz = clamp(nz, -halfD + 0.35, halfD - 0.35);

    // Block walking into stairwell hole on upper floors except at Flight A/B entry points
    if (activeFloorIdx > 0 && nx < stairSepX + 0.18 && nz < stairFrontZ - 0.02) {
      const canEnterWestDownOrUp = nx < -4.05 || (nx >= -3.85 && nx <= stairSepX - 0.15);
      if (!canEnterWestDownOrUp || curX > stairSepX + 0.05) {
        if (curX >= stairSepX + 0.18) nx = stairSepX + 0.18;
        else nz = stairFrontZ;
      }
    }

    // Furniture & Interior Partition AABB Push-Out
    const r = 0.34;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.floorIndex !== -1 && c.floorIndex !== activeFloorIdx) continue;
      if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) {
        const pushL = Math.abs(nx - (c.minX - r));
        const pushR = Math.abs(c.maxX + r - nx);
        const pushB = Math.abs(nz - (c.minZ - r));
        const pushF = Math.abs(c.maxZ + r - nz);
        const m = Math.min(pushL, pushR, pushB, pushF);
        if (m === pushL) nx = c.minX - r;
        else if (m === pushR) nx = c.maxX + r;
        else if (m === pushB) nz = c.minZ - r;
        else nz = c.maxZ + r;
      }
    }

    const nearMainExit = activeFloorIdx === 0 && Math.abs(nx) < 1.85 && nz > halfD - 1.5;
    const nearEmergencyDoor = nx > halfW - 1.6 && Math.abs(nz) < 1.45;
    const roomLabel = getRoomLabel(nx, nz, activeFloorIdx, false, false);

    return {
      x: nx,
      floorY: nextFloorY,
      z: nz,
      triggerExitOutside,
      telemetry: {
        buildingId: target.id,
        buildingName: target.name,
        archetype: target.archetype,
        totalFloors: floorCount,
        currentFloor: activeFloorIdx,
        currentFloorLabel:
          activeFloorIdx >= floorCount
            ? 'Terraço / Cobertura'
            : activeFloorIdx === 0
              ? 'Térreo'
              : `${activeFloorIdx}º Andar`,
        currentRoomLabel: roomLabel,
        hasEmergencyStairs: true,
        onEmergencyStairs: false,
        nearMainExit,
        nearEmergencyGroundExit: false,
        nearEmergencyDoor,
        actionHintPt: nearMainExit
          ? 'Caminhe pela porta ou aperte G / "Sair" para retornar à rua'
          : nearEmergencyDoor
            ? 'Passe pela Porta Corta-Fogo vermelha para acessar a Escada de Emergência'
            : null,
      },
    };
  };

  // Auto-open Fire Doors smoothly as player approaches them & animate live TV Studio screen + crew
  const update = (
    solarAltitudeDeg: number,
    elapsedSec: number,
    deltaSec: number,
    tvState?: TvStudioInteriorState
  ) => {
    const isNightOrDusk = solarAltitudeDeg < 4;
    mainRoomLight.intensity = isNightOrDusk ? 34 : 20;
    upperRoomLight.intensity = isNightOrDusk ? 28 : 16;
    fireEscapeLight.intensity = isNightOrDusk ? 18 : 8;
    ceilingBulbMat.emissiveIntensity = isNightOrDusk ? 1.35 : 0.65;
    emergencyLightMat.emissiveIntensity = 1.15 + 0.25 * Math.sin(elapsedSec * 3.0);

    const dt = Math.min(0.1, Math.max(0.001, deltaSec || 0.016));
    for (let i = 0; i < fireDoors.length; i++) {
      const fd = fireDoors[i];
      fd.pivot.rotation.y += (fd.openFactor * 1.35 - fd.pivot.rotation.y) * Math.min(1, dt * 8);
    }

    if (isTvStudio) {
      renderTvScreen(tvState);
      for (let i = 0; i < studioCrew.length; i++) {
        const sc = studioCrew[i];
        animateHyperRealisticHuman(sc.actor, {
          mode: i < 2 ? 'idle_talk' : i === 2 ? 'record_camera' : 'observe_sun',
          elapsedSec,
          walkPhase: 0,
          phaseOffset: sc.phase,
        });
        sc.actor.root.rotation.y = sc.baseRotY + Math.sin(elapsedSec * 0.9 + sc.phase) * 0.06;
      }
    }
  };

  for (let i = 0; i < fireDoors.length; i++) {
    fireDoors[i].openFactor = 0.22;
  }

  return {
    group,
    target,
    floorCount,
    floorHeight,
    spawnPos,
    spawnYaw,
    getFloorSpawn,
    getEmergencyStairSpawn,
    sampleInteriorWalk,
    update,
    dispose: () => {
      humanPool?.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
