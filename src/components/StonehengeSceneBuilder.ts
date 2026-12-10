import * as THREE from 'three';
import { CityObstacleBox } from './CitySceneBuilder';
import { createExteriorFireEscapeGroup } from './BuildingInteriorBuilder';
import {
  animateHyperRealisticHuman,
  createHumanGeometryPool,
  createHyperRealisticHumanMesh,
  HumanBehaviorMode,
  HumanHairStyle,
  humanWalkSpeedFromSeed,
  HyperRealisticHumanActor,
} from './RealisticHumanBuilder';
import {
  BuildingInteriorArchetype,
  EnterableBuildingTarget,
  StonehengeCulturalStructureType,
  StonehengeCultureId,
  StonehengeSimulationReport,
} from '../types/solar';

const DEG2RAD = Math.PI / 180;

export interface StonehengeSceneHandle {
  cityGroup: THREE.Group;
  obstacles: CityObstacleBox[];
  enterableBuildings: EnterableBuildingTarget[];
  enterableMeshes: THREE.Object3D[];
  updateStonehengeScene: (params: {
    report: StonehengeSimulationReport;
    solarAltitudeDeg: number;
    solarAzimuthDeg: number;
    elapsedSec: number;
    deltaSec: number;
  }) => void;
  dispose: () => void;
}

interface CampfireActor {
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  light: THREE.PointLight | null;
  basePos: THREE.Vector3;
  phase: number;
}

interface TentActor {
  lanternMesh: THREE.Mesh;
  lanternMat: THREE.MeshStandardMaterial;
  homePos: THREE.Vector3;
}

interface PilgrimPersonActor {
  human: HyperRealisticHumanActor;
  role: 'ritual_dancer' | 'camper' | 'photographer';
  walkSpeedMps: number;
  walkPhase: number;
  ritualPos: THREE.Vector3;
  viewPos: THREE.Vector3;
  stagePos: THREE.Vector3;
  tentPos: THREE.Vector3;
  exitPos: THREE.Vector3;
  currentPos: THREE.Vector3;
  currentYaw: number;
  phase: number;
  flashCooldown: number;
  flashTimer: number;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createSarsenStoneTexture(maxAnisotropy: number, isBluestone: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isBluestone ? '#4b5563' : '#857d6e';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = seededRand(i * 1.13) * size;
    const y = seededRand(i * 2.71) * size;
    const r = 1 + seededRand(i * 3.37) * 5;
    if (i % 9 === 0) {
      ctx.fillStyle = isBluestone ? 'rgba(134, 155, 130, 0.22)' : 'rgba(163, 168, 122, 0.25)';
    } else if (i % 3 === 0) {
      ctx.fillStyle = isBluestone ? 'rgba(30, 41, 59, 0.24)' : 'rgba(68, 60, 48, 0.24)';
    } else {
      ctx.fillStyle = isBluestone ? 'rgba(148, 163, 184, 0.16)' : 'rgba(205, 196, 178, 0.18)';
    }
    ctx.fillRect(x, y, r, r * (0.7 + seededRand(i * 5.1) * 1.3));
  }

