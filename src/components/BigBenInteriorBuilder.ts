import * as THREE from 'three';
import { CivilClockTransitionProtocolState } from '../engine/solarEngine';
import {
  BigBenMechanicalState,
  evaluateBigBenRenovationState,
  evaluateTelao4RelogiosState,
} from '../services/bigBenChimeService';
import { BigBenQuadScreenRenderer } from './BigBenQuadScreenRenderer';

export type BigBenInteractiveKind =
  | 'clock_hands'
  | 'going_gear'
  | 'escapement_pendulum'
  | 'quarter_train'
  | 'hour_train'
  | 'maint_clutch'
  | 'penny_corrector'
  | 'bell';

export interface BigBenInteractiveMeta {
  kind: BigBenInteractiveKind;
  labelPt: string;
  bellId?: 0 | 1 | 2 | 3 | 4;
}

export interface BigBenWalkSample {
  x: number;
  floorY: number;
  z: number;
  floorLabel: string;
}

export interface BigBenInteriorHandle {
  group: THREE.Group;
  belfryCameraPos: THREE.Vector3;
  belfryCameraTarget: THREE.Vector3;
  clockRoomCameraPos: THREE.Vector3;
  clockRoomCameraTarget: THREE.Vector3;
  tvCameraPos: THREE.Vector3;
  tvCameraTarget: THREE.Vector3;
  getTvCameraPose: (outPos: THREE.Vector3, outTarget: THREE.Vector3, localCivilDate?: Date) => void;
  getQuadTvCameraPose: (outPos: THREE.Vector3, outTarget: THREE.Vector3, localCivilDate?: Date) => void;
  belfryWalkSpawn: THREE.Vector3;
  clockRoomWalkSpawn: THREE.Vector3;
  interactiveMeshes: THREE.Object3D[];
  pilotDialFace: THREE.Mesh;
  sampleInteriorWalk: (
    curX: number,
    curFloorY: number,
    curZ: number,
    targetX: number,
    targetZ: number
  ) => BigBenWalkSample;
  setHighlightedInteractive: (meta: BigBenInteractiveMeta | null) => void;
  setExplodedTarget: (factor: number) => void;
  getExplodedFactor: () => number;
  setBroadcastTexture: (tex: THREE.Texture | null) => void;
  setQuadBroadcastTexture: (tex: THREE.Texture | null) => void;
  update: (
    chimeState: BigBenMechanicalState,
    protocol: CivilClockTransitionProtocolState,
    localCivilDate: Date,
    solarAltitudeDeg: number,
    elapsedSec: number,
    deltaSec: number,
    postTransitionErrorMin?: number
  ) => void;
  dispose: () => void;
}

function createBronzeBellLathe(scaleRadius: number, scaleHeight: number): THREE.LatheGeometry {
  // Authentic church bell profile (normalized radius 1.0 at lip, height 1.0)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 1.0),
    new THREE.Vector2(0.32, 0.99),
    new THREE.Vector2(0.46, 0.94),
    new THREE.Vector2(0.51, 0.80),
    new THREE.Vector2(0.56, 0.58),
    new THREE.Vector2(0.64, 0.36),
    new THREE.Vector2(0.76, 0.18),
    new THREE.Vector2(0.95, 0.05),
    new THREE.Vector2(1.0, 0.01),
    new THREE.Vector2(0.92, 0.0),
    new THREE.Vector2(0.84, 0.07),
    new THREE.Vector2(0.68, 0.22),
    new THREE.Vector2(0.52, 0.45),
    new THREE.Vector2(0.42, 0.78),
    new THREE.Vector2(0.28, 0.92),
    new THREE.Vector2(0.01, 0.93),
  ].map((p) => new THREE.Vector2(p.x * scaleRadius, p.y * scaleHeight));
  return new THREE.LatheGeometry(pts, 36);
}

function createInteriorPilotDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.47;

  const bg = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
  bg.addColorStop(0, '#fffdf4');
  bg.addColorStop(0.75, '#fbf2d6');
  bg.addColorStop(1, '#e6cf95');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#c59b27';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.stroke();

  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = m % 5 === 0;
    const r0 = r * (isHour ? 0.78 : 0.82);
    const r1 = r * 0.86;
    ctx.strokeStyle = isHour ? '#0f172a' : '#475569';
    ctx.lineWidth = isHour ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    const tr = r * 0.65;
    ctx.fillText(romans[h], cx + Math.cos(a) * tr, cy + Math.sin(a) * tr);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildToothedBrassGear(
  radius: number,
  thickness: number,
  teeth: number,
  brassMat: THREE.Material,
  steelMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const grp = new THREE.Group();
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(radius * 0.88, radius * 0.09, 8, 28)),
    brassMat
  );
  grp.add(rim);

  const hub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, thickness * 1.4, 16)),
    steelMat
  );
  hub.rotation.x = Math.PI / 2;
  grp.add(hub);

  const spokeGeo = trackGeo(new THREE.BoxGeometry(radius * 1.72, radius * 0.08, thickness * 0.68));
  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(spokeGeo, brassMat);
    spoke.rotation.z = (s / 3) * Math.PI;
    grp.add(spoke);
  }

  const toothW = Math.max(0.025, (2 * Math.PI * radius) / (teeth * 2.2));
  const toothH = Math.max(0.04, radius * 0.13);
  const toothGeo = trackGeo(new THREE.BoxGeometry(toothW, toothH, thickness * 0.85));
  for (let t = 0; t < teeth; t++) {
    const ang = (t / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, brassMat);
    tooth.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
    tooth.rotation.z = ang - Math.PI / 2;
    grp.add(tooth);
  }
  return grp;
}