  ctx.strokeStyle = isBluestone ? 'rgba(15, 23, 42, 0.14)' : 'rgba(55, 48, 38, 0.15)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const sx = seededRand(i * 7.9) * size;
    const sy = seededRand(i * 4.3) * size * 0.4;
    const len = 60 + seededRand(i * 9.7) * 260;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (seededRand(i) - 0.5) * 6, sy + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSalisburyMeadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334d29';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 12000; i++) {
    const x = seededRand(i * 1.41) * size;
    const y = seededRand(i * 2.83) * size;
    const s = 2 + seededRand(i * 4.1) * 6;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(74, 108, 52, 0.25)'
        : i % 4 === 1
          ? 'rgba(34, 54, 28, 0.28)'
          : i % 4 === 2
            ? 'rgba(116, 134, 72, 0.14)'
            : 'rgba(180, 175, 145, 0.06)';
    ctx.fillRect(x, y, s, s);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createGateSignTexture(
  maxAnisotropy: number,
  isOpen: boolean,
  countryLabel: string,
  eventTitle: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isOpen ? '#064e3b' : '#450a0a';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = isOpen ? '#34d399' : '#f87171';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(isOpen ? 'ABERTO: 18h D-1 → 06h D+1' : 'FECHADO (Abre 18h D-1)', 256, 54);

  ctx.fillStyle = isOpen ? '#6ee7b7' : '#fca5a5';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(countryLabel.slice(0, 34), 256, 100);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(eventTitle.slice(0, 44), 256, 140);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px monospace';
  ctx.fillText('SOLSTÍCIO DE VERÃO & INVERNO · RITUAIS LOCAIS', 256, 168);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSculptedSarsenGeometry(w: number, h: number, d: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 3, 5, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const yNorm = (y + h * 0.5) / h;
    const taper = 1 - yNorm * 0.08;
    const noise = (seededRand(seed * 100 + i * 3.7) - 0.5) * 0.14;
    x = x * taper + noise * (Math.abs(x) > w * 0.15 ? 1 : 0.4);
    z = z * taper + noise * (Math.abs(z) > d * 0.15 ? 1 : 0.4);
    pos.setXYZ(i, x, y + h * 0.5, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function lerpAngleShortest(from: number, to: number, alpha: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * alpha;
}

export function buildStonehengeScene(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): StonehengeSceneHandle {
  const cityGroup = new THREE.Group();
  cityGroup.name = 'stonehengeSceneGroup';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];
  const obstacles: CityObstacleBox[] = [];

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

  const humanPool = createHumanGeometryPool();

  // ============================================================================
  // 1. EXPANSIVE SALISBURY MEADOW & NATURAL PERIMETER HILLS
  // ============================================================================
  const meadowTex = trackTex(createSalisburyMeadowTexture(maxAnisotropy));
  const groundGeo = trackGeo(new THREE.PlaneGeometry(320, 320, 32, 32));
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gy = gPos.getY(i);
    const dist = Math.hypot(gx, gy);
    if (dist > 52) {
      const hill =
        Math.sin(gx * 0.045) * Math.cos(gy * 0.04) * Math.min(8.5, (dist - 52) * 0.09) +
        Math.max(0, (dist - 65) * 0.045);
      gPos.setZ(i, Math.max(-0.5, hill));
    }
  }
  groundGeo.computeVertexNormals();

  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: meadowTex,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  cityGroup.add(groundMesh);

  // Distant hedgerow/tree grove perimeter (InstancedMesh)
  const treeCount = 48;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 2.4, 7));
  trunkGeo.translate(0, 1.2, 0);
  const canopyGeo = trackGeo(new THREE.IcosahedronGeometry(1.75, 1));
  canopyGeo.translate(0, 3.2, 0);
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.92 }));
  const canopyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f5427, roughness: 0.88 }));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  canopyInst.castShadow = !isSoftwareGl;
  canopyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tempCol = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + seededRand(i * 3.1) * 0.2;
    const rad = 64 + seededRand(i * 7.7) * 42;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    const sc = 0.85 + seededRand(i * 5.9) * 0.6;
    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, seededRand(i * 11.3) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * (0.9 + seededRand(i) * 0.35), sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setMatrixAt(i, dummy.matrix);
    tempCol.setHSL(0.28 + (seededRand(i * 2.3) - 0.5) * 0.05, 0.36, 0.22 + seededRand(i * 4.7) * 0.1);
    canopyInst.setColorAt(i, tempCol);
  }
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  cityGroup.add(trunkInst, canopyInst);

  // ============================================================================
  // 2. MONUMENT ROOT GROUP (RULE 1: ALL TRANSFORMATIONS APPLIED TO THIS ROOT!)
  // ============================================================================
  const monumentRootGroup = new THREE.Group();
  monumentRootGroup.name = 'stonehengeMonumentRoot';
  monumentRootGroup.rotation.order = 'YXZ';
  cityGroup.add(monumentRootGroup);

  const sarsenTex = trackTex(createSarsenStoneTexture(maxAnisotropy, false));
  const bluestoneTex = trackTex(createSarsenStoneTexture(maxAnisotropy, true));
  const sarsenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sarsenTex,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const bluestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bluestoneTex,
      roughness: 0.78,
      metalness: 0.1,
    })
  );
  const altarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4f6158,
      map: bluestoneTex,
      roughness: 0.68,
      metalness: 0.08,
    })
  );

  const plinthGeo = trackGeo(new THREE.CylinderGeometry(24.5, 29.0, 4.8, 48));
  plinthGeo.translate(0, -2.4, 0);
  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: meadowTex,
      color: 0x9eb88c,
      roughness: 0.95,
    })
  );
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.receiveShadow = true;
  monumentRootGroup.add(plinthMesh);

  const bankGeo = trackGeo(new THREE.TorusGeometry(23.5, 0.55, 8, 56));
  const bankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x767a5c, roughness: 0.96 }));
  const bankMesh = new THREE.Mesh(bankGeo, bankMat);
  bankMesh.rotation.x = Math.PI / 2;
  bankMesh.position.y = 0.05;
  bankMesh.scale.set(1, 1, 0.35);
  bankMesh.receiveShadow = true;
  monumentRootGroup.add(bankMesh);

  const avenueGeo = trackGeo(new THREE.PlaneGeometry(6.8, 48));
  const avenueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6f6753,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const avenueMesh = new THREE.Mesh(avenueGeo, avenueMat);
  avenueMesh.rotation.x = -Math.PI / 2;
  avenueMesh.position.set(0, 0.025, -24);
  avenueMesh.receiveShadow = true;
  monumentRootGroup.add(avenueMesh);

  const axisLineGeo = trackGeo(new THREE.PlaneGeometry(0.32, 36));
  const axisLineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.45,
      roughness: 0.4,
      metalness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const axisLineMesh = new THREE.Mesh(axisLineGeo, axisLineMat);
  axisLineMesh.rotation.x = -Math.PI / 2;
  axisLineMesh.position.set(0, 0.04, -17.5);
  monumentRootGroup.add(axisLineMesh);

  // A) Outer Sarsen Circle (R = 16.5m)
  const outerR = 16.5;
  const totalOuter = 30;
  const missingOuterSlots = new Set([13, 14, 17, 19, 21, 22]);

  for (let i = 0; i < totalOuter; i++) {
    const theta = (i / totalOuter) * Math.PI * 2;
    const sx = Math.sin(theta) * outerR;
    const sz = -Math.cos(theta) * outerR;

    if (missingOuterSlots.has(i)) {
      const fallenGeo = trackGeo(createSculptedSarsenGeometry(1.7, 3.1, 0.9, i + 10));
      const fallen = new THREE.Mesh(fallenGeo, sarsenMat);
      fallen.position.set(sx * 0.98, 0.25, sz * 0.98);
      fallen.rotation.order = 'YXZ';
      fallen.rotation.y = -theta + seededRand(i) * 0.5;
      fallen.rotation.x = Math.PI / 2 - 0.08;
      fallen.castShadow = true;
      fallen.receiveShadow = true;
      monumentRootGroup.add(fallen);
      continue;
    }

    const stoneH = 4.15 + (seededRand(i * 3.3) - 0.5) * 0.22;
    const pillarGeo = trackGeo(createSculptedSarsenGeometry(1.95, stoneH, 1.05, i + 1));
    const pillar = new THREE.Mesh(pillarGeo, sarsenMat);
    pillar.position.set(sx, 0, sz);
    pillar.rotation.y = -theta;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    monumentRootGroup.add(pillar);

    obstacles.push({
      minX: sx - 1.0,
      maxX: sx + 1.0,
      minZ: sz - 1.0,
      maxZ: sz + 1.0,
    });
  }

  for (let i = 0; i < totalOuter; i++) {
    const nextI = (i + 1) % totalOuter;
    if (missingOuterSlots.has(i) || missingOuterSlots.has(nextI)) continue;
    if (i >= 11 && i <= 23 && i % 3 === 0) continue;

    const a1 = (i / totalOuter) * Math.PI * 2;
    const a2 = (nextI / totalOuter) * Math.PI * 2;
    const midA = Math.atan2(Math.sin(a1) + Math.sin(a2), Math.cos(a1) + Math.cos(a2));
    const chord = 2 * outerR * Math.sin(Math.PI / totalOuter);
    const lintelGeo = trackGeo(createSculptedSarsenGeometry(chord + 0.72, 0.86, 1.15, i + 50));
    const lintel = new THREE.Mesh(lintelGeo, sarsenMat);
    lintel.position.set(Math.sin(midA) * outerR, 4.14, -Math.cos(midA) * outerR);
    lintel.rotation.y = -midA;
    lintel.castShadow = true;
    lintel.receiveShadow = true;
    monumentRootGroup.add(lintel);
  }

  // B) Bluestone Circle (R = 11.4m)
  const blueR = 11.4;
  for (let i = 0; i < 19; i++) {
    if (i === 9 || i === 12) continue;
    const a = (i / 19) * Math.PI * 2 + 0.08;
    const bx = Math.sin(a) * blueR;
    const bz = -Math.cos(a) * blueR;
    const bh = 2.0 + seededRand(i * 9.1) * 0.7;
    const bGeo = trackGeo(createSculptedSarsenGeometry(0.95, bh, 0.65, i + 100));
    const bMesh = new THREE.Mesh(bGeo, bluestoneMat);
    bMesh.position.set(bx, 0, bz);
    bMesh.rotation.y = -a;
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    monumentRootGroup.add(bMesh);
  }

  // C) 5 Great Trilithon Horseshoe
  const trilithonDefs = [
    { angleDeg: 180, dist: 7.6, height: 7.1, width: 2.35, depth: 1.35 },
    { angleDeg: 132, dist: 7.4, height: 6.3, width: 2.15, depth: 1.25 },
    { angleDeg: 228, dist: 7.4, height: 6.3, width: 2.15, depth: 1.25 },
    { angleDeg: 82, dist: 7.2, height: 5.7, width: 2.05, depth: 1.2 },
    { angleDeg: 278, dist: 7.2, height: 5.7, width: 2.05, depth: 1.2 },
  ];

  trilithonDefs.forEach((tr, idx) => {
    const a = tr.angleDeg * DEG2RAD;
    const trGroup = new THREE.Group();
    trGroup.position.set(Math.sin(a) * tr.dist, 0, -Math.cos(a) * tr.dist);
    trGroup.rotation.y = -a;

    const gap = 1.42;
    const leftGeo = trackGeo(createSculptedSarsenGeometry(tr.width, tr.height, tr.depth, idx * 20 + 201));
    const rightGeo = trackGeo(createSculptedSarsenGeometry(tr.width, tr.height, tr.depth, idx * 20 + 202));
    const capGeo = trackGeo(createSculptedSarsenGeometry(gap * 2 + tr.width + 0.55, 1.05, tr.depth + 0.2, idx * 20 + 203));

    const leftP = new THREE.Mesh(leftGeo, sarsenMat);
    leftP.position.x = -gap;
    leftP.castShadow = true;
    leftP.receiveShadow = true;

    const rightP = new THREE.Mesh(rightGeo, sarsenMat);
    rightP.position.x = gap;
    rightP.castShadow = true;
    rightP.receiveShadow = true;

    const cap = new THREE.Mesh(capGeo, sarsenMat);
    cap.position.y = tr.height - 0.04;
    cap.castShadow = true;
    cap.receiveShadow = true;

    trGroup.add(leftP, rightP, cap);
    monumentRootGroup.add(trGroup);

    obstacles.push({
      minX: trGroup.position.x - 2.6,
      maxX: trGroup.position.x + 2.6,
      minZ: trGroup.position.z - 2.0,
      maxZ: trGroup.position.z + 2.0,
    });
  });

  // D) Inner Bluestone Horseshoe
  for (let i = 0; i < 11; i++) {
    const a = (70 + (i / 10) * 220) * DEG2RAD;
    const bx = Math.sin(a) * 5.0;
    const bz = -Math.cos(a) * 5.0;
    const bh = 2.25 + seededRand(i * 4.7) * 0.45;
    const ibGeo = trackGeo(createSculptedSarsenGeometry(0.72, bh, 0.52, i + 300));
    const ib = new THREE.Mesh(ibGeo, bluestoneMat);
    ib.position.set(bx, 0, bz);
    ib.rotation.y = -a;
    ib.castShadow = true;
    ib.receiveShadow = true;
    monumentRootGroup.add(ib);
  }

  // E) Altar Stone
  const altarGeo = trackGeo(createSculptedSarsenGeometry(4.4, 0.55, 1.35, 401));
  const altarMesh = new THREE.Mesh(altarGeo, altarMat);
  altarMesh.position.set(0, 0.02, 2.1);
  altarMesh.castShadow = true;
  altarMesh.receiveShadow = true;
  monumentRootGroup.add(altarMesh);

  // F) Slaughter Stone
  const slaughterGeo = trackGeo(createSculptedSarsenGeometry(1.9, 0.45, 4.6, 402));
  const slaughterMesh = new THREE.Mesh(slaughterGeo, sarsenMat);
  slaughterMesh.position.set(1.2, 0.02, -21.0);
  slaughterMesh.rotation.y = 0.25;
  slaughterMesh.castShadow = true;
  slaughterMesh.receiveShadow = true;
  monumentRootGroup.add(slaughterMesh);

  // G) 4 Station Stones
  [
    [13.5, -16.8],
    [-13.5, 16.8],
    [15.8, 14.5],
    [-15.8, -14.5],
  ].forEach(([sx, sz], idx) => {
    const stGeo = trackGeo(createSculptedSarsenGeometry(1.1, 1.55, 0.85, 410 + idx));
    const st = new THREE.Mesh(stGeo, sarsenMat);
    st.position.set(sx, 0, sz);
    st.castShadow = true;
    st.receiveShadow = true;
    monumentRootGroup.add(st);
  });

  // H) Heel Stone along the Ceremonial Avenue
  const heelGroup = new THREE.Group();
  heelGroup.position.set(0, 0, -35.0);
  const heelGeo = trackGeo(createSculptedSarsenGeometry(2.35, 4.85, 1.85, 501));
  const heelMesh = new THREE.Mesh(heelGeo, sarsenMat);
  heelMesh.rotation.x = 0.28;
  heelMesh.castShadow = true;
  heelMesh.receiveShadow = true;
  heelGroup.add(heelMesh);
  monumentRootGroup.add(heelGroup);

  // ============================================================================
  // 3. FESTIVAL GATE BANNER (OPENS 18:00 D-1 / CLOSES 06:00 D+1)
  // ============================================================================
  let currentSignOpen = false;
  let currentSignCultureId: StonehengeCultureId | null = null;
  let currentSignEventLabel = '';
  let gateSignTex = trackTex(createGateSignTexture(maxAnisotropy, false, 'Reino Unido', 'Vigília do Solstício'));

  const gateGroup = new THREE.Group();
  gateGroup.position.set(11.5, 0, -40);
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 8));
  postGeo.translate(0, 1.8, 0);
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }));
  const leftPost = new THREE.Mesh(postGeo, woodMat);
  leftPost.position.x = -2.3;
  const rightPost = new THREE.Mesh(postGeo, woodMat);
  rightPost.position.x = 2.3;
  const boardGeo = trackGeo(new THREE.BoxGeometry(4.6, 1.65, 0.14));
  const boardMat = trackMat(new THREE.MeshStandardMaterial({ map: gateSignTex, roughness: 0.6 }));
  const boardMesh = new THREE.Mesh(boardGeo, boardMat);
  boardMesh.position.y = 2.75;
  gateGroup.add(leftPost, rightPost, boardMesh);
  cityGroup.add(gateGroup);

  // ============================================================================
  // 4. OVERNIGHT TENTS & CAMPFIRES
  // ============================================================================
  const tents: TentActor[] = [];
  const tentBodyGeo = trackGeo(new THREE.ConeGeometry(1.55, 1.85, 4));
  tentBodyGeo.rotateY(Math.PI / 4);
  tentBodyGeo.translate(0, 0.92, 0);
  const tentLanternGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));

  const tentColors = [0xd97706, 0x0284c7, 0x16a34a, 0xdc2626, 0x7c3aed, 0x0d9488];
  for (let i = 0; i < 12; i++) {
    const a = ((i / 12) * Math.PI * 1.65 + 0.55) % (Math.PI * 2);
    const r = 34 + (i % 3) * 4.8;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    tGroup.rotation.y = -a + Math.PI / 2;

    const tMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: tentColors[i % tentColors.length],
        roughness: 0.85,
      })
    );
    const tMesh = new THREE.Mesh(tentBodyGeo, tMat);
    tMesh.castShadow = !isSoftwareGl;
    tMesh.receiveShadow = true;

    const lanternMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.0,
        roughness: 0.4,
      })
    );
    const lanternMesh = new THREE.Mesh(tentLanternGeo, lanternMat);
    lanternMesh.position.set(0, 0.42, 0.85);

    tGroup.add(tMesh, lanternMesh);
    cityGroup.add(tGroup);
    tents.push({
      lanternMesh,
      lanternMat,
      homePos: new THREE.Vector3(tx, 0, tz),
    });

    obstacles.push({
      minX: tx - 1.4,
      maxX: tx + 1.4,
      minZ: tz - 1.4,
      maxZ: tz + 1.4,
    });
  }

  const campfires: CampfireActor[] = [];
  const fireCoords: Array<[number, number]> = [
    [-25.5, -14.0],
    [25.5, -14.0],
    [-26.5, 16.0],
    [26.5, 16.0],
  ];
  const logGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 7));
  const flameOuterGeo = trackGeo(new THREE.ConeGeometry(0.45, 1.25, 8));
  flameOuterGeo.translate(0, 0.62, 0);
  const flameInnerGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.85, 7));
  flameInnerGeo.translate(0, 0.44, 0);

  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.88,
    })
  );
  const flameInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
    })
  );
  const ringStoneGeo = trackGeo(new THREE.TorusGeometry(0.85, 0.16, 6, 12));

  fireCoords.forEach(([fx, fz], idx) => {
    const fGroup = new THREE.Group();
    fGroup.position.set(fx, 0, fz);

    const ring = new THREE.Mesh(ringStoneGeo, bluestoneMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    fGroup.add(ring);

    for (let l = 0; l < 4; l++) {
      const log = new THREE.Mesh(logGeo, woodMat);
      log.position.y = 0.24;
      log.rotation.z = Math.PI / 2 - 0.35;
      log.rotation.y = (l / 4) * Math.PI * 2;
      fGroup.add(log);
    }

    const flameOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    flameOuter.position.y = 0.12;
    const flameInner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
    flameInner.position.y = 0.14;
    fGroup.add(flameOuter, flameInner);

    const light = idx < 2 || !isSoftwareGl ? new THREE.PointLight(0xff8c2a, 0, 22, 1.6) : null;
    if (light) {
      light.position.set(0, 1.4, 0);
      fGroup.add(light);
    }

    cityGroup.add(fGroup);
    campfires.push({
      flameOuter,
      flameInner,
      light,
      basePos: new THREE.Vector3(fx, 0, fz),
      phase: idx * 1.7,
    });
  });

  // ============================================================================
  // 5. 8 COMPLEX COUNTRY-ADAPTED 3D CULTURAL STRUCTURES AT (-18.5, 0, -25.5)
  // ============================================================================
  const culturalStageRoot = new THREE.Group();
  culturalStageRoot.position.set(-18.5, 0, -25.5);
  culturalStageRoot.rotation.y = 0.42;
  cityGroup.add(culturalStageRoot);

  const stagePlinthGeo = trackGeo(new THREE.CylinderGeometry(3.8, 4.1, 0.24, 24));
  stagePlinthGeo.translate(0, 0.12, 0);
  const stagePlinthMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 }));
  const stagePlinth = new THREE.Mesh(stagePlinthGeo, stagePlinthMat);
  stagePlinth.receiveShadow = true;
  culturalStageRoot.add(stagePlinth);

  const primaryCultureMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 }));
  const secondaryCultureMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
  const emissiveLanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );
  const vermilionMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.82, roughness: 0.24 }));
  const sandstoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6b47a, roughness: 0.86 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.35 }));

  const culturalStructures = new Map<StonehengeCulturalStructureType, THREE.Group>();
  const animatedBanners: THREE.Object3D[] = [];
  const animatedEmbers: THREE.Mesh[] = [];

  // A) druid_cairn
  {
    const g = new THREE.Group();
    const cairnBaseGeo = trackGeo(new THREE.CylinderGeometry(1.1, 1.5, 1.1, 10));
    const cairnBase = new THREE.Mesh(cairnBaseGeo, sarsenMat);
    cairnBase.position.y = 0.75;
    g.add(cairnBase);

    const steleGeo = trackGeo(new THREE.BoxGeometry(0.95, 2.7, 0.36));
    const stele = new THREE.Mesh(steleGeo, bluestoneMat);
    stele.position.y = 2.3;
    g.add(stele);

    const triskelRingGeo = trackGeo(new THREE.TorusGeometry(0.35, 0.05, 8, 20));
    const triskel = new THREE.Mesh(triskelRingGeo, goldMat);
    triskel.position.set(0, 2.75, 0.2);
    g.add(triskel);

    const torchGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8));
    const orbGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));
    [-1.8, 1.8].forEach((tx) => {
      const tPost = new THREE.Mesh(torchGeo, darkMetalMat);
      tPost.position.set(tx, 1.25, 0.6);
      const tFlame = new THREE.Mesh(orbGeo, emissiveLanternMat);
      tFlame.position.set(tx, 2.45, 0.6);
      g.add(tPost, tFlame);
    });

    culturalStageRoot.add(g);
    culturalStructures.set('druid_cairn', g);
  }

  // B) sao_joao_bonfire_arch (Fogueira de São João + Mastros + Bandeirinhas coloridas!)
  {
    const g = new THREE.Group();
    const sLogGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 1.85, 7));
    for (let layer = 0; layer < 4; layer++) {
      const y = 0.35 + layer * 0.24;
      const sc = 1 - layer * 0.18;
      for (let side = -1; side <= 1; side += 2) {
        const log = new THREE.Mesh(sLogGeo, woodMat);
        log.position.set(layer % 2 === 0 ? side * 0.5 * sc : 0, y, layer % 2 === 1 ? side * 0.5 * sc : 0);
        log.rotation.x = Math.PI / 2;
        log.rotation.z = layer % 2 === 0 ? 0 : Math.PI / 2;
        log.scale.y = sc;
        g.add(log);
      }
    }
    const bigFlame = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    bigFlame.position.y = 0.9;
    bigFlame.scale.set(1.25, 1.45, 1.25);
    g.add(bigFlame);
    animatedEmbers.push(bigFlame);

    const mastGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 4.8, 8));
    [-2.5, 2.5].forEach((mx) => {
      const m = new THREE.Mesh(mastGeo, woodMat);
      m.position.set(mx, 2.5, 0);
      g.add(m);
    });
    const flagColors = [0x22c55e, 0xfacc15, 0x3b82f6, 0xef4444, 0xf97316, 0xec4899];
    const flagGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.38, 3));
    flagGeo.rotateX(Math.PI);
    for (let f = 0; f < 11; f++) {
      const fx = -2.2 + f * 0.44;
      const sag = Math.cos((fx / 2.5) * 1.1) * 0.32;
      const flagMat = trackMat(new THREE.MeshStandardMaterial({ color: flagColors[f % flagColors.length], roughness: 0.6 }));
      const fl = new THREE.Mesh(flagGeo, flagMat);
      fl.position.set(fx, 4.5 - (0.35 - sag), 0);
      g.add(fl);
      animatedBanners.push(fl);
    }

    culturalStageRoot.add(g);
    culturalStructures.set('sao_joao_bonfire_arch', g);
  }

  // C) maypole_yule
  {
    const g = new THREE.Group();
    const mPoleGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 5.4, 10));
    const mPole = new THREE.Mesh(mPoleGeo, woodMat);
    mPole.position.y = 2.8;
    g.add(mPole);

    const mCrossGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.12, 0.12));
    const mCross = new THREE.Mesh(mCrossGeo, woodMat);
    mCross.position.y = 4.4;
    g.add(mCross);

    const wreathGeo = trackGeo(new THREE.TorusGeometry(0.52, 0.09, 8, 18));
    [-1.15, 1.15].forEach((wx) => {
      const wreath = new THREE.Mesh(wreathGeo, primaryCultureMat);
      wreath.position.set(wx, 3.85, 0);
      g.add(wreath);
    });
    const topWreath = new THREE.Mesh(wreathGeo, secondaryCultureMat);
    topWreath.rotation.x = Math.PI / 2;
    topWreath.position.set(0, 5.0, 0);
    g.add(topWreath);

    const ribGeo = trackGeo(new THREE.BoxGeometry(0.12, 2.4, 0.04));
    for (let r = 0; r < 6; r++) {
      const rib = new THREE.Mesh(ribGeo, r % 2 === 0 ? primaryCultureMat : secondaryCultureMat);
      rib.position.set(-1.1 + r * 0.44, 3.2, 0.06);
      g.add(rib);
      animatedBanners.push(rib);
    }

    culturalStageRoot.add(g);
    culturalStructures.set('maypole_yule', g);
  }

  // D) torii_lanterns
  {
    const g = new THREE.Group();
    const tColGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 4.3, 12));
    [-1.7, 1.7].forEach((tx) => {
      const col = new THREE.Mesh(tColGeo, vermilionMat);
      col.position.set(tx, 2.35, 0);
      g.add(col);
      const baseFoot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.5, 12)), darkMetalMat);
      baseFoot.position.set(tx, 0.45, 0);
      g.add(baseFoot);
    });
    const kasagi = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.1, 0.26, 0.42)), vermilionMat);
    kasagi.position.y = 4.55;
    const capDark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.3, 0.12, 0.48)), darkMetalMat);
    capDark.position.y = 4.72;
    const nuki = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.3, 0.2, 0.26)), vermilionMat);
    nuki.position.y = 3.75;
    g.add(kasagi, capDark, nuki);

    const chochinGeo = trackGeo(new THREE.CapsuleGeometry(0.2, 0.34, 6, 10));
    [-1.0, 0, 1.0].forEach((lx) => {
      const lan = new THREE.Mesh(chochinGeo, emissiveLanternMat);
      lan.position.set(lx, 3.25, 0);
      g.add(lan);
      animatedBanners.push(lan);
    });

    culturalStageRoot.add(g);
    culturalStructures.set('torii_lanterns', g);
  }

  // E) sun_gate_inti (Portal Andino/Mesoamericano + Disco Solar Inti + Braseiros de Copal)
  {
    const g = new THREE.Group();
    const jambGeo = trackGeo(new THREE.BoxGeometry(1.1, 3.8, 0.85));
    [-1.45, 1.45].forEach((jx) => {
      const jamb = new THREE.Mesh(jambGeo, sandstoneMat);
      jamb.position.set(jx, 2.1, 0);
      g.add(jamb);
    });
    const lintelGate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.95, 0.95)), sandstoneMat);
    lintelGate.position.y = 4.35;
    g.add(lintelGate);

    const sunDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.18, 20)), goldMat);
    sunDisc.rotation.x = Math.PI / 2;
    sunDisc.position.set(0, 4.4, 0.48);
    g.add(sunDisc);

    const brazierGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.26, 0.85, 10));
    [-2.4, 2.4].forEach((bx) => {
      const br = new THREE.Mesh(brazierGeo, darkMetalMat);
      br.position.set(bx, 0.65, 1.1);
      const gl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 8, 8)), emissiveLanternMat);
      gl.position.set(bx, 1.15, 1.1);
      g.add(br, gl);
    });

    culturalStageRoot.add(g);
    culturalStructures.set('sun_gate_inti', g);
  }

  // F) obelisk_braziers
  {
    const g = new THREE.Group();
    const shaftGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.52, 4.2, 4));
    shaftGeo.rotateY(Math.PI / 4);
    const pyraGeo = trackGeo(new THREE.ConeGeometry(0.4, 0.65, 4));
    pyraGeo.rotateY(Math.PI / 4);

    [-1.65, 1.65].forEach((ox) => {
      const ob = new THREE.Mesh(shaftGeo, sandstoneMat);
      ob.position.set(ox, 2.3, 0);
      const tip = new THREE.Mesh(pyraGeo, goldMat);
      tip.position.set(ox, 4.72, 0);
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), emissiveLanternMat);
      orb.position.set(ox, 0.95, 1.2);
      const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.75, 8)), darkMetalMat);
      stand.position.set(ox, 0.55, 1.2);
      g.add(ob, tip, orb, stand);
    });

    culturalStageRoot.add(g);
    culturalStructures.set('obelisk_braziers', g);
  }

  // G) temple_pagoda_lanterns
  {
    const g = new THREE.Group();
    const pColGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 4.0, 12));
    [-1.75, 1.75].forEach((px) => {
      const p = new THREE.Mesh(pColGeo, vermilionMat);
      p.position.set(px, 2.2, 0);
      g.add(p);
    });
    const tier1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.9, 0.22, 0.8)), vermilionMat);
    tier1.position.y = 4.2;
    const tier2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 0.24, 0.7)), goldMat);
    tier2.position.y = 4.65;
    const redLanternGeo = trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
    [-1.1, 0, 1.1].forEach((lx) => {
      const lan = new THREE.Mesh(redLanternGeo, emissiveLanternMat);
      lan.scale.set(1, 1.25, 1);
      lan.position.set(lx, 3.65, 0.15);
      g.add(lan);
      animatedBanners.push(lan);
    });
    g.add(tier1, tier2);

    culturalStageRoot.add(g);
    culturalStructures.set('temple_pagoda_lanterns', g);
  }

  // H) diya_mandala_stage
  {
    const g = new THREE.Group();
    const ring1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.5, 0.12, 8, 28)), primaryCultureMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.28;
    const ring2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.4, 0.1, 8, 24)), secondaryCultureMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.3;
    const centerLotus = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 0.9, 8)), goldMat);
    centerLotus.position.y = 0.65;
    g.add(ring1, ring2, centerLotus);

    const diyaGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.1, 0.14, 10));
    const diyaFlameGeo = trackGeo(new THREE.SphereGeometry(0.12, 8, 6));
    for (let d = 0; d < 12; d++) {
      const a = (d / 12) * Math.PI * 2;
      const dx = Math.cos(a) * 2.5;
      const dz = Math.sin(a) * 2.5;
      const cup = new THREE.Mesh(diyaGeo, goldMat);
      cup.position.set(dx, 0.35, dz);
      const fl = new THREE.Mesh(diyaFlameGeo, emissiveLanternMat);
      fl.position.set(dx, 0.48, dz);
      g.add(cup, fl);
    }

    culturalStageRoot.add(g);
    culturalStructures.set('diya_mandala_stage', g);
  }

  culturalStructures.forEach((grp, key) => {
    grp.visible = key === 'druid_cairn';
  });

  // ============================================================================
  // 6. HYPER-REALISTIC 3D PEOPLE (TRUE HUMAN WALKING SPEEDS & RITUAL BEHAVIORS)
  // ============================================================================
  const people: PilgrimPersonActor[] = [];
  const TOTAL_PEOPLE = 30;
  let lastAppliedCultureId: StonehengeCultureId | null = null;

  for (let i = 0; i < TOTAL_PEOPLE; i++) {
    const role: PilgrimPersonActor['role'] =
      i < 10 ? 'ritual_dancer' : i < 20 ? 'camper' : 'photographer';
    const hairOpts: HumanHairStyle[] = ['short', 'long', 'bun', 'beanie', 'flower_crown', 'headband'];
    const hairStyle =
      role === 'ritual_dancer'
        ? (i % 2 === 0 ? 'flower_crown' : 'headband')
        : role === 'camper'
          ? (i % 3 === 0 ? 'beanie' : hairOpts[i % 3])
          : hairOpts[i % 3];

    const human = createHyperRealisticHumanMesh(humanPool, {
      seed: 100 + i * 7,
      hairStyle,
      hasPhoneCamera: true,
      hasBackpack: role === 'camper' && i % 2 === 0,
      hasLantern: role === 'camper' && i % 2 === 1,
      hasDrum: role === 'ritual_dancer' && i % 3 === 0,
      hasCeremonialRobe: role === 'ritual_dancer' && i % 2 === 0,
      castShadow: !isSoftwareGl && i < 16,
    });
    cityGroup.add(human.root);

    const fireIdx = i % fireCoords.length;
    const [fx, fz] = fireCoords[fireIdx];
    const fAng = (i * 1.45) % (Math.PI * 2);
    const ritualPos = new THREE.Vector3(fx + Math.cos(fAng) * 2.8, 0, fz + Math.sin(fAng) * 2.8);

    const vAng = ((i / TOTAL_PEOPLE) * Math.PI * 1.9 + 0.15) % (Math.PI * 2);
    const vRad = i % 3 === 0 ? 4.3 : i % 3 === 1 ? 13.6 : 19.6;
    const viewPos = new THREE.Vector3(Math.sin(vAng) * vRad, 0, -Math.cos(vAng) * vRad);

    const sAng = ((i / 10) * Math.PI * 1.6 - 0.8) % (Math.PI * 2);
    const stagePos = new THREE.Vector3(-18.5 + Math.cos(sAng) * 4.9, 0, -25.5 + Math.sin(sAng) * 4.9);

    const tentHome = tents[i % tents.length].homePos;
    const tentPos = new THREE.Vector3(
      tentHome.x + (seededRand(i * 3.1) - 0.5) * 2.2,
      0,
      tentHome.z + (seededRand(i * 5.7) - 0.5) * 2.2
    );

    const exitPos = new THREE.Vector3((i % 5 - 2) * 2.2, 0, -45 - (i % 6) * 2.4);

    human.root.position.copy(ritualPos);

    people.push({
      human,
      role,
      walkSpeedMps: humanWalkSpeedFromSeed(i + 17, i % 9 === 8),
      walkPhase: seededRand(i * 4.9) * Math.PI * 2,
      ritualPos,
      viewPos,
      stagePos,
      tentPos,
      exitPos,
      currentPos: ritualPos.clone(),
      currentYaw: 0,
      phase: i * 0.73,
      flashCooldown: 1.4 + seededRand(i * 6.3) * 4.5,
      flashTimer: 0,
    });
  }

  const enterableBuildings: EnterableBuildingTarget[] = [];
  const enterableMeshes: THREE.Object3D[] = [];
  const lodgeWinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.25,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.0,
    })
  );

  const stonehengeBuildings: Array<{
    id: string;
    name: string;
    archetype: BuildingInteriorArchetype;
    x: number;
    z: number;
    doorDirZ: 1 | -1;
    wallHex: number;
    roofHex: number;
  }> = [
    {
      id: 'stonehenge-pavilion',
      name: 'Pavilhão & Observatório do Solstício',
      archetype: 'stone_observatory',
      x: 25.5,
      z: -22.5,
      doorDirZ: 1,
      wallHex: 0x78716c,
      roofHex: 0x334155,
    },
    {
      id: 'stonehenge-guardian-lodge',
      name: 'Cabana do Guardião & Abrigo Térmico',
      archetype: 'alpine_chalet',
      x: -26.5,
      z: 20.5,
      doorDirZ: -1,
      wallHex: 0x7c4e28,
      roofHex: 0x3f2e21,
    },
  ];

  stonehengeBuildings.forEach((sb) => {
    const sg = new THREE.Group();
    sg.position.set(sb.x, 0, sb.z);
    const wMat = trackMat(new THREE.MeshStandardMaterial({ color: sb.wallHex, roughness: 0.88 }));
    const rMat = trackMat(new THREE.MeshStandardMaterial({ color: sb.roofHex, roughness: 0.78 }));
    const dMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 }));

    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, 0.35, 6.8)), rMat);
    plinth.position.y = 0.175;
    plinth.receiveShadow = true;
    plinth.userData.enterableBuildingId = sb.id;
    sg.add(plinth);

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 5.2, 6.0)), wMat);
    body.position.y = 2.95;
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = true;
    body.userData.enterableBuildingId = sb.id;
    sg.add(body);
    enterableMeshes.push(plinth, body);

    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(5.7, 2.3, 4)), rMat);
    roof.position.y = 6.7;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.12, 1.0, 0.9);
    roof.castShadow = !isSoftwareGl;
    sg.add(roof);

    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 2.1, 0.16)), dMat);
    door.position.set(0, 1.4, sb.doorDirZ * 3.04);
    door.userData.enterableBuildingId = sb.id;
    sg.add(door);
    enterableMeshes.push(door);

    [
      [-2.2, 1.85, sb.doorDirZ * 3.04],
      [2.2, 1.85, sb.doorDirZ * 3.04],
      [-2.2, 4.1, sb.doorDirZ * 3.04],
      [2.2, 4.1, sb.doorDirZ * 3.04],
    ].forEach(([wx, wy, wz]) => {
      const wMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 1.05, 0.12)), lodgeWinMat);
      wMesh.position.set(wx, wy, wz);
      sg.add(wMesh);
    });

    const esc = createExteriorFireEscapeGroup({
      buildingHeight: 5.3,
      floors: 2,
      scale: 0.88,
      trackGeo,
      trackMat,
    });
    esc.position.set(3.94, 0.3, 0);
    sg.add(esc);

    sg.traverse((ch) => {
      ch.userData.enterableBuildingId = sb.id;
    });
    cityGroup.add(sg);
    obstacles.push({
      minX: sb.x - 4.5,
      maxX: sb.x + 4.5,
      minZ: sb.z - 3.7,
      maxZ: sb.z + 3.7,
    });
    enterableBuildings.push({
      id: sb.id,
      name: sb.name,
      archetype: sb.archetype,
      floors: 2,
      doorWorldX: sb.x,
      doorWorldY: 0,
      doorWorldZ: sb.z + sb.doorDirZ * 4.2,
      doorYaw: sb.doorDirZ > 0 ? 0 : Math.PI,
      footprintW: 7.8,
      footprintD: 6.0,
      cx: sb.x,
      cy: 0,
      cz: sb.z,
      height: 7.2,
    });
  });

  const _targetPos = new THREE.Vector3();
  const _moveVec = new THREE.Vector3();

  return {
    cityGroup,
    obstacles,
    enterableBuildings,
    enterableMeshes,
    updateStonehengeScene: ({
      report,
      solarAltitudeDeg,
      solarAzimuthDeg,
      elapsedSec,
      deltaSec,
    }) => {
      const dt = Math.max(0.001, Math.min(0.1, deltaSec || 0.016));

      // 1. Apply EXACT 3D Orientation & Terrain Tilt ONLY to monumentRootGroup (Rule 1)
      const j = report.orientationJson;
      monumentRootGroup.position.set(j.position.x, j.position.y, j.position.z);
      monumentRootGroup.rotation.set(
        j.rotation_deg.pitch * DEG2RAD,
        -j.rotation_deg.yaw * DEG2RAD,
        j.rotation_deg.roll * DEG2RAD,
        'YXZ'
      );

      // 2. Update Gate Festival Sign when open status, country culture, or event label changes
      if (
        currentSignOpen !== report.isFestivalOpen ||
        currentSignCultureId !== report.culture.id ||
        currentSignEventLabel !== report.eventLabelPt
      ) {
        currentSignOpen = report.isFestivalOpen;
        currentSignCultureId = report.culture.id;
        currentSignEventLabel = report.eventLabelPt;
        const prevTex = gateSignTex;
        const newTex = createGateSignTexture(
          maxAnisotropy,
          report.isFestivalOpen,
          report.culture.countryLabel,
          report.culture.traditionalEventName
        );
        boardMat.map = newTex;
        boardMat.needsUpdate = true;
        gateSignTex = newTex;
        const prevIdx = texturesToDispose.indexOf(prevTex);
        if (prevIdx >= 0) texturesToDispose.splice(prevIdx, 1);
        texturesToDispose.push(newTex);
        prevTex.dispose();
      }

      // 3. Switch Active Country Cultural 3D Structure + Tint Attire & Stage
      if (lastAppliedCultureId !== report.culture.id) {
        lastAppliedCultureId = report.culture.id;
        culturalStructures.forEach((grp, key) => {
          grp.visible = key === report.culture.structureType;
        });
        const palette = report.culture.robeColorPalette;
        people.forEach((p, idx) => {
          const hex = palette[idx % palette.length];
          p.human.torsoMat.color.setHex(hex);
          if (p.human.robeMat) p.human.robeMat.color.setHex(hex);
        });
      }

      primaryCultureMat.color.setHex(report.culture.primaryAccentHex);
      secondaryCultureMat.color.setHex(report.culture.secondaryAccentHex);
      emissiveLanternMat.emissive.setHex(report.culture.secondaryAccentHex);
      emissiveLanternMat.emissiveIntensity = report.firesAndLanternsOn ? 1.25 : 0.15;

      for (let b = 0; b < animatedBanners.length; b++) {
        animatedBanners[b].rotation.z = Math.sin(elapsedSec * 2.1 + b * 0.7) * 0.08;
      }
      for (let e = 0; e < animatedEmbers.length; e++) {
        const fl = 0.9 + Math.sin(elapsedSec * 12 + e) * 0.14;
        animatedEmbers[e].scale.set(1.25, 1.45 * fl, 1.25);
        animatedEmbers[e].visible = report.firesAndLanternsOn;
      }

      // 4. Campfires, Lodge Windows & Tent Lanterns Glow
      const firesActive = report.firesAndLanternsOn;
      lodgeWinMat.emissiveIntensity = firesActive || solarAltitudeDeg <= -3.5 ? 1.35 : 0.0;
      campfires.forEach((fire) => {
        fire.flameOuter.visible = firesActive;
        fire.flameInner.visible = firesActive;
        if (firesActive) {
          const flicker =
            0.85 +
            Math.sin(elapsedSec * 14 + fire.phase) * 0.18 +
            Math.cos(elapsedSec * 23 + fire.phase) * 0.1;
          fire.flameOuter.scale.set(0.95 + flicker * 0.12, flicker, 0.95 + flicker * 0.12);
          fire.flameInner.scale.set(0.9, flicker * 1.08, 0.9);
          if (fire.light) {
            fire.light.intensity = 2.6 * flicker;
          }
        } else if (fire.light) {
          fire.light.intensity = 0;
        }
      });

      tents.forEach((t, idx) => {
        const isNightTentGlow =
          firesActive && (report.awakeRatio < 0.9 || report.activePhaseId === 'pre_dawn_awakening');
        t.lanternMat.emissiveIntensity = isNightTentGlow
          ? 0.75 + Math.sin(elapsedSec * 2.5 + idx) * 0.15
          : 0.05;
      });

      // 5. Real Human Walking Speeds (1.24-1.52 m/s) & Authentic Behaviors
      const sunWorldAzRad = solarAzimuthDeg * DEG2RAD;
      const sunLookYaw = Math.atan2(Math.sin(sunWorldAzRad), -Math.cos(sunWorldAzRad));
      const yawAlpha = 1 - Math.exp(-6.5 * dt);

      const isNightVigil =
        report.activePhaseId === 'night_vigil' || report.activePhaseId === 'post_solstice_night';
      const isSolarRecordingPhase =
        report.activePhaseId === 'sunrise_capture' ||
        report.activePhaseId === 'solar_noon_capture' ||
        report.activePhaseId === 'sunset_capture' ||
        report.activePhaseId === 'pre_dawn_awakening';

      people.forEach((p, idx) => {
        const personAwake = idx / TOTAL_PEOPLE <= report.awakeRatio;
        const personRecording =
          idx / TOTAL_PEOPLE <= report.recordingRatio &&
          (isSolarRecordingPhase || solarAltitudeDeg > -3);

        if (!report.isFestivalOpen) {
          _targetPos.copy(idx < 8 && solarAltitudeDeg > 5 ? p.viewPos : p.exitPos);
        } else if (report.activePhaseId === 'closing_0600') {
          _targetPos.copy(p.exitPos);
        } else if (!personAwake) {
          _targetPos.copy(p.tentPos);
        } else if (isNightVigil) {
          _targetPos.copy(idx % 3 === 0 ? p.stagePos : p.ritualPos);
        } else if (isSolarRecordingPhase || p.role === 'photographer') {
          _targetPos.copy(p.viewPos);
        } else {
          _targetPos.copy(idx % 3 === 0 ? p.stagePos : idx % 3 === 1 ? p.viewPos : p.ritualPos);
        }

        _moveVec.subVectors(_targetPos, p.currentPos);
        const distToTarget = _moveVec.length();
        const isMoving = distToTarget > 0.18;

        if (isMoving) {
          const stepDist = Math.min(distToTarget, p.walkSpeedMps * dt);
          p.currentPos.addScaledVector(_moveVec, stepDist / distToTarget);
          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          p.currentYaw = lerpAngleShortest(p.currentYaw, targetYaw, yawAlpha);
          p.walkPhase += p.walkSpeedMps * dt * 3.85;
        }

        p.human.root.position.copy(p.currentPos);
        p.human.root.rotation.y = p.currentYaw;

        if (p.human.lanternMat) {
          p.human.lanternMat.emissiveIntensity = firesActive ? 1.4 : 0.08;
        }

        let behavior: HumanBehaviorMode = 'idle_talk';
        if (isMoving) {
          behavior = 'walk';
        } else if (personRecording) {
          behavior = 'record_camera';
          p.currentYaw = lerpAngleShortest(p.currentYaw, sunLookYaw, yawAlpha);
          p.human.root.rotation.y = p.currentYaw;
        } else if (isNightVigil && personAwake) {
          behavior = idx % 4 === 3 ? 'idle_talk' : 'dance_ritual';
          if (idx % 3 === 0) {
            const lookStage = Math.atan2(-18.5 - p.currentPos.x, -25.5 - p.currentPos.z);
            p.currentYaw = lerpAngleShortest(p.currentYaw, lookStage, yawAlpha);
          } else {
            const [fx, fz] = fireCoords[idx % fireCoords.length];
            const lookFire = Math.atan2(fx - p.currentPos.x, fz - p.currentPos.z);
            p.currentYaw = lerpAngleShortest(p.currentYaw, lookFire, yawAlpha);
          }
          p.human.root.rotation.y = p.currentYaw;
        } else if (!personAwake) {
          behavior = 'sit_rest';
        } else {
          behavior = idx % 2 === 0 ? 'observe_sun' : 'idle_talk';
          if (behavior === 'observe_sun') {
            p.currentYaw = lerpAngleShortest(p.currentYaw, sunLookYaw, yawAlpha);
            p.human.root.rotation.y = p.currentYaw;
          }
        }

        animateHyperRealisticHuman(p.human, {
          mode: behavior,
          elapsedSec,
          walkPhase: p.walkPhase,
          phaseOffset: p.phase,
        });

        if (p.human.phoneScreen) {
          p.human.phoneScreen.visible = personRecording && !isMoving;
        }
        if (p.human.flashBulb && p.human.flashMat) {
          if (personRecording && !isMoving && report.recordingRatio > 0.6) {
            p.flashCooldown -= dt;
            if (p.flashCooldown <= 0) {
              p.flashTimer = 0.18;
              p.flashCooldown = 1.6 + seededRand(idx * 17.3 + Math.floor(elapsedSec)) * 3.8;
            }
          }
          if (p.flashTimer > 0) {
            p.flashTimer = Math.max(0, p.flashTimer - dt);
            p.human.flashBulb.visible = true;
            p.human.flashMat.opacity = Math.min(1, p.flashTimer * 6);
          } else {
            p.human.flashBulb.visible = false;
            p.human.flashMat.opacity = 0;
          }
        }
      });
    },
    dispose: () => {
      humanPool.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