export function buildBigBenInteriorScene(lowPerfDevice = false): BigBenInteriorHandle {
  const group = new THREE.Group();
  group.name = 'bigBenInteriorGroup';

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
    texs.push(t);
    return t;
  };

  // Materials
  const limestoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc8b594, roughness: 0.88, metalness: 0.04, side: THREE.DoubleSide })
  );
  const darkStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6f6454, roughness: 0.9, metalness: 0.05 })
  );
  const oakTimberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82, metalness: 0.06 })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.72 })
  );
  const forgedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.34, metalness: 0.82 })
  );
  const victorianGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x164231, roughness: 0.45, metalness: 0.58 })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4a63a, roughness: 0.28, metalness: 0.88 })
  );
  const copperBronzeBellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c5a33, roughness: 0.38, metalness: 0.78 })
  );
  const quarterBellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8d693e, roughness: 0.35, metalness: 0.8 })
  );
  const hammerHeadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x92400e,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.85,
    })
  );
  const mainHammerHeadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.52,
      roughness: 0.25,
      metalness: 0.88,
    })
  );
  const maintLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  // =========================================================================
  // PART A: BELFRY — SALA DOS SINOS (Y = 0 .. 8.5m)
  // =========================================================================
  const belfryGrp = new THREE.Group();
  group.add(belfryGrp);

  // Belfry Floor split cleanly around the East Stairwell Shaft (X in [3.05, 5.15], Z in [-3.75, +4.95])
  const belfryFloorLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.35, 0.35, 10.6)),
    oakTimberMat
  );
  belfryFloorLeft.position.set(-1.125, -0.18, 0);
  belfryFloorLeft.receiveShadow = true;
  belfryGrp.add(belfryFloorLeft);

  const belfryFloorNorthCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.25, 0.35, 1.55)),
    oakTimberMat
  );
  belfryFloorNorthCap.position.set(4.175, -0.18, -4.525);
  belfryFloorNorthCap.receiveShadow = true;
  belfryGrp.add(belfryFloorNorthCap);

  // Brass & Iron Safety Guardrail along Belfry stairwell edge (leaving X=[4.08, 5.05] open at Z=-3.75 to descend!)
  const belfryRailWest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.95, 8.7)),
    darkIronMat
  );
  belfryRailWest.position.set(3.05, 0.48, 0.6);
  belfryGrp.add(belfryRailWest);
  const belfryTopHandrailWest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.06, 8.75)),
    brassMat
  );
  belfryTopHandrailWest.position.set(3.05, 0.98, 0.6);
  belfryGrp.add(belfryTopHandrailWest);
  const belfryRailNorthPartial = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.05, 0.95, 0.08)),
    darkIronMat
  );
  belfryRailNorthPartial.position.set(3.58, 0.48, -3.75);
  belfryGrp.add(belfryRailNorthPartial);

  // Limestone Wall Corner Piers + Louvre Acoustic Panels around 9.8m x 9.8m chamber
  const wallHalf = 5.1;
  [
    [-wallHalf, -wallHalf],
    [wallHalf, -wallHalf],
    [-wallHalf, wallHalf],
    [wallHalf, wallHalf],
  ].forEach(([px, pz]) => {
    const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 8.6, 1.4)), limestoneMat);
    pier.position.set(px, 4.3, pz);
    belfryGrp.add(pier);
  });

  // Lower stone parapet + upper cornice + angled timber acoustic louvres on all 4 sides
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
    const wallSide = new THREE.Group();
    wallSide.rotation.y = rotY;

    const dado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 1.35, 0.45)), limestoneMat);
    dado.position.set(0, 0.68, -wallHalf);
    wallSide.add(dado);

    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 1.6, 0.45)), limestoneMat);
    lintel.position.set(0, 7.8, -wallHalf);
    wallSide.add(lintel);

    const backing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.8, 5.8, 0.12)), darkStoneMat);
    backing.position.set(0, 4.2, -wallHalf - 0.16);
    wallSide.add(backing);

    for (let s = 0; s < 8; s++) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, 0.12, 0.55)), darkIronMat);
      slat.position.set(0, 1.85 + s * 0.68, -wallHalf + 0.04);
      slat.rotation.x = 0.48;
      wallSide.add(slat);
    }
    belfryGrp.add(wallSide);
  });

  // Ceiling Vault / Timber Beams
  const belfryCeiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.4, 11.4)), darkStoneMat);
  belfryCeiling.position.set(0, 8.7, 0);
  belfryGrp.add(belfryCeiling);

  // Steel Girder Frame supporting the 5 Bells at Y = 5.45m
  const girderHeights = [0.6, 5.45];
  girderHeights.forEach((gy) => {
    [-3.6, 0.45, 2.5].forEach((gx) => {
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.38, 8.8)), darkIronMat);
      beam.position.set(gx, gy, -0.3);
      belfryGrp.add(beam);
    });
    [-3.6, 0.2, 2.4].forEach((gz) => {
      const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.36, 0.28)), darkIronMat);
      cross.position.set(-0.4, gy, gz);
      belfryGrp.add(cross);
    });
  });

  // Steel vertical support columns of the Belfry Frame
  [
    [-3.6, -3.6],
    [-3.6, 2.4],
    [2.5, -3.6],
    [2.5, 2.4],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 5.45, 0.32)), darkIronMat);
    col.position.set(cx, 2.72, cz);
    belfryGrp.add(col);
  });

  // Interactive meshes collector & highlight registry for Modo Tocável
  const interactiveMeshes: THREE.Object3D[] = [];
  const tagInteractive = (obj: THREE.Object3D, meta: BigBenInteractiveMeta) => {
    obj.traverse((child) => {
      child.userData.bigBenInteractive = meta;
    });
    interactiveMeshes.push(obj);
  };

  // Warm museum spotlights illuminating all 5 bells & hammers cleanly
  const belfryKeyLight = new THREE.PointLight(0xffdfb0, 58, 22, 1.3);
  belfryKeyLight.position.set(3.2, 6.2, 4.0);
  belfryGrp.add(belfryKeyLight);

  const belfryFillLight = new THREE.PointLight(0xffe7c4, 42, 20, 1.35);
  belfryFillLight.position.set(-3.4, 5.5, 2.8);
  belfryGrp.add(belfryFillLight);

  const belfryBackLight = new THREE.PointLight(0xfde68a, 34, 18, 1.4);
  belfryBackLight.position.set(0.2, 5.8, -3.4);
  belfryGrp.add(belfryBackLight);

  // Bell Placements (carefully arranged so Camera at (4.25, 2.95, 5.35) sees EVERY hammer + Big Ben Main Hammer!)
  interface BellRig {
    bellMesh: THREE.Mesh;
    hammerPivot: THREE.Group;
    strikeRingMat: THREE.MeshBasicMaterial;
    strikeRing: THREE.Mesh;
    restRot: number;
    pullDir: number;
    pullWire: THREE.Mesh;
    wireBaseY: number;
  }

  const bellConfigs: Array<{
    x: number;
    y: number;
    z: number;
    rad: number;
    h: number;
    hammerYaw: number; // angle around bell where hammer strikes (from +Z toward +X)
    isMain: boolean;
  }> = [
    {
      x: -2.75,
      y: 2.35,
      z: 1.75,
      rad: 0.56,
      h: 1.02,
      hammerYaw: 0.90,
      isMain: false,
    },
    {
      x: -3.35,
      y: 2.60,
      z: -0.10,
      rad: 0.62,
      h: 1.12,
      hammerYaw: 0.92,
      isMain: false,
    },
    {
      x: -2.95,
      y: 2.88,
      z: -2.15,
      rad: 0.70,
      h: 1.24,
      hammerYaw: 0.68,
      isMain: false,
    },
    {
      x: -1.55,
      y: 3.05,
      z: -3.10,
      rad: 0.90,
      h: 1.55,
      hammerYaw: -0.45, // Clean open corridor left of Big Ben
      isMain: false,
    },
    {
      x: 1.45,
      y: 2.15,
      z: 0.10,
      rad: 1.36,
      h: 2.20,
      hammerYaw: 0.65, // Prominent front-right soundbow facing camera directly
      isMain: true,
    },
  ];

  const bellRigs: BellRig[] = [];

  bellConfigs.forEach((cfg) => {
    const bellUnit = new THREE.Group();
    bellUnit.position.set(cfg.x, cfg.y, cfg.z);

    // Suspension headstock & steel yoke up to Y = 5.45
    const hangerH = Math.max(0.4, 5.45 - (cfg.y + cfg.h));
    const yoke = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cfg.rad * 1.4, 0.36, cfg.rad * 0.55)),
      darkIronMat
    );
    yoke.position.y = cfg.h + 0.18;
    bellUnit.add(yoke);

    const dropRod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.08, hangerH, 10)),
      forgedSteelMat
    );
    dropRod.position.y = cfg.h + hangerH * 0.5 + 0.2;
    bellUnit.add(dropRod);

    // Cast Bronze Bell Body
    const bellGeo = trackGeo(createBronzeBellLathe(cfg.rad, cfg.h));
    const bellMesh = new THREE.Mesh(
      bellGeo,
      cfg.isMain ? copperBronzeBellMat : quarterBellMat
    );
    bellUnit.add(bellMesh);

    // Burnished Brass Soundbow Band + Famous 1859 Hairline Crack Detail on Big Ben
    if (cfg.isMain) {
      const crownBand = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(cfg.rad * 0.58, 0.035, 8, 32)),
        brassMat
      );
      crownBand.rotation.x = Math.PI / 2;
      crownBand.position.y = cfg.h * 0.54;
      bellUnit.add(crownBand);

      const crackLine = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.03, cfg.h * 0.34, 0.06)),
        darkIronMat
      );
      crackLine.position.set(-cfg.rad * 0.85, cfg.h * 0.18, cfg.rad * 0.38);
      crackLine.rotation.y = -1.1;
      crackLine.rotation.z = 0.22;
      bellUnit.add(crackLine);
    }

    // Acoustic Shockwave Ring around Soundbow
    const strikeRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: cfg.isMain ? 0xfbbf24 : 0x38bdf8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    const strikeRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(cfg.rad * 1.04, cfg.isMain ? 0.055 : 0.035, 8, 36)),
      strikeRingMat
    );
    strikeRing.rotation.x = Math.PI / 2;
    strikeRing.position.y = 0.08;
    bellUnit.add(strikeRing);

    // Articulated Hammer Assembly oriented by cfg.hammerYaw so ALL hammers face camera clearly
    const hammerMount = new THREE.Group();
    hammerMount.rotation.y = cfg.hammerYaw;

    // Bracket bolted to lower girder frame outside bell lip
    const bracketDist = cfg.rad + (cfg.isMain ? 0.56 : 0.40);
    const bracketPost = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.72, 0.14)),
      darkIronMat
    );
    bracketPost.position.set(0, -0.35, bracketDist);
    hammerMount.add(bracketPost);

    // Hammer Pivot (rotates on local X: positive pulls back away from bell, 0 = hits soundbow!)
    const hammerPivot = new THREE.Group();
    hammerPivot.position.set(0, -0.18, bracketDist);

    const armLen = cfg.isMain ? 0.76 : 0.54;
    const arm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cfg.isMain ? 0.11 : 0.075, armLen, cfg.isMain ? 0.11 : 0.075)),
      forgedSteelMat
    );
    arm.position.set(0, armLen * 0.5, -0.18);
    arm.rotation.x = 0.42;
    hammerPivot.add(arm);

    const head = new THREE.Mesh(
      trackGeo(
        cfg.isMain
          ? new THREE.CylinderGeometry(0.16, 0.20, 0.42, 16)
          : new THREE.CylinderGeometry(0.10, 0.13, 0.28, 14)
      ),
      cfg.isMain ? mainHammerHeadMat : hammerHeadMat
    );
    head.rotation.x = Math.PI / 2 - 0.15;
    head.position.set(0, armLen - 0.16, -(bracketDist - cfg.rad) + 0.08);
    hammerPivot.add(head);

    // Tail Counterweight Arm & Pull Wire Collar
    const tail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.46)),
      forgedSteelMat
    );
    tail.position.set(0, 0, 0.22);
    hammerPivot.add(tail);

    const counterWeight = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(cfg.isMain ? 0.16 : 0.10, 12, 12)),
      brassMat
    );
    counterWeight.position.set(0, 0, 0.45);
    hammerPivot.add(counterWeight);

    hammerMount.add(hammerPivot);

    // Pull Wire dropping straight through Belfry floor into Clock Room below
    const wireLen = cfg.y + 8.6;
    const pullWire = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.018, wireLen, 6)),
      brassMat
    );
    pullWire.position.set(0, -0.18 - wireLen * 0.5, bracketDist + 0.32);
    hammerMount.add(pullWire);

    bellUnit.add(hammerMount);
    belfryGrp.add(bellUnit);

    const bellIndex = bellRigs.length as 0 | 1 | 2 | 3 | 4;
    const bellMeta: BigBenInteractiveMeta = {
      kind: 'bell',
      bellId: bellIndex,
      labelPt: cfg.isMain
        ? 'Sino Principal Big Ben (Clique para Tocar)'
        : `Sino Westminster Q${bellIndex + 1} (Clique para Tocar)`,
    };
    tagInteractive(bellMesh, bellMeta);
    tagInteractive(hammerPivot, bellMeta);

    bellRigs.push({
      bellMesh,
      hammerPivot,
      strikeRingMat,
      strikeRing,
      restRot: 0,
      pullDir: 1,
      pullWire,
      wireBaseY: pullWire.position.y,
    });
  });

  // Interior Renovation Scaffolding (Belfry & Clock Room) + Workers ("Funcionários")
  const intScaffSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.42 })
  );
  const intScaffPlankMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.85 })
  );
  const intWorkerVestMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 })
  );
  const intWorkerPantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.75 })
  );
  const intWorkerHelmetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.35 })
  );
  const intWorkerSkinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.72 })
  );

  const belfryScaffoldGrp = new THREE.Group();
  belfryScaffoldGrp.visible = false;
  belfryGrp.add(belfryScaffoldGrp);
  [
    [-4.35, -4.35],
    [2.85, -4.35],
    [-4.35, 3.85],
    [2.85, 3.85],
    [-4.35, 0],
    [0, -4.35],
  ].forEach(([sx, sz]) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 7.6, 8)), intScaffSteelMat);
    pole.position.set(sx, 3.8, sz);
    belfryScaffoldGrp.add(pole);
  });
  [2.2, 4.8].forEach((py) => {
    const catwalkL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.08, 8.2)), intScaffPlankMat);
    catwalkL.position.set(-4.05, py, -0.2);
    belfryScaffoldGrp.add(catwalkL);
    const catwalkN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.08, 0.75)), intScaffPlankMat);
    catwalkN.position.set(-0.75, py, -4.05);
    belfryScaffoldGrp.add(catwalkN);
  });

  const buildInteriorWorker = (x: number, y: number, z: number, yaw: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = yaw;
    const legs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.74, 0.22)), intWorkerPantsMat);
    legs.position.y = 0.37;
    wg.add(legs);
    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.64, 0.26)), intWorkerVestMat);
    torso.position.y = 1.06;
    wg.add(torso);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 10)), intWorkerSkinMat);
    head.position.y = 1.54;
    wg.add(head);
    const helmet = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      intWorkerHelmetMat
    );
    helmet.position.y = 1.59;
    wg.add(helmet);
    return wg;
  };

  const belfryWorkersGrp = new THREE.Group();
  belfryWorkersGrp.visible = false;
  belfryWorkersGrp.add(buildInteriorWorker(-3.95, 2.24, 1.4, Math.PI / 2));
  belfryWorkersGrp.add(buildInteriorWorker(-1.4, 0.0, 2.9, Math.PI));
  belfryWorkersGrp.add(buildInteriorWorker(1.8, 0.0, -2.8, 0));
  belfryGrp.add(belfryWorkersGrp);

  // =========================================================================
  // PART A2: VICTORIAN TWO-FLIGHT STAIRCASE & WEIGHT SHAFT (Y = 0 .. -12m)
  // Connects Sala dos Sinos (Y = 0) <-> Mezzanine (Y = -6.0) <-> Sala do Relógio (Y = -12.0)
  // =========================================================================
  const stairwellGrp = new THREE.Group();
  group.add(stairwellGrp);

  // Enclosed Limestone Perimeter Walls around Intermediate Shaft (Y = -6.3 .. -0.3)
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
    const wSide = new THREE.Group();
    wSide.rotation.y = rotY;
    const midWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.2, 6.1, 0.35)), limestoneMat);
    midWall.position.set(0, -3.2, -5.5);
    wSide.add(midWall);
    stairwellGrp.add(wSide);
  });

  // Warm Stairwell Sconce Lighting
  const stairMidLight = new THREE.PointLight(0xffdfb0, 48, 18, 1.3);
  stairMidLight.position.set(4.1, -4.4, 3.6);
  stairwellGrp.add(stairMidLight);

  const stairLowerLight = new THREE.PointLight(0xffdfb0, 42, 16, 1.3);
  stairLowerLight.position.set(3.8, -8.8, -1.2);
  stairwellGrp.add(stairLowerLight);

  const stairMidLamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 10, 10)), brassMat);
  stairMidLamp.position.set(5.18, -4.1, 3.9);
  stairwellGrp.add(stairMidLamp);

  // Intermediate Mezzanine Landing (Y = -6.00m, X in [3.05, 5.15], Z in [+2.65, +5.10])
  const mezzLanding = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.15, 0.28, 2.50)),
    oakTimberMat
  );
  mezzLanding.position.set(4.12, -6.14, 3.90);
  stairwellGrp.add(mezzLanding);

  const mezzRailWest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.96, 2.50)),
    darkIronMat
  );
  mezzRailWest.position.set(3.06, -5.52, 3.90);
  stairwellGrp.add(mezzRailWest);

  const mezzHandrailWest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.06, 2.52)),
    brassMat
  );
  mezzHandrailWest.position.set(3.06, -5.02, 3.90);
  stairwellGrp.add(mezzHandrailWest);

  // Helper to build a Victorian step flight with tilted stringers and brass handrails
  const buildStairFlight = (
    laneX: number,
    zStart: number,
    yStart: number,
    zEnd: number,
    yEnd: number,
    stepsCount: number
  ) => {
    const treadGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.08, 0.28));
    const riserGeo = trackGeo(new THREE.BoxGeometry(0.88, 0.24, 0.04));
    for (let s = 0; s < stepsCount; s++) {
      const t = (s + 0.5) / stepsCount;
      const stepTopY = yStart + (yEnd - yStart) * ((s + 1) / stepsCount);
      const stepZ = zStart + (zEnd - zStart) * t;

      const tread = new THREE.Mesh(treadGeo, oakTimberMat);
      tread.position.set(laneX, stepTopY - 0.04, stepZ);
      stairwellGrp.add(tread);

      const riser = new THREE.Mesh(riserGeo, darkIronMat);
      riser.position.set(laneX, stepTopY - 0.14, stepZ - Math.sign(zEnd - zStart) * 0.11);
      stairwellGrp.add(riser);
    }

    const dz = zEnd - zStart;
    const dy = yEnd - yStart;
    const slopeLen = Math.hypot(dz, dy);
    const pitchAngle = Math.atan2(-dy, dz);
    const midZ = (zStart + zEnd) * 0.5;
    const midY = (yStart + yEnd) * 0.5;

    [-0.48, 0.48].forEach((sideDx) => {
      const stringer = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.22, slopeLen)),
        darkIronMat
      );
      stringer.position.set(laneX + sideDx, midY - 0.18, midZ);
      stringer.rotation.x = pitchAngle;
      stairwellGrp.add(stringer);

      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.06, slopeLen)),
        brassMat
      );
      rail.position.set(laneX + sideDx, midY + 0.88, midZ);
      rail.rotation.x = pitchAngle;
      stairwellGrp.add(rail);

      for (let p = 0; p <= 4; p++) {
        const pt = p / 4;
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 6)),
          darkIronMat
        );
        post.position.set(
          laneX + sideDx,
          yStart + dy * pt + 0.44,
          zStart + dz * pt
        );
        stairwellGrp.add(post);
      }
    });
  };

  // Flight 1: Belfry (X=4.60, Z=-3.65, Y=0.0) -> Mezzanine (Z=+2.65, Y=-6.0)
  buildStairFlight(4.60, -3.65, 0.0, 2.65, -6.0, 24);
  // Flight 2: Mezzanine (X=3.58, Z=+2.65, Y=-6.0) -> Clock Room (Z=-3.65, Y=-12.0)
  buildStairFlight(3.58, 2.65, -6.0, -3.65, -12.0, 24);

  // Decorative Heavy Cast-Iron Clock Weights hanging inside the shaft west of the stairs
  [-0.5, 0.5].forEach((wz, idx) => {
    const cable = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 11.4, 6)),
      forgedSteelMat
    );
    cable.position.set(2.35, -5.8, wz);
    stairwellGrp.add(cable);

    const weightCylinder = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.95, 14)),
      darkIronMat
    );
    weightCylinder.position.set(2.35, idx === 0 ? -4.2 : -7.6, wz);
    stairwellGrp.add(weightCylinder);
  });

  // =========================================================================
  // PART B: CLOCK ROOM — SALA DO RELÓGIO (Y = -12.2 .. -6.2m)
  // =========================================================================
  const clockRoomGrp = new THREE.Group();
  clockRoomGrp.position.set(0, -12.0, 0);
  group.add(clockRoomGrp);

  const crFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.35, 11.4)), oakTimberMat);
  crFloor.position.set(0, -0.18, 0);
  clockRoomGrp.add(crFloor);

  // Clock Room Ceiling split around Stairwell Shaft matching Belfry opening
  const crCeilingLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.35, 0.35, 10.6)),
    darkStoneMat
  );
  crCeilingLeft.position.set(-1.125, 5.7, 0);
  clockRoomGrp.add(crCeilingLeft);

  const crCeilingNorthCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.25, 0.35, 1.55)),
    darkStoneMat
  );
  crCeilingNorthCap.position.set(4.175, 5.7, -4.525);
  clockRoomGrp.add(crCeilingNorthCap);

  // Warm stone perimeter walls + observation iron railing
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
    const wSide = new THREE.Group();
    wSide.rotation.y = rotY;
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.2, 5.8, 0.35)), limestoneMat);
    wall.position.set(0, 2.8, -5.5);
    wSide.add(wall);
    const sconce = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 10)), maintLampMat);
    // Keep West wall sconce (facing +X where 100" TV is mounted) higher so it clears the screen
    sconce.position.set(0, Math.abs(rotY - Math.PI / 2) < 0.01 ? 4.35 : 3.6, -5.25);
    wSide.add(sconce);
    clockRoomGrp.add(wSide);
  });

  // 100-Inch Borderless Broadcast Monitor (2.214m x 1.245m, 0 Borders) centered on West wall opposite Staircase
  // Shows live NW rooftop camera aimed at London Eye graded by the simulation era/year
  const tvFallbackData = new Uint8Array([15, 23, 42, 255]);
  const tvFallbackTex = trackTex(new THREE.DataTexture(tvFallbackData, 1, 1, THREE.RGBAFormat));
  tvFallbackTex.needsUpdate = true;

  const tvScreenMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: tvFallbackTex },
        uYear: { value: 2026 },
        uTime: { value: 0 },
        uHasSignal: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTex;
        uniform float uYear;
        uniform float uTime;
        uniform float uHasSignal;
        varying vec2 vUv;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        void main() {
          if (uHasSignal < 0.5) {
            float bar = smoothstep(0.45, 0.5, sin(vUv.x * 32.0 + uTime * 2.0) * 0.5 + 0.5);
            gl_FragColor = vec4(mix(vec3(0.03, 0.05, 0.09), vec3(0.08, 0.14, 0.24), bar * 0.35), 1.0);
            return;
          }

          vec2 uv = vUv;
          vec3 col;

          if (uYear < 1936.0) {
            // Pre-TV / Experimental 30-180 line kinescope: coarse raster, sepia-BW, grain & flicker
            vec2 qUv = floor(uv * vec2(150.0, 112.0)) / vec2(150.0, 112.0);
            vec3 raw = texture2D(uTex, qUv).rgb;
            float lum = dot(raw, vec3(0.299, 0.587, 0.114));
            lum = pow(clamp(lum * 1.08, 0.0, 1.0), 1.25);
            float grain = (hash12(qUv * 310.0 + fract(uTime * 17.0)) - 0.5) * 0.20;
            float line = 0.86 + 0.14 * sin(uv.y * 240.0);
            float vig = 1.0 - 0.55 * dot(uv - 0.5, uv - 0.5);
            float flick = 0.92 + 0.08 * sin(uTime * 24.0);
            col = vec3(0.95, 0.89, 0.76) * clamp((lum + grain) * line * vig * flick, 0.0, 1.0);
          } else if (uYear < 1967.0) {
            // 1936-1966: 405-line BBC Monochrome CRT (crisp B&W phosphor + scanlines)
            vec2 qUv = floor(uv * vec2(320.0, 240.0)) / vec2(320.0, 240.0);
            vec3 raw = texture2D(uTex, qUv).rgb;
            float lum = dot(raw, vec3(0.299, 0.587, 0.114));
            float grain = (hash12(uv * 420.0 + fract(uTime * 19.0)) - 0.5) * 0.08;
            float scan = 0.89 + 0.11 * sin(uv.y * 520.0);
            float vig = 1.0 - 0.36 * dot(uv - 0.5, uv - 0.5);
            col = vec3(0.93, 0.95, 0.98) * clamp((lum + grain) * scan * vig, 0.0, 1.0);
          } else if (uYear < 1982.0) {
            // 1967-1981: Early PAL 625-line Color (warm vintage CRT, soft chroma bleed & scanlines)
            vec2 qUv = floor(uv * vec2(460.0, 320.0)) / vec2(460.0, 320.0);
            vec3 rawL = texture2D(uTex, qUv - vec2(0.0028, 0.0)).rgb;
            vec3 rawC = texture2D(uTex, qUv).rgb;
            vec3 rawR = texture2D(uTex, qUv + vec2(0.0028, 0.0)).rgb;
            vec3 pal = vec3(rawR.r * 0.5 + rawC.r * 0.5, rawC.g, rawL.b * 0.5 + rawC.b * 0.5);
            float luma = dot(pal, vec3(0.299, 0.587, 0.114));
            col = mix(vec3(luma), pal, 0.80) * vec3(1.03, 0.98, 0.93);
            col *= 0.93 + 0.07 * sin(uv.y * 625.0);
          } else if (uYear < 2000.0) {
            // 1982-1999: Analog Broadcast / Betacam-VHS PAL (subtle chroma shift & tape grain)
            vec3 rawC = texture2D(uTex, uv).rgb;
            float rShift = texture2D(uTex, uv + vec2(0.0018, 0.0)).r;
            float bShift = texture2D(uTex, uv - vec2(0.0018, 0.0)).b;
            col = vec3(mix(rawC.r, rShift, 0.55), rawC.g, mix(rawC.b, bShift, 0.55));
            float noise = (hash12(uv * 540.0 + fract(uTime * 13.0)) - 0.5) * 0.04;
            col = clamp(col + noise, 0.0, 1.0) * (0.96 + 0.04 * sin(uv.y * 780.0));
          } else if (uYear < 2012.0) {
            // 2000-2011: Early Digital SD/HDTV (clean color, crisp contrast)
            vec2 qUv = floor(uv * vec2(960.0, 540.0)) / vec2(960.0, 540.0);
            col = texture2D(uTex, qUv).rgb;
          } else {
            // 2012+: Modern Full HD / 4K Broadcast LED Wall (zero borders, native clarity)
            col = texture2D(uTex, uv).rgb;
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
      toneMapped: false,
    })
  );

  // Exact 100-inch diagonal (16:9) = 2.214m x 1.245m, 0 borders
  // Pre-31/10/2021: center on West wall (z=0); From 31/10/2021+: swaps to right side (z=-3.45)
  const tvScreenMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.214, 1.245)),
    tvScreenMat
  );
  tvScreenMesh.position.set(-5.30, 2.72, 0.0);
  tvScreenMesh.rotation.y = Math.PI / 2;
  clockRoomGrp.add(tvScreenMesh);

  // =========================================================================
  // TELÃO DOS 4 RELÓGIOS (4,00 m × 2,25 m · 16:9 · AMOLED / Super AMOLED 4K / Dynamic AMOLED 2X 8K)
  // 26/12/2010–29/12/2010: Instalação móvel c/ rodas à direita + tomada improvisada no chão atrás
  // 21/08/2017 17:00 – 31/10/2021 05:00: Desligado, levado por elevador e guardado
  // 31/10/2021 05:00 – 17:00+: Reinstalado fixo na parede no centro (troca c/ Telão 100") em 8K Adaptativo
  // =========================================================================
  const quadRenderer = new BigBenQuadScreenRenderer(lowPerfDevice);
  const quadScreenMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: quadRenderer.texture },
        uLiveTex: { value: quadRenderer.texture },
        uHasLiveSignal: { value: 0.0 },
        uTier: { value: 0 }, // 0=HD 720p, 1=FHD 1080p, 2=4K Super AMOLED, 3=8K Dynamic AMOLED 2X
        uPoweredOn: { value: 1 },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTex;
        uniform sampler2D uLiveTex;
        uniform float uHasLiveSignal;
        uniform float uTier;
        uniform float uPoweredOn;
        uniform float uTime;
        varying vec2 vUv;

        void main() {
          if (uPoweredOn < 0.5) {
            // Unpowered AMOLED deep glass reflection (calibration screen or dark glass)
            vec3 offCol = texture2D(uTex, vUv).rgb * 0.85;
            float sheen = 0.03 * smoothstep(0.0, 1.0, vUv.x * 0.7 + vUv.y * 0.5);
            gl_FragColor = vec4(offCol + vec3(0.015, 0.022, 0.035) + sheen, 1.0);
            return;
          }

          vec3 col;
          if (uHasLiveSignal > 0.5) {
            if (uTier < 0.5) {
              vec2 qUv = floor(vUv * vec2(640.0, 360.0)) / vec2(640.0, 360.0);
              col = texture2D(uLiveTex, qUv).rgb;
              float subpix = 0.96 + 0.04 * sin(vUv.x * 960.0) * sin(vUv.y * 540.0);
              col = pow(clamp(col, 0.0, 1.0), vec3(1.05)) * subpix;
            } else if (uTier < 1.5) {
              col = pow(clamp(texture2D(uLiveTex, vUv).rgb, 0.0, 1.0), vec3(1.02));
            } else if (uTier < 2.5) {
              col = clamp((texture2D(uLiveTex, vUv).rgb - 0.5) * 1.08 + 0.5, 0.0, 1.0);
            } else {
              col = clamp((texture2D(uLiveTex, vUv).rgb - 0.5) * 1.12 + 0.5, 0.0, 1.0);
            }
            vec4 hud = texture2D(uTex, vUv);
            col = mix(col, hud.rgb, hud.a);
          } else {
            if (uTier < 0.5) {
              vec2 qUv = floor(vUv * vec2(640.0, 360.0)) / vec2(640.0, 360.0);
              col = texture2D(uTex, qUv).rgb;
              float subpix = 0.96 + 0.04 * sin(vUv.x * 960.0) * sin(vUv.y * 540.0);
              col = pow(clamp(col, 0.0, 1.0), vec3(1.06)) * subpix;
            } else if (uTier < 1.5) {
              col = pow(clamp(texture2D(uTex, vUv).rgb, 0.0, 1.0), vec3(1.03));
            } else if (uTier < 2.5) {
              col = clamp((texture2D(uTex, vUv).rgb - 0.5) * 1.08 + 0.5, 0.0, 1.0);
            } else {
              col = clamp((texture2D(uTex, vUv).rgb - 0.5) * 1.12 + 0.5, 0.0, 1.0);
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      toneMapped: false,
    })
  );

  const standSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.78 })
  );
  const wheelRubberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.12 })
  );
  const chassisDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.34, metalness: 0.68 })
  );
  const outletBoxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.48, metalness: 0.25 })
  );
  const cordMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.75, metalness: 0.15 })
  );
  const outletLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.0,
      roughness: 0.3,
    })
  );

  // (A) Mobile Wheeled Version (26/12/2010 – 21/08/2017): Right side of 100" TV (z = -3.22, x = -4.85)
  const telao4MobileGrp = new THREE.Group();
  telao4MobileGrp.position.set(-4.85, 0.0, -3.22);
  telao4MobileGrp.visible = false;
  clockRoomGrp.add(telao4MobileGrp);

  // 1st piece arriving on 26/12/2010 03:00: 4 Heavy Caster Wheels + Bottom Frame
  const telao4WheelsGrp = new THREE.Group();
  const casterPlateGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.14));
  const casterForkGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.09, 0.08));
  const casterTireGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.048, 16));
  const wheelPosList: Array<[number, number]> = [
    [-0.22, -1.62],
    [0.22, -1.62],
    [-0.22, 1.62],
    [0.22, 1.62],
  ];
  wheelPosList.forEach(([wx, wz]) => {
    const caster = new THREE.Group();
    caster.position.set(wx, 0, wz);
    const tire = new THREE.Mesh(casterTireGeo, wheelRubberMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.y = 0.065;
    caster.add(tire);
    const fork = new THREE.Mesh(casterForkGeo, forgedSteelMat);
    fork.position.y = 0.11;
    caster.add(fork);
    const plate = new THREE.Mesh(casterPlateGeo, standSteelMat);
    plate.position.y = 0.165;
    caster.add(plate);
    telao4WheelsGrp.add(caster);
  });
  // Horizontal steel sled rails connecting the 4 wheels
  [-1.62, 1.62].forEach((cz) => {
    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.60, 0.06, 0.10)), standSteelMat);
    foot.position.set(0, 0.20, cz);
    telao4WheelsGrp.add(foot);
  });
  const baseSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.08, 3.36)), standSteelMat);
  baseSpine.position.set(-0.04, 0.21, 0);
  telao4WheelsGrp.add(baseSpine);
  telao4MobileGrp.add(telao4WheelsGrp);

  // 2nd stage: Vertical Steel Truss Uprights & VESA Crossbar
  const telao4StandGrp = new THREE.Group();
  [-1.25, 1.25].forEach((uz) => {
    const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 2.75, 0.09)), standSteelMat);
    col.position.set(-0.04, 1.60, uz);
    telao4StandGrp.add(col);
  });
  const crossUpper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.10, 2.72)), standSteelMat);
  crossUpper.position.set(-0.02, 2.85, 0);
  telao4StandGrp.add(crossUpper);
  const crossLower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.10, 2.72)), standSteelMat);
  crossLower.position.set(-0.02, 1.85, 0);
  telao4StandGrp.add(crossLower);
  telao4MobileGrp.add(telao4StandGrp);

  // 3rd stage: 4.00m x 2.25m Mobile AMOLED Panel & Rear Housing
  const telao4MobilePanelGrp = new THREE.Group();
  telao4MobilePanelGrp.position.set(0.04, 2.38, 0);
  const mobileChassis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.05, 2.27, 4.02)),
    chassisDarkMat
  );
  mobileChassis.position.set(-0.028, 0, 0);
  telao4MobilePanelGrp.add(mobileChassis);
  const quadScreenMeshMobile = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.0, 2.25)),
    quadScreenMat
  );
  quadScreenMeshMobile.rotation.y = Math.PI / 2;
  quadScreenMeshMobile.position.set(0.002, 0, 0);
  telao4MobilePanelGrp.add(quadScreenMeshMobile);
  telao4MobileGrp.add(telao4MobilePanelGrp);

  // 4th stage: Improvised Power Outlet on the Floor Behind Mobile Stand + Trailing Power Cable
  const telao4FloorOutletGrp = new THREE.Group();
  const outletBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.09, 0.28)), outletBoxMat);
  outletBody.position.set(-0.34, 0.045, 0.0);
  telao4FloorOutletGrp.add(outletBody);
  const outletPlug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.07, 0.08)), wheelRubberMat);
  outletPlug.position.set(-0.34, 0.11, 0.0);
  telao4FloorOutletGrp.add(outletPlug);
  const outletLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), outletLedMat);
  outletLed.position.set(-0.24, 0.08, 0.08);
  telao4FloorOutletGrp.add(outletLed);
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.12, 0.0),
    new THREE.Vector3(-0.24, 0.04, -0.18),
    new THREE.Vector3(-0.14, 0.18, -0.15),
    new THREE.Vector3(-0.06, 1.35, -0.05),
    new THREE.Vector3(-0.02, 2.15, 0.0),
  ]);
  const cordMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(cordCurve, 18, 0.014, 6, false)),
    cordMat
  );
  telao4FloorOutletGrp.add(cordMesh);
  telao4MobileGrp.add(telao4FloorOutletGrp);

  // (B) Wall-Mounted Fixed Version (31/10/2021 05:00+): Centered on West wall (z = 0.0), swapped with 100" TV
  const telao4WallGrp = new THREE.Group();
  telao4WallGrp.position.set(-5.25, 2.62, 0.0);
  telao4WallGrp.visible = false;
  clockRoomGrp.add(telao4WallGrp);

  const telao4WallBracketsGrp = new THREE.Group();
  [-1.25, 1.25].forEach((bz) => {
    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.45, 0.16)), standSteelMat);
    plate.position.set(-0.05, 0, bz);
    telao4WallBracketsGrp.add(plate);
  });
  const wallRailTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.09, 2.9)), standSteelMat);
  wallRailTop.position.set(-0.03, 0.55, 0);
  telao4WallBracketsGrp.add(wallRailTop);
  const wallRailBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.09, 2.9)), standSteelMat);
  wallRailBot.position.set(-0.03, -0.55, 0);
  telao4WallBracketsGrp.add(wallRailBot);
  telao4WallGrp.add(telao4WallBracketsGrp);

  const telao4WallPanelGrp = new THREE.Group();
  const wallChassis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 2.27, 4.02)),
    chassisDarkMat
  );
  wallChassis.position.set(-0.022, 0, 0);
  telao4WallPanelGrp.add(wallChassis);
  const quadScreenMeshWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.0, 2.25)),
    quadScreenMat
  );
  quadScreenMeshWall.rotation.y = Math.PI / 2;
  quadScreenMeshWall.position.set(0.002, 0, 0);
  telao4WallPanelGrp.add(quadScreenMeshWall);
  telao4WallGrp.add(telao4WallPanelGrp);

  // Clock Room Warm Lighting
  const crKeyLight = new THREE.PointLight(0xffdfb0, 62, 24, 1.3);
  crKeyLight.position.set(3.2, 4.4, 4.2);
  clockRoomGrp.add(crKeyLight);

  const crFillLight = new THREE.PointLight(0xffe7c4, 38, 22, 1.35);
  crFillLight.position.set(-3.6, 4.0, 2.5);
  clockRoomGrp.add(crFillLight);

  // Historic Cast-Iron Flatbed Frame (4.9m wide x 1.7m deep, standing at Y = 1.65m)
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0, 1.65, 0);
  clockRoomGrp.add(frameGroup);

  // 4 Corner & 2 Mid Cast-Iron Legs
  [
    [-2.3, -0.75],
    [0, -0.75],
    [2.3, -0.75],
    [-2.3, 0.75],
    [0, 0.75],
    [2.3, 0.75],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.65, 0.18)), victorianGreenMat);
    leg.position.set(lx, -0.82, lz);
    frameGroup.add(leg);
  });

  // Flatbed Rails (Front, Back, Crossbeams)
  [-0.75, 0.75].forEach((rz) => {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.95, 0.24, 0.18)), victorianGreenMat);
    rail.position.set(0, 0, rz);
    frameGroup.add(rail);
  });
  [-2.35, -0.85, 0.85, 2.35].forEach((rx) => {
    const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.22, 1.68)), victorianGreenMat);
    cross.position.set(rx, 0, 0);
    frameGroup.add(cross);
  });

  // 1. CENTER: GOING TRAIN + GRAVITY ESCAPEMENT + 4-METER PENDULUM + 4-DIAL BEVEL DRIVE
  const goingMainGear = buildToothedBrassGear(0.62, 0.14, 32, brassMat, forgedSteelMat, trackGeo);
  goingMainGear.position.set(0, 0.56, 0.18);
  frameGroup.add(goingMainGear);

  const goingSecGear = buildToothedBrassGear(0.38, 0.11, 22, brassMat, forgedSteelMat, trackGeo);
  goingSecGear.position.set(0.45, 0.88, -0.12);
  frameGroup.add(goingSecGear);

  // Meshed Intermediate Transfer Pinion bridging center going wheel to dial shaft drive
  const goingTransferPinion = buildToothedBrassGear(0.24, 0.10, 14, brassMat, forgedSteelMat, trackGeo);
  goingTransferPinion.position.set(-0.46, 0.92, -0.06);
  frameGroup.add(goingTransferPinion);

  // Double Three-Legged Gravity Escapement Star Wheels
  const escapementWheel = new THREE.Group();
  escapementWheel.position.set(0, 1.48, 0.35);
  for (let arm = 0; arm < 3; arm++) {
    const legMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.64, 0.04)), brassMat);
    legMesh.rotation.z = (arm / 3) * Math.PI * 2;
    legMesh.position.set(
      Math.sin(legMesh.rotation.z) * -0.18,
      Math.cos(legMesh.rotation.z) * 0.18,
      0
    );
    escapementWheel.add(legMesh);
  }
  const escHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 14)), forgedSteelMat);
  escHub.rotation.x = Math.PI / 2;
  escapementWheel.add(escHub);
  frameGroup.add(escapementWheel);

  // Vertical Dial Drive Shaft -> Overhead 4-Way Bevel Distribution Box (North/South/East/West Faces)
  const dialShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 3.6, 12)),
    forgedSteelMat
  );
  dialShaft.position.set(0, 2.2, -0.2);
  frameGroup.add(dialShaft);

  const bevelCrownGear = buildToothedBrassGear(0.28, 0.08, 16, brassMat, forgedSteelMat, trackGeo);
  bevelCrownGear.rotation.x = Math.PI / 2;
  bevelCrownGear.position.set(0, 3.38, -0.2);
  frameGroup.add(bevelCrownGear);

  const bevelBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.42)), victorianGreenMat);
  bevelBox.position.set(0, 3.7, -0.2);
  frameGroup.add(bevelBox);

  [0, Math.PI / 2].forEach((ry) => {
    const faceRod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 10.6, 8)),
      forgedSteelMat
    );
    faceRod.rotation.z = Math.PI / 2;
    faceRod.rotation.y = ry;
    faceRod.position.set(0, 3.7, -0.2);
    frameGroup.add(faceRod);
  });

  // 4-Meter Pendulum Pit & Swinging Bob + Regulating Old-Penny Collar
  const pendulumPitRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.85, 0.06, 8, 28)),
    darkIronMat
  );
  pendulumPitRim.rotation.x = Math.PI / 2;
  pendulumPitRim.position.set(0, -1.62, -0.25);
  frameGroup.add(pendulumPitRim);

  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, 1.55, -0.25);
  const pendRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 3.4, 10)),
    forgedSteelMat
  );
  pendRod.position.y = -1.7;
  pendulumPivot.add(pendRod);

  const pendBob = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.62, 24)),
    darkIronMat
  );
  pendBob.position.y = -3.35;
  pendulumPivot.add(pendBob);

  // Stack of old British penny coins on the regulator collar (highlights when post-transition drift needs fixing)
  const pennyTrayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4a63a, roughness: 0.28, metalness: 0.88 })
  );
  const pennyTray = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 18)),
    pennyTrayMat
  );
  pennyTray.position.y = -2.85;
  pendulumPivot.add(pennyTray);
  frameGroup.add(pendulumPivot);

  // 2. LEFT SIDE: QUARTER CHIME TRAIN (Westminster Chimes) + FLY FAN + 4 CAM LEVERS
  const quarterGreatWheel = buildToothedBrassGear(0.76, 0.16, 36, brassMat, forgedSteelMat, trackGeo);
  quarterGreatWheel.position.set(-1.58, 0.56, 0.1);
  frameGroup.add(quarterGreatWheel);

  const quarterBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.78, 22)),
    brassMat
  );
  quarterBarrel.rotation.z = Math.PI / 2;
  quarterBarrel.position.set(-1.58, 0.56, -0.35);
  frameGroup.add(quarterBarrel);

  // Quarter Train Wind-Vane Fly Fan Governor
  const quarterFlyPivot = new THREE.Group();
  quarterFlyPivot.position.set(-1.85, 1.52, 0.25);
  for (let b = 0; b < 2; b++) {
    const vane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.22, 0.02)), forgedSteelMat);
    vane.rotation.z = (b * Math.PI) / 2;
    quarterFlyPivot.add(vane);
  }
  frameGroup.add(quarterFlyPivot);

  const quarterLevers: THREE.Group[] = [];
  for (let q = 0; q < 4; q++) {
    const lPivot = new THREE.Group();
    lPivot.position.set(-2.05 + q * 0.26, 0.96, -0.45);
    const lArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.06, 0.65)), forgedSteelMat);
    lArm.position.z = -0.25;
    lPivot.add(lArm);
    frameGroup.add(lPivot);
    quarterLevers.push(lPivot);
  }

  // 3. RIGHT SIDE: HOUR STRIKE TRAIN (Big Ben Great Bell) + 12-HOUR SNAIL CAM + FLY FAN
  const hourGreatWheel = buildToothedBrassGear(0.84, 0.18, 40, brassMat, forgedSteelMat, trackGeo);
  hourGreatWheel.position.set(1.58, 0.58, 0.1);
  frameGroup.add(hourGreatWheel);

  // 12-Hour Snail Cam Wheel
  const snailCam = buildToothedBrassGear(0.46, 0.10, 12, copperBronzeBellMat, forgedSteelMat, trackGeo);
  snailCam.position.set(1.38, 1.15, 0.44);
  frameGroup.add(snailCam);

  // Hour Strike Wind-Vane Fly Fan Governor
  const hourFlyPivot = new THREE.Group();
  hourFlyPivot.position.set(1.88, 1.58, 0.25);
  for (let b = 0; b < 2; b++) {
    const vane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.24, 0.02)), forgedSteelMat);
    vane.rotation.z = (b * Math.PI) / 2;
    hourFlyPivot.add(vane);
  }
  frameGroup.add(hourFlyPivot);

  // Main Big Ben Strike Lift Lever inside Clock Room
  const mainStrikeLeverPivot = new THREE.Group();
  mainStrikeLeverPivot.position.set(1.92, 0.98, -0.35);
  const mainStrikeArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.10, 1.05)), mainHammerHeadMat);
  mainStrikeArm.position.z = 0.35;
  mainStrikeLeverPivot.add(mainStrikeArm);
  frameGroup.add(mainStrikeLeverPivot);

  // 4. MAINTENANCE & TIMEZONE ADAPTATION CLUTCH LEVER (Front Center-Right)
  const maintClutchPivot = new THREE.Group();
  maintClutchPivot.position.set(0.85, 0.35, 0.88);
  const clutchArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.66, 0.08)), brassMat);
  clutchArm.position.y = 0.30;
  maintClutchPivot.add(clutchArm);
  const clutchKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 12)), mainHammerHeadMat);
  clutchKnob.position.y = 0.64;
  maintClutchPivot.add(clutchKnob);
  frameGroup.add(maintClutchPivot);

  const maintBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 14, 14)), maintLampMat);
  maintBeacon.position.set(0.85, 0.15, 0.88);
  frameGroup.add(maintBeacon);

  // 5. INTERIOR PILOT CLOCK DIAL IN THE CLOCK ROOM (Synced with the 4 Exterior Faces & Civil Change)
  const dialShaftCollar = buildToothedBrassGear(0.24, 0.08, 16, brassMat, forgedSteelMat, trackGeo);
  dialShaftCollar.rotation.x = Math.PI / 2;
  dialShaftCollar.position.set(0, 2.38, -0.2);
  frameGroup.add(dialShaftCollar);

  const pilotDialGroup = new THREE.Group();
  pilotDialGroup.position.set(0, 2.48, 0.54);
  pilotDialGroup.rotation.y = 0.28; // Angled slightly toward Clock Room observer camera

  const pilotArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.78)),
    victorianGreenMat
  );
  pilotArm.position.set(0, -0.08, -0.40);
  pilotDialGroup.add(pilotArm);

  const pilotHousing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.76, 0.78, 0.14, 32)),
    darkIronMat
  );
  pilotHousing.rotation.x = Math.PI / 2;
  pilotHousing.position.z = -0.05;
  pilotDialGroup.add(pilotHousing);

  const pilotDialTex = trackTex(createInteriorPilotDialTexture());
  const pilotDialMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pilotDialTex,
      emissiveMap: pilotDialTex,
      emissive: new THREE.Color(0xfef3c7),
      emissiveIntensity: 0.38,
      roughness: 0.35,
    })
  );
  const pilotDialFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.72, 36)), pilotDialMat);
  pilotDialFace.position.z = 0.025;
  pilotDialGroup.add(pilotDialFace);

  const pilotBezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.73, 0.04, 10, 36)), brassMat);
  pilotBezel.position.z = 0.035;
  pilotDialGroup.add(pilotBezel);

  const black1930sHandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.38, roughness: 0.48 })
  );
  const prussianBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16325b, metalness: 0.42, roughness: 0.32 })
  );

  const interiorHourPivot = new THREE.Group();
  interiorHourPivot.position.z = 0.055;
  const intHourBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.40, 0.02)), prussianBlueMat);
  intHourBlade.position.y = 0.14;
  interiorHourPivot.add(intHourBlade);
  const intHourTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.12, 4)), prussianBlueMat);
  intHourTip.position.y = 0.39;
  interiorHourPivot.add(intHourTip);
  pilotDialGroup.add(interiorHourPivot);

  const interiorMinutePivot = new THREE.Group();
  interiorMinutePivot.position.z = 0.075;
  const intMinBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.58, 0.018)), prussianBlueMat);
  intMinBlade.position.y = 0.22;
  interiorMinutePivot.add(intMinBlade);
  const intMinTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.036, 0.12, 4)), prussianBlueMat);
  intMinTip.position.y = 0.56;
  interiorMinutePivot.add(intMinTip);
  pilotDialGroup.add(interiorMinutePivot);

  const pilotCenterBoss = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.05, 16)),
    brassMat
  );
  pilotCenterBoss.rotation.x = Math.PI / 2;
  pilotCenterBoss.position.z = 0.088;
  pilotDialGroup.add(pilotCenterBoss);

  frameGroup.add(pilotDialGroup);

  // Clock Room Interior Renovation Scaffolding + Workers + Temporary Electric Drive Motor + Ventilation-Shaft Elevator
  const crScaffoldGrp = new THREE.Group();
  crScaffoldGrp.visible = false;
  clockRoomGrp.add(crScaffoldGrp);
  [
    [-4.6, -4.6],
    [2.5, -4.6],
    [-4.6, 4.6],
    [2.5, 4.6],
  ].forEach(([sx, sz]) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 5.4, 8)), intScaffSteelMat);
    pole.position.set(sx, 2.7, sz);
    crScaffoldGrp.add(pole);
  });
  const crBridgePlank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.09, 0.85)), intScaffPlankMat);
  crBridgePlank.position.set(-1.05, 3.6, -4.25);
  crScaffoldGrp.add(crBridgePlank);

  const crWorkersGrp = new THREE.Group();
  crWorkersGrp.visible = false;
  crWorkersGrp.add(buildInteriorWorker(-1.9, 0.0, 2.2, Math.PI * 0.85));
  crWorkersGrp.add(buildInteriorWorker(2.05, 0.0, 2.1, -Math.PI * 0.78));
  crWorkersGrp.add(buildInteriorWorker(-2.4, 0.0, -2.5, Math.PI * 0.25));
  clockRoomGrp.add(crWorkersGrp);

  // Modern Temporary Electric Motor (Late 2017 .. Jan 2022) driving pilot/active face(s) while 1859 mechanism was overhauled
  const electricMotorGrp = new THREE.Group();
  electricMotorGrp.position.set(-0.92, 0.42, 0.18);
  electricMotorGrp.visible = false;
  const motorBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.65, roughness: 0.35 })
  );
  const motorBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 18)),
    motorBodyMat
  );
  motorBody.rotation.z = Math.PI / 2;
  electricMotorGrp.add(motorBody);
  const motorControlBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.22)),
    darkIronMat
  );
  motorControlBox.position.set(0, 0.28, 0);
  electricMotorGrp.add(motorControlBox);
  const motorLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.035, 8, 8)),
    maintLampMat
  );
  motorLed.position.set(0.12, 0.32, 0.12);
  electricMotorGrp.add(motorLed);
  const motorPulley = buildToothedBrassGear(0.18, 0.06, 14, brassMat, forgedSteelMat, trackGeo);
  motorPulley.position.set(0.38, 0, 0);
  motorPulley.rotation.y = Math.PI / 2;
  electricMotorGrp.add(motorPulley);
  frameGroup.add(electricMotorGrp);

  // Modern Elevator Installed Inside Existing Ventilation Shaft (Late 2021+, NW corner of Clock Room & Belfry)
  const elevatorGrp = new THREE.Group();
  elevatorGrp.visible = false;
  const elevFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.28 })
  );
  const elevDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.32 })
  );
  [-12.0, 0.0].forEach((floorBaseY) => {
    const elevPortal = new THREE.Group();
    elevPortal.position.set(-4.35, floorBaseY + 1.15, -5.22);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 2.30, 0.16)), elevFrameMat);
    elevPortal.add(frame);
    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 2.08, 0.18)), elevDoorMat);
    door.position.y = -0.05;
    elevPortal.add(door);
    const callLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.08, 0.20)), maintLampMat);
    callLight.position.set(0, 1.04, 0.02);
    elevPortal.add(callLight);
    elevatorGrp.add(elevPortal);
  });
  group.add(elevatorGrp);

  const victorianGearObjects: THREE.Object3D[] = [
    goingMainGear,
    goingSecGear,
    goingTransferPinion,
    escapementWheel,
    pendulumPivot,
    quarterGreatWheel,
    quarterBarrel,
    quarterFlyPivot,
    ...quarterLevers,
    hourGreatWheel,
    snailCam,
    hourFlyPivot,
    mainStrikeLeverPivot,
    maintClutchPivot,
    maintBeacon,
  ];
  const interiorHandMeshes: THREE.Mesh[] = [intHourBlade, intHourTip, intMinBlade, intMinTip];

  // Tag Clock Room interactive mechanisms for Modo Tocável
  tagInteractive(pilotDialFace, {
    kind: 'clock_hands',
    labelPt: 'Mostrador & Ponteiros (Arraste para Alterar a Hora)',
  });
  tagInteractive(interiorHourPivot, {
    kind: 'clock_hands',
    labelPt: 'Ponteiro das Horas (Arraste para Alterar a Hora)',
  });
  tagInteractive(interiorMinutePivot, {
    kind: 'clock_hands',
    labelPt: 'Ponteiro dos Minutos (Arraste para Alterar a Hora)',
  });
  tagInteractive(pilotCenterBoss, {
    kind: 'clock_hands',
    labelPt: 'Eixo dos Ponteiros (Arraste para Alterar a Hora)',
  });
  tagInteractive(goingMainGear, {
    kind: 'going_gear',
    labelPt: 'Engrenagem de Marcha (Clique/Arraste para Ajustar Hora)',
  });
  tagInteractive(goingSecGear, {
    kind: 'going_gear',
    labelPt: 'Engrenagem Secundária (Ajustar Hora)',
  });
  tagInteractive(goingTransferPinion, {
    kind: 'going_gear',
    labelPt: 'Pinhão de Transmissão (Ajustar Hora)',
  });
  tagInteractive(dialShaftCollar, {
    kind: 'going_gear',
    labelPt: 'Transmissão dos 4 Mostradores (Ajustar Hora)',
  });
  tagInteractive(dialShaft, {
    kind: 'going_gear',
    labelPt: 'Eixo Vertical dos Ponteiros (Ajustar Hora)',
  });
  tagInteractive(escapementWheel, {
    kind: 'escapement_pendulum',
    labelPt: 'Escape de Gravidade (Clique +1 min)',
  });
  tagInteractive(pendulumPivot, {
    kind: 'escapement_pendulum',
    labelPt: 'Pêndulo de 4m (Clique +1 min)',
  });
  // Tagged after pendulumPivot so clicking the old-penny collar specifically triggers error correction
  tagInteractive(pennyTray, {
    kind: 'penny_corrector',
    labelPt: 'Moedas Reguladoras do Pêndulo (Clique para Corrigir Erro Pós-Troca)',
  });
  tagInteractive(quarterGreatWheel, {
    kind: 'quarter_train',
    labelPt: 'Trem dos Quartos (Ir ao Próximo Quarto)',
  });
  tagInteractive(quarterBarrel, {
    kind: 'quarter_train',
    labelPt: 'Tambor Westminster (Ir ao Próximo Quarto)',
  });
  tagInteractive(quarterFlyPivot, {
    kind: 'quarter_train',
    labelPt: 'Regulador dos Quartos (Ir ao Próximo Quarto)',
  });
  tagInteractive(hourGreatWheel, {
    kind: 'hour_train',
    labelPt: 'Trem das Horas (Tocar Hora Cheia)',
  });
  tagInteractive(snailCam, {
    kind: 'hour_train',
    labelPt: 'Caracol 12 Horas (Tocar Hora Cheia)',
  });
  tagInteractive(hourFlyPivot, {
    kind: 'hour_train',
    labelPt: 'Regulador das Horas (Tocar Hora Cheia)',
  });
  tagInteractive(mainStrikeLeverPivot, {
    kind: 'hour_train',
    labelPt: 'Alavanca Principal das Horas (Tocar Hora Cheia)',
  });
  tagInteractive(maintClutchPivot, {
    kind: 'maint_clutch',
    labelPt: 'Embreagem de Fuso (Avançar +1 Hora)',
  });

  // Diorama de Manutenção (Exploded View) offsets & dashed brass guide lines
  interface ExplodePartEntry {
    obj: THREE.Object3D;
    basePos: THREE.Vector3;
    offset: THREE.Vector3;
    guidePosAttr: THREE.BufferAttribute;
  }
  const explodeGuidesGroup = new THREE.Group();
  explodeGuidesGroup.visible = false;
  frameGroup.add(explodeGuidesGroup);
  const explodeGuideMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.65,
    })
  );
  const explodeParts: ExplodePartEntry[] = [];
  const registerExplodePart = (obj: THREE.Object3D, ox: number, oy: number, oz: number) => {
    const basePos = obj.position.clone();
    const offset = new THREE.Vector3(ox, oy, oz);
    const pts = new Float32Array([basePos.x, basePos.y, basePos.z, basePos.x, basePos.y, basePos.z]);
    const geo = trackGeo(new THREE.BufferGeometry());
    const attr = new THREE.BufferAttribute(pts, 3);
    geo.setAttribute('position', attr);
    const line = new THREE.Line(geo, explodeGuideMat);
    explodeGuidesGroup.add(line);
    explodeParts.push({ obj, basePos, offset, guidePosAttr: attr });
  };

  registerExplodePart(goingMainGear, 0.0, 0.45, 0.92);
  registerExplodePart(goingSecGear, 0.35, 0.95, 0.55);
  registerExplodePart(goingTransferPinion, -0.35, 0.95, 0.48);
  registerExplodePart(escapementWheel, 0.0, 1.42, 0.88);
  registerExplodePart(pendulumPivot, 0.0, -0.32, -0.82);
  registerExplodePart(dialShaft, 0.0, 0.85, -0.72);
  registerExplodePart(bevelCrownGear, 0.0, 1.35, -0.72);
  registerExplodePart(dialShaftCollar, 0.0, 0.92, 0.35);
  registerExplodePart(pilotDialGroup, 0.0, 1.02, 1.32);
  registerExplodePart(quarterGreatWheel, -1.52, 0.55, 0.62);
  registerExplodePart(quarterBarrel, -1.62, 0.55, -0.82);
  registerExplodePart(quarterFlyPivot, -1.72, 1.42, 0.62);
  quarterLevers.forEach((lv, q) => {
    registerExplodePart(lv, -1.25 - q * 0.12, 0.85 + q * 0.10, -0.92);
  });
  registerExplodePart(hourGreatWheel, 1.52, 0.55, 0.62);
  registerExplodePart(snailCam, 1.35, 1.22, 1.12);
  registerExplodePart(hourFlyPivot, 1.72, 1.42, 0.62);
  registerExplodePart(mainStrikeLeverPivot, 1.62, 0.95, -0.82);
  registerExplodePart(maintClutchPivot, 0.62, 0.25, 1.22);

  // Ideal Camera Framing Positions & Walk Spawns
  const belfryCameraPos = new THREE.Vector3(4.45, 3.10, 5.45);
  const belfryCameraTarget = new THREE.Vector3(-0.35, 2.35, -0.35);
  const clockRoomCameraPos = new THREE.Vector3(3.65, -8.35, 5.15);
  const clockRoomCameraTarget = new THREE.Vector3(0.0, -10.15, 0.0);
  const tvCameraPos = new THREE.Vector3(-2.65, -9.28, 0.0);
  const tvCameraTarget = new THREE.Vector3(-5.30, -9.28, 0.0);
  const belfryWalkSpawn = new THREE.Vector3(2.25, 1.68, 3.85);
  const clockRoomWalkSpawn = new THREE.Vector3(1.85, -10.32, 3.65);

  const sampleInteriorWalk = (
    curX: number,
    curFloorY: number,
    curZ: number,
    targetX: number,
    targetZ: number
  ): BigBenWalkSample => {
    let nx = Math.max(-4.85, Math.min(4.92, targetX));
    let nz = Math.max(-4.85, Math.min(4.85, targetZ));
    let nextFloorY = curFloorY;

    const inFlight1Zone = nx >= 4.08 && nz >= -3.65 && nz <= 2.65;
    const inFlight2Zone = nx >= 3.05 && nx < 4.08 && nz >= -3.65 && nz <= 2.65;
    const inMezzZone = nx >= 3.05 && nz > 2.65;

    if (curFloorY > -9.2 && curFloorY < -2.8 && inMezzZone) {
      // On Mezzanine Landing (Y = -6.0)
      nx = Math.max(3.18, Math.min(4.92, nx));
      nz = Math.max(2.65, Math.min(4.82, nz));
      nextFloorY = -6.0;
    } else if (
      inFlight1Zone &&
      ((curFloorY < -0.1 && curFloorY > -5.9 && curX >= 4.05) ||
        (curFloorY >= -0.1 && curZ <= -3.45) ||
        (curFloorY <= -5.5 && curFloorY > -6.3 && curZ >= 2.45))
    ) {
      // On Upper Stair Flight 1 (Belfry Y=0 <-> Mezzanine Y=-6)
      nx = Math.max(4.20, Math.min(4.92, nx));
      const t = Math.max(0, Math.min(1, (nz - -3.65) / 6.3));
      nextFloorY = -6.0 * t;
    } else if (
      inFlight2Zone &&
      ((curFloorY < -6.1 && curFloorY > -11.9 && curX < 4.08 && curX >= 3.02) ||
        (curFloorY >= -6.3 && curFloorY <= -5.7 && curZ >= 2.45) ||
        (curFloorY <= -11.7 && curZ <= -3.45))
    ) {
      // On Lower Stair Flight 2 (Mezzanine Y=-6 <-> Clock Room Y=-12)
      nx = Math.max(3.18, Math.min(3.96, nx));
      const t = Math.max(0, Math.min(1, (2.65 - nz) / 6.3));
      nextFloorY = -6.0 - 6.0 * t;
    } else if (curFloorY <= -9.2) {
      // On Clock Room Floor (Y = -12.0)
      nextFloorY = -12.0;
      // Stairwell wall / under-flight guard: allow entry ONLY at North end X in [3.15, 4.02] around Z=-3.65
      if (nx > 2.98 && nz > -3.65) {
        if (curX <= 2.98) nx = 2.98;
        else nz = -3.65;
      }
      // Keep clear of wheeled Telão Dos 4 Relógios stand when mobile ([-5.35,-4.45] x [-5.2,-1.2])
      if (telao4MobileGrp.visible && nx < -4.42 && nz < -1.18) {
        if (curX >= -4.42) nx = -4.42;
        else nz = -1.18;
      }
      // Keep cleanly outside 1859 Cast-Iron Mechanism Frame ([-2.58, 2.58] x [-1.05, 1.05])
      if (nx > -2.62 && nx < 2.62 && nz > -1.08 && nz < 1.08) {
        const dxL = Math.abs(nx - -2.62);
        const dxR = Math.abs(2.62 - nx);
        const dzF = Math.abs(1.08 - nz);
        const dzB = Math.abs(nz - -1.08);
        const minD = Math.min(dxL, dxR, dzF, dzB);
        if (minD === dzF) nz = 1.08;
        else if (minD === dzB) nz = -1.08;
        else if (minD === dxL) nx = -2.62;
        else nx = 2.62;
      }
    } else {
      // On Belfry Floor (Y = 0.0)
      nextFloorY = 0.0;
      // Stairwell guardrail: block stepping sideways into shaft X>2.98, Z>-3.65 except Flight 1 entrance at X>=4.12, Z=-3.65
      if (nx > 2.98 && nz > -3.65) {
        if (curX <= 2.98) nx = 2.98;
        else nz = -3.65;
      }
      // Gentle keep-out around Great Bell pedestal ([0.15, 2.75] x [-1.25, 1.35])
      if (nx > 0.15 && nx < 2.75 && nz > -1.25 && nz < 1.35) {
        const dxL = Math.abs(nx - 0.15);
        const dxR = Math.abs(2.75 - nx);
        const dzF = Math.abs(1.35 - nz);
        const dzB = Math.abs(nz - -1.25);
        const minD = Math.min(dxL, dxR, dzF, dzB);
        if (minD === dzF) nz = 1.35;
        else if (minD === dzB) nz = -1.25;
        else if (minD === dxL) nx = 0.15;
        else nx = 2.75;
      }
    }

    const floorLabel =
      nextFloorY > -1.2
        ? '🔔 Sala dos Sinos (0,0 m)'
        : nextFloorY > -5.5
          ? `🪜 Escada Superior (${nextFloorY.toFixed(1)} m)`
          : nextFloorY > -6.5
            ? '🪜 Patamar da Escada (-6,0 m)'
            : nextFloorY > -10.8
              ? `🪜 Escada Inferior (${nextFloorY.toFixed(1)} m)`
              : '⚙️ Sala do Relógio (-12,0 m)';

    return { x: nx, floorY: nextFloorY, z: nz, floorLabel };
  };

  let highlightedTarget: BigBenInteractiveMeta | null = null;
  let explodedTarget = 0;
  let smoothExplodedFactor = 0;
  let smoothDialSecInit = false;
  let smoothDialSec = 0;
  let smoothInternalSec = 0;
  let quarterFlySpin = 0;
  let hourFlySpin = 0;
  const _interiorDialDate = new Date();

  return {
    group,
    belfryCameraPos,
    belfryCameraTarget,
    clockRoomCameraPos,
    clockRoomCameraTarget,
    tvCameraPos,
    tvCameraTarget,
    getTvCameraPose: (outPos: THREE.Vector3, outTarget: THREE.Vector3, localCivilDate?: Date) => {
      if (localCivilDate) {
        const t4 = evaluateTelao4RelogiosState(localCivilDate);
        let yLocal = 2.72;
        let zLocal = 0.0;
        if (t4.mountMode === 'wall_reinstalling_center') {
          const swapT = Math.min(1, t4.reinstallProgress / 0.45);
          const smoothSwap = swapT * swapT * (3 - 2 * swapT);
          yLocal = 2.72 - 0.10 * smoothSwap;
          zLocal = -3.45 * smoothSwap;
        } else if (t4.isSwappedToCenter) {
          yLocal = 2.62;
          zLocal = -3.45;
        }
        const yWorld = -12.0 + yLocal;
        outPos.set(-2.65, yWorld, zLocal);
        outTarget.set(-5.30, yWorld, zLocal);
        return;
      }
      const yWorld = -12.0 + tvScreenMesh.position.y;
      const zWorld = tvScreenMesh.position.z;
      outPos.set(-2.65, yWorld, zWorld);
      outTarget.set(tvScreenMesh.position.x, yWorld, zWorld);
    },
    getQuadTvCameraPose: (outPos: THREE.Vector3, outTarget: THREE.Vector3, localCivilDate?: Date) => {
      if (localCivilDate) {
        const t4 = evaluateTelao4RelogiosState(localCivilDate);
        if (t4.mountMode === 'wall_reinstalling_center' || t4.mountMode === 'wall_fixed_center') {
          outPos.set(-2.65, -12.0 + telao4WallGrp.position.y, telao4WallGrp.position.z);
          outTarget.set(telao4WallGrp.position.x, -12.0 + telao4WallGrp.position.y, telao4WallGrp.position.z);
        } else if (t4.mountMode === 'mobile_installing' || t4.mountMode === 'mobile_wheels_right') {
          outPos.set(-1.35, -12.0 + 2.38, telao4MobileGrp.position.z);
          outTarget.set(telao4MobileGrp.position.x, -12.0 + 2.38, telao4MobileGrp.position.z);
        } else {
          outPos.set(-2.65, -9.38, -1.6);
          outTarget.set(-5.25, -9.38, -1.6);
        }
        return;
      }
      if (telao4WallGrp.visible) {
        outPos.set(-2.65, -12.0 + telao4WallGrp.position.y, telao4WallGrp.position.z);
        outTarget.set(telao4WallGrp.position.x, -12.0 + telao4WallGrp.position.y, telao4WallGrp.position.z);
      } else if (telao4MobileGrp.visible) {
        outPos.set(-1.35, -12.0 + 2.38, telao4MobileGrp.position.z);
        outTarget.set(telao4MobileGrp.position.x, -12.0 + 2.38, telao4MobileGrp.position.z);
      } else {
        // Fallback when stored or pre-2010: frame West wall right side / center
        outPos.set(-2.65, -9.38, -1.6);
        outTarget.set(-5.25, -9.38, -1.6);
      }
    },
    belfryWalkSpawn,
    clockRoomWalkSpawn,
    interactiveMeshes,
    pilotDialFace,
    sampleInteriorWalk,
    setHighlightedInteractive: (meta: BigBenInteractiveMeta | null) => {
      highlightedTarget = meta;
    },
    setExplodedTarget: (factor: number) => {
      explodedTarget = Math.max(0, Math.min(1, factor));
    },
    getExplodedFactor: () => smoothExplodedFactor,
    setBroadcastTexture: (tex: THREE.Texture | null) => {
      if (tex) {
        tvScreenMat.uniforms.uTex.value = tex;
        tvScreenMat.uniforms.uHasSignal.value = 1.0;
      } else {
        tvScreenMat.uniforms.uTex.value = tvFallbackTex;
        tvScreenMat.uniforms.uHasSignal.value = 0.0;
      }
    },
    setQuadBroadcastTexture: (tex: THREE.Texture | null) => {
      if (tex) {
        quadScreenMat.uniforms.uLiveTex.value = tex;
        quadScreenMat.uniforms.uHasLiveSignal.value = 1.0;
      } else {
        quadScreenMat.uniforms.uLiveTex.value = quadRenderer.texture;
        quadScreenMat.uniforms.uHasLiveSignal.value = 0.0;
      }
    },
    update: (
      chimeState: BigBenMechanicalState,
      protocol: CivilClockTransitionProtocolState,
      localCivilDate: Date,
      solarAltitudeDeg: number,
      elapsedSec: number,
      deltaSec: number,
      postTransitionErrorMin = 0
    ) => {
      // Slightly boost museum spotlights when outside is nighttime
      const isNight = solarAltitudeDeg < -2;
      belfryKeyLight.intensity = isNight ? 66 : 54;
      crKeyLight.intensity = isNight ? 68 : 56;

      // 0. Live Historical TV Shader Uniforms + Telão Dos 4 Relógios + 2017–2022 Renovation State + Diorama
      const renovation =
        chimeState.renovation ?? evaluateBigBenRenovationState(localCivilDate, protocol);
      const telao4 = chimeState.telao4 ?? evaluateTelao4RelogiosState(localCivilDate);
      tvScreenMat.uniforms.uYear.value = localCivilDate.getUTCFullYear();
      tvScreenMat.uniforms.uTime.value = elapsedSec;

      // Telão 100" swaps from center (z=0) to right (z=-3.45) on 31/10/2021 05:00..17:00
      if (telao4.mountMode === 'wall_reinstalling_center') {
        const swapT = Math.min(1, telao4.reinstallProgress / 0.45);
        const smoothSwap = swapT * swapT * (3 - 2 * swapT);
        tvScreenMesh.position.set(-5.30, 2.72 - 0.10 * smoothSwap, -3.45 * smoothSwap);
      } else if (telao4.isSwappedToCenter) {
        tvScreenMesh.position.set(-5.30, 2.62, -3.45);
      } else {
        tvScreenMesh.position.set(-5.30, 2.72, 0.0);
      }
      tvCameraTarget.set(tvScreenMesh.position.x, -12.0 + tvScreenMesh.position.y, tvScreenMesh.position.z);
      tvCameraPos.set(-2.65, -12.0 + tvScreenMesh.position.y, tvScreenMesh.position.z);

      // Telão Dos 4 Relógios (4 m × 2,25 m) visibility, hardware assembly & swap animation
      if (telao4.mountMode === 'mobile_installing' || telao4.mountMode === 'mobile_wheels_right') {
        telao4MobileGrp.visible = true;
        telao4WallGrp.visible = false;
        const p = telao4.installProgress;
        telao4WheelsGrp.visible = true;
        telao4StandGrp.visible = p >= 0.22;
        telao4MobilePanelGrp.visible = p >= 0.48;
        telao4FloorOutletGrp.visible = p >= 0.76;
        outletLedMat.emissiveIntensity = telao4.poweredOn ? 1.8 : 0.15;
      } else if (
        telao4.mountMode === 'wall_reinstalling_center' ||
        telao4.mountMode === 'wall_fixed_center'
      ) {
        telao4MobileGrp.visible = false;
        telao4WallGrp.visible = true;
        const p = telao4.reinstallProgress;
        telao4WallBracketsGrp.visible = true;
        telao4WallPanelGrp.visible = p >= 0.35;
        if (p < 0.78) {
          const slide = Math.max(0, Math.min(1, (p - 0.35) / 0.43));
          telao4WallPanelGrp.position.x = 0.28 * (1 - slide);
        } else {
          telao4WallPanelGrp.position.x = 0;
        }
      } else {
        telao4MobileGrp.visible = false;
        telao4WallGrp.visible = false;
      }

      if (telao4.visibleInRoom) {
        const tierNum =
          telao4.resolutionTier === 'uhd_8k'
            ? 3
            : telao4.resolutionTier === 'uhd_4k'
              ? 2
              : telao4.resolutionTier === 'fhd_1080p'
                ? 1
                : 0;
        quadScreenMat.uniforms.uTier.value = tierNum;
        quadScreenMat.uniforms.uPoweredOn.value = telao4.poweredOn ? 1.0 : 0.0;
        quadScreenMat.uniforms.uTime.value = elapsedSec;
        quadRenderer.update(
          telao4,
          renovation,
          chimeState.internalClockMs,
          solarAltitudeDeg,
          elapsedSec,
          typeof performance !== 'undefined' ? performance.now() : Date.now(),
          quadScreenMat.uniforms.uHasLiveSignal.value > 0.5
        );
      }

      // Interior scaffolding, workers, dismantled 1859 mechanism, electric motor & ventilation elevator
      const showIntScaff = renovation.scaffoldingProgress > 0.05;
      belfryScaffoldGrp.visible = showIntScaff;
      crScaffoldGrp.visible = showIntScaff;
      const showIntWorkers = renovation.workersActive && renovation.scaffoldingProgress > 0.05;
      belfryWorkersGrp.visible = showIntWorkers;
      crWorkersGrp.visible = showIntWorkers;
      elevatorGrp.visible = renovation.elevatorInstalled;
      electricMotorGrp.visible = renovation.electricTempMotorActive;
      if (renovation.electricTempMotorActive) {
        motorPulley.rotation.z = elapsedSec * 4.5;
      }

      for (let i = 0; i < victorianGearObjects.length; i++) {
        victorianGearObjects[i].visible = !renovation.mechanismDismantled;
      }
      const targetPilotHandMat = renovation.facePrussianBlue.some(Boolean)
        ? prussianBlueMat
        : black1930sHandMat;
      for (let i = 0; i < interiorHandMeshes.length; i++) {
        if (interiorHandMeshes[i].material !== targetPilotHandMat) {
          interiorHandMeshes[i].material = targetPilotHandMat;
        }
      }

      smoothExplodedFactor = THREE.MathUtils.damp(smoothExplodedFactor, explodedTarget, 6.5, deltaSec);
      const isExploded = smoothExplodedFactor > 0.008 && !renovation.mechanismDismantled;
      explodeGuidesGroup.visible = isExploded;
      for (let i = 0; i < explodeParts.length; i++) {
        const ep = explodeParts[i];
        const factor = renovation.mechanismDismantled ? 0 : smoothExplodedFactor;
        const nx = ep.basePos.x + ep.offset.x * factor;
        const ny = ep.basePos.y + ep.offset.y * factor;
        const nz = ep.basePos.z + ep.offset.z * factor;
        ep.obj.position.set(nx, ny, nz);
        if (isExploded) {
          ep.guidePosAttr.setXYZ(1, nx, ny, nz);
          ep.guidePosAttr.needsUpdate = true;
        }
      }

      // Highlight old-penny corrector collar if post-transition drift needs adjustment OR Jan 2022 1-penny calibration
      const hasDriftError = Math.abs(postTransitionErrorMin) > 0.001;
      const isJan2022Calib =
        localCivilDate.getUTCFullYear() === 2022 &&
        localCivilDate.getUTCMonth() === 0 &&
        !renovation.mechanismDismantled;
      const isPennyHl = highlightedTarget?.kind === 'penny_corrector';
      if (isPennyHl || hasDriftError || isJan2022Calib) {
        pennyTrayMat.color.setHex(0xfbbf24);
        pennyTrayMat.emissive.setHex(isPennyHl || isJan2022Calib ? 0xf59e0b : 0xef4444);
        pennyTrayMat.emissiveIntensity = isPennyHl
          ? 1.1
          : 0.65 + 0.45 * Math.sin(elapsedSec * 5.5);
      } else {
        pennyTrayMat.color.setHex(0xd4a63a);
        pennyTrayMat.emissive.setHex(0x000000);
        pennyTrayMat.emissiveIntensity = 0;
      }

      // 1. Animate all 5 Belfry Hammers + Acoustic Rings + Pull Wires
      for (let i = 0; i < 5; i++) {
        const rig = bellRigs[i];
        const pull = chimeState.hammerPulls[i]; // 0 = impact at rim, 1 = pulled back
        rig.hammerPivot.rotation.x = pull * (i === 4 ? 0.52 : 0.46);
        rig.pullWire.position.y = rig.wireBaseY - pull * 0.14;

        const vib = chimeState.bellVibrations[i];
        rig.strikeRing.visible = vib > 0.02;
        if (vib > 0.02) {
          const expand = 1.0 + (1.0 - vib) * 0.45;
          rig.strikeRing.scale.set(expand, expand, 1);
          rig.strikeRingMat.opacity = vib * 0.85;
        }
        if (vib > 0.05) {
          rig.bellMesh.rotation.z = Math.sin(elapsedSec * (i === 4 ? 38 : 64)) * vib * 0.012;
        } else {
          rig.bellMesh.rotation.z = 0;
        }
      }

      // 2. Smooth fluid damping for Clock Room Gear Train synchronized 1:1 with user time adjustments
      const appliedDstShift = protocol.appliedShiftMinutes * 60_000;
      const handsFrozen = renovation.handsFrozen;
      const dialMs = handsFrozen
        ? (renovation.handsFrozenCivilMs ?? 0)
        : localCivilDate.getTime() +
          appliedDstShift +
          postTransitionErrorMin * 60_000;
      const targetDialSec = dialMs / 1000;
      const targetInternalSec = chimeState.internalClockMs / 1000;

      if (handsFrozen) {
        // Strict 100% immobile lock (or manual technician sweep during -3h..-2h30m / -40m..-30m)
        smoothDialSec = targetDialSec;
        smoothDialSecInit = true;
      } else if (!smoothDialSecInit) {
        smoothDialSec = targetDialSec;
        smoothInternalSec = targetInternalSec;
        smoothDialSecInit = true;
      } else {
        const dialDiff = targetDialSec - smoothDialSec;
        if (Math.abs(dialDiff) > 43200) {
          // Multi-day jump or restart from 00:00 lock: rebase within 10 min so toothed wheels perform a crisp wind-up spin
          smoothDialSec = targetDialSec - Math.sign(dialDiff) * 600;
        }
        const intDiff = targetInternalSec - smoothInternalSec;
        if (Math.abs(intDiff) > 43200) {
          smoothInternalSec = targetInternalSec - Math.sign(intDiff) * 1200;
        }
        smoothDialSec = THREE.MathUtils.damp(smoothDialSec, targetDialSec, 8.5, deltaSec);
        smoothInternalSec = THREE.MathUtils.damp(smoothInternalSec, targetInternalSec, 8.5, deltaSec);
      }

      const isRapidGearSlewing = !handsFrozen && Math.abs(targetDialSec - smoothDialSec) > 0.35;

      // 2a. Going Train, Pendulum & Double Three-Legged Gravity Escapement
      pendulumPivot.rotation.z =
        handsFrozen || renovation.mechanismDismantled ? 0 : chimeState.pendulumAngleRad;

      // Escapement advances 60° every 2-second beat cleanly, blending smoothly during user slews
      const beatFrac = ((smoothInternalSec / 2.0) % 6 + 6) % 6;
      const beatWhole = Math.floor(beatFrac);
      const beatRem = beatFrac - beatWhole;
      const tickCurve = isRapidGearSlewing
        ? beatRem
        : beatRem < 0.14
          ? beatRem / 0.14
          : 1.0;
      escapementWheel.rotation.z = -((beatWhole + tickCurve) * (Math.PI / 3));

      // Coupled mechanical tooth ratios synced with user time adjustments:
      // goingSecGear (22 teeth, 1 rev / 10 min) <-> goingMainGear (32 teeth, opposite) <-> goingTransferPinion (14 teeth)
      const smoothMinuteRevs = smoothDialSec / 60;
      const secGearAngle = smoothMinuteRevs * ((Math.PI * 2) / 10);
      goingSecGear.rotation.z = secGearAngle;
      goingMainGear.rotation.z = -secGearAngle * (22 / 32);
      goingTransferPinion.rotation.z = secGearAngle * (22 / 14);

      // 2b. Vertical Bevel Drive Shaft & Clock Room Pilot Dial Hands (synced with exterior 4 faces)
      const dialShaftAngle = smoothMinuteRevs * ((Math.PI * 2) / 4);
      dialShaft.rotation.y = dialShaftAngle;
      dialShaftCollar.rotation.z = -dialShaftAngle;
      bevelCrownGear.rotation.z = dialShaftAngle;

      if (handsFrozen && (!renovation.handsFrozenCivilMs || renovation.handsFrozenCivilMs === 0)) {
        interiorHourPivot.rotation.z = 0;
        interiorMinutePivot.rotation.z = 0;
      } else {
        _interiorDialDate.setTime(smoothDialSec * 1000);
        const dialHh12 = _interiorDialDate.getUTCHours() % 12;
        const dialMm = _interiorDialDate.getUTCMinutes();
        const dialSs =
          _interiorDialDate.getUTCSeconds() + _interiorDialDate.getUTCMilliseconds() / 1000;
        const dialHourAngle = ((dialHh12 + dialMm / 60 + dialSs / 3600) / 12) * Math.PI * 2;
        const dialMinAngle = ((dialMm + dialSs / 60) / 60) * Math.PI * 2;
        interiorHourPivot.rotation.z = -dialHourAngle;
        interiorMinutePivot.rotation.z = -dialMinAngle;
      }

      const isDialHl = highlightedTarget?.kind === 'clock_hands';
      const interiorTowerLightsAllowed = !protocol.lightsOff && renovation.towerLightsAllowed;
      pilotDialMat.emissiveIntensity = isDialHl
        ? 0.92
        : !interiorTowerLightsAllowed
          ? 0
          : isNight
            ? 0.65
            : 0.36;

      // Subtle touchable hover glow (also gently pulses while user adjusts gears)
      const slewGlow = isRapidGearSlewing ? 0.22 : 0;
      brassMat.emissive.setHex(
        highlightedTarget &&
          (highlightedTarget.kind === 'going_gear' ||
            highlightedTarget.kind === 'quarter_train' ||
            highlightedTarget.kind === 'escapement_pendulum' ||
            highlightedTarget.kind === 'maint_clutch')
          ? 0xf59e0b
          : isRapidGearSlewing
            ? 0xd97706
            : 0x000000
      );
      brassMat.emissiveIntensity = highlightedTarget ? 0.35 : slewGlow;
      copperBronzeBellMat.emissive.setHex(
        highlightedTarget?.kind === 'bell' && highlightedTarget.bellId === 4 ? 0xd97706 : 0x000000
      );
      copperBronzeBellMat.emissiveIntensity =
        highlightedTarget?.kind === 'bell' && highlightedTarget.bellId === 4 ? 0.32 : 0;
      quarterBellMat.emissive.setHex(
        highlightedTarget?.kind === 'bell' && highlightedTarget.bellId !== 4 ? 0x38bdf8 : 0x000000
      );
      quarterBellMat.emissiveIntensity =
        highlightedTarget?.kind === 'bell' && highlightedTarget.bellId !== 4 ? 0.28 : 0;

      // 3. Quarter Chime Train & Fly Fan
      const qTargetSpin =
        chimeState.quarterTrainActive && chimeState.internalSystemActive ? 14.0 : 0.0;
      quarterFlySpin = THREE.MathUtils.damp(quarterFlySpin, qTargetSpin, 6.0, deltaSec);
      quarterFlyPivot.rotation.z += quarterFlySpin * deltaSec;
      if (chimeState.quarterTrainActive) {
        quarterGreatWheel.rotation.z -= deltaSec * 0.32;
        quarterBarrel.rotation.x += deltaSec * 0.45;
      } else if (isRapidGearSlewing) {
        quarterGreatWheel.rotation.z = -secGearAngle * 0.18;
      }
      for (let q = 0; q < 4; q++) {
        quarterLevers[q].rotation.x = -chimeState.hammerPulls[q] * 0.42;
      }

      // 4. Hour Strike Train, 12h Snail Cam (Fluidly synced) & Fly Fan
      const hTargetSpin =
        chimeState.hourTrainActive && chimeState.internalSystemActive ? 16.0 : 0.0;
      hourFlySpin = THREE.MathUtils.damp(hourFlySpin, hTargetSpin, 5.0, deltaSec);
      hourFlyPivot.rotation.z += hourFlySpin * deltaSec;
      if (chimeState.hourTrainActive) {
        hourGreatWheel.rotation.z -= deltaSec * 0.28;
      } else if (isRapidGearSlewing) {
        hourGreatWheel.rotation.z = -secGearAngle * 0.14;
      }
      snailCam.rotation.z = -((smoothInternalSec / 43200) * Math.PI * 2);
      mainStrikeLeverPivot.rotation.x = -chimeState.hammerPulls[4] * 0.46;

      // 5. Internal Maintenance & Adaptation Clutch Lever
      const leverTargetRot = protocol.internalMaintenanceOff ? 0.62 : 0.0;
      maintClutchPivot.rotation.x = THREE.MathUtils.damp(
        maintClutchPivot.rotation.x,
        leverTargetRot,
        8.0,
        deltaSec
      );
      if (protocol.internalMaintenanceOff) {
        maintLampMat.color.setHex(0xf59e0b);
        maintLampMat.emissive.setHex(0xf59e0b);
        maintLampMat.emissiveIntensity = 1.1 + 0.7 * Math.sin(elapsedSec * 7.0);
      } else {
        maintLampMat.color.setHex(0x22c55e);
        maintLampMat.emissive.setHex(0x22c55e);
        maintLampMat.emissiveIntensity = 1.45;
      }
    },
    dispose: () => {
      quadRenderer.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
