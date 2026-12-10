import * as THREE from 'three';

/** Velocidade média real de caminhada humana adulta (~5,1 km/h) */
export const REAL_HUMAN_WALK_SPEED_MPS = 1.42;
/** Velocidade real de corrida humana moderada (~13,0 km/h) */
export const REAL_HUMAN_RUN_SPEED_MPS = 3.6;

export function humanWalkSpeedFromSeed(seed: number, isSenior = false): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const r = s - Math.floor(s);
  return isSenior ? 0.88 + r * 0.18 : 1.24 + r * 0.28;
}

export type HumanHairStyle = 'short' | 'long' | 'bun' | 'beanie' | 'flower_crown' | 'headband';

export type HumanBehaviorMode =
  | 'walk'
  | 'idle_talk'
  | 'observe_sun'
  | 'dance_ritual'
  | 'sit_rest'
  | 'record_camera';

export interface HyperRealisticHumanOptions {
  seed?: number;
  skinHex?: number;
  shirtHex?: number;
  pantsHex?: number;
  hairHex?: number;
  shoeHex?: number;
  accentHex?: number;
  hairStyle?: HumanHairStyle;
  heightScale?: number;
  buildScale?: number;
  hasBackpack?: boolean;
  hasPhoneCamera?: boolean;
  hasLantern?: boolean;
  hasDrum?: boolean;
  hasCeremonialRobe?: boolean;
  castShadow?: boolean;
}

export interface HyperRealisticHumanActor {
  root: THREE.Group;
  pelvisGroup: THREE.Group;
  chestGroup: THREE.Group;
  neckHeadGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  torsoMat: THREE.MeshStandardMaterial;
  robeMat: THREE.MeshStandardMaterial | null;
  phoneScreen: THREE.Mesh | null;
  flashBulb: THREE.Mesh | null;
  flashMat: THREE.MeshBasicMaterial | null;
  lanternOrb: THREE.Mesh | null;
  lanternMat: THREE.MeshStandardMaterial | null;
  drumGroup: THREE.Group | null;
  heightScale: number;
}

export interface HumanGeometryPool {
  pelvisGeo: THREE.BufferGeometry;
  torsoGeo: THREE.BufferGeometry;
  collarGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  noseGeo: THREE.BufferGeometry;
  eyeWhiteGeo: THREE.BufferGeometry;
  irisGeo: THREE.BufferGeometry;
  browGeo: THREE.BufferGeometry;
  hairShortGeo: THREE.BufferGeometry;
  hairLongBackGeo: THREE.BufferGeometry;
  hairBunGeo: THREE.BufferGeometry;
  beanieGeo: THREE.BufferGeometry;
  flowerCrownGeo: THREE.BufferGeometry;
  headbandGeo: THREE.BufferGeometry;
  upperArmGeo: THREE.BufferGeometry;
  forearmGeo: THREE.BufferGeometry;
  handGeo: THREE.BufferGeometry;
  thighGeo: THREE.BufferGeometry;
  shinGeo: THREE.BufferGeometry;
  shoeGeo: THREE.BufferGeometry;
  shoeSoleGeo: THREE.BufferGeometry;
  backpackGeo: THREE.BufferGeometry;
  phoneGeo: THREE.BufferGeometry;
  flashGeo: THREE.BufferGeometry;
  lanternGeo: THREE.BufferGeometry;
  drumGeo: THREE.BufferGeometry;
  robeHemGeo: THREE.BufferGeometry;
  eyeWhiteMat: THREE.MeshStandardMaterial;
  irisMat: THREE.MeshStandardMaterial;
  shoeSoleMat: THREE.MeshStandardMaterial;
  phoneBodyMat: THREE.MeshStandardMaterial;
  phoneScreenMat: THREE.MeshBasicMaterial;
  skinMats: THREE.MeshStandardMaterial[];
  hairMats: THREE.MeshStandardMaterial[];
  pantsMats: THREE.MeshStandardMaterial[];
  shoeMats: THREE.MeshStandardMaterial[];
  trackedMaterials: THREE.Material[];
  dispose: () => void;
}

const SKIN_TONES = [0xf6d2b8, 0xe8b996, 0xd49b72, 0xb87a4e, 0x8d5524, 0x5c381c];
const HAIR_TONES = [0x1c1917, 0x3b2618, 0x6b4226, 0xb5894c, 0x7c2d12, 0x9ca3af];
const PANTS_TONES = [0x1e293b, 0x334155, 0x27272a, 0x42362a, 0x1f3a52];
const SHOE_TONES = [0x18181b, 0x3f2a1d, 0x475569, 0x78350f];
const SHIRT_TONES = [
  0x2563eb, 0xdc2626, 0x059669, 0xd97706, 0x7c3aed, 0x0f766e, 0xe11d48, 0x0284c7, 0x475569, 0xf59e0b,
];

function randSeeded(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function createHumanGeometryPool(): HumanGeometryPool {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Sculpted anatomical segments
  const pelvisGeo = trackG(new THREE.CapsuleGeometry(0.145, 0.09, 6, 12));
  pelvisGeo.scale(1.18, 0.85, 0.78);

  const torsoGeo = trackG(new THREE.CylinderGeometry(0.195, 0.15, 0.44, 14));
  torsoGeo.scale(1.06, 1.0, 0.68);
  torsoGeo.translate(0, 0.22, 0);

  const collarGeo = trackG(new THREE.TorusGeometry(0.088, 0.022, 6, 14));
  collarGeo.rotateX(Math.PI / 2);

  const neckGeo = trackG(new THREE.CylinderGeometry(0.052, 0.06, 0.12, 10));
  neckGeo.translate(0, 0.05, 0);

  const headGeo = trackG(new THREE.SphereGeometry(0.118, 14, 12));
  headGeo.scale(0.92, 1.08, 0.98);

  const noseGeo = trackG(new THREE.ConeGeometry(0.019, 0.044, 6));
  noseGeo.rotateX(Math.PI * 0.42);

  const eyeWhiteGeo = trackG(new THREE.SphereGeometry(0.015, 8, 6));
  eyeWhiteGeo.scale(1.1, 0.82, 0.7);
  const irisGeo = trackG(new THREE.SphereGeometry(0.0085, 6, 6));
  const browGeo = trackG(new THREE.BoxGeometry(0.034, 0.008, 0.012));

  const hairShortGeo = trackG(new THREE.SphereGeometry(0.123, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62));
  hairShortGeo.scale(0.95, 1.06, 1.02);

  const hairLongBackGeo = trackG(new THREE.CapsuleGeometry(0.095, 0.21, 5, 10));
  hairLongBackGeo.scale(1.06, 1.0, 0.62);

  const hairBunGeo = trackG(new THREE.SphereGeometry(0.055, 8, 8));
  const beanieGeo = trackG(new THREE.SphereGeometry(0.128, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const flowerCrownGeo = trackG(new THREE.TorusGeometry(0.122, 0.022, 6, 16));
  flowerCrownGeo.rotateX(Math.PI / 2);
  const headbandGeo = trackG(new THREE.TorusGeometry(0.118, 0.013, 6, 16));
  headbandGeo.rotateX(Math.PI / 2);

  const upperArmGeo = trackG(new THREE.CapsuleGeometry(0.046, 0.19, 5, 10));
  upperArmGeo.translate(0, -0.12, 0);

  const forearmGeo = trackG(new THREE.CapsuleGeometry(0.039, 0.18, 5, 10));
  forearmGeo.translate(0, -0.11, 0);

  const handGeo = trackG(new THREE.SphereGeometry(0.036, 8, 6));
  handGeo.scale(0.85, 1.25, 0.68);

  const thighGeo = trackG(new THREE.CapsuleGeometry(0.068, 0.26, 6, 10));
  thighGeo.translate(0, -0.18, 0);

  const shinGeo = trackG(new THREE.CapsuleGeometry(0.054, 0.28, 6, 10));
  shinGeo.translate(0, -0.19, 0);

  const shoeGeo = trackG(new THREE.CapsuleGeometry(0.048, 0.12, 5, 8));
  shoeGeo.rotateX(Math.PI / 2);
  shoeGeo.scale(1.05, 0.72, 1.0);

  const shoeSoleGeo = trackG(new THREE.BoxGeometry(0.095, 0.022, 0.22));

  const backpackGeo = trackG(new THREE.CapsuleGeometry(0.11, 0.24, 6, 10));
  backpackGeo.scale(1.15, 1.0, 0.75);

  const phoneGeo = trackG(new THREE.BoxGeometry(0.072, 0.132, 0.014));
  const flashGeo = trackG(new THREE.SphereGeometry(0.11, 8, 6));
  const lanternGeo = trackG(new THREE.CylinderGeometry(0.06, 0.075, 0.16, 8));
  const drumGeo = trackG(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 12));
  const robeHemGeo = trackG(new THREE.CylinderGeometry(0.165, 0.24, 0.56, 14, 1, true));

  const eyeWhiteMat = trackM(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }));
  const irisMat = trackM(new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.2 }));
  const shoeSoleMat = trackM(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }));
  const phoneBodyMat = trackM(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.75 })
  );
  const phoneScreenMat = trackM(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));

  const skinMats = SKIN_TONES.map((c) =>
    trackM(new THREE.MeshStandardMaterial({ color: c, roughness: 0.58, metalness: 0.02 }))
  );
  const hairMats = HAIR_TONES.map((c) =>
    trackM(new THREE.MeshStandardMaterial({ color: c, roughness: 0.76, metalness: 0.06 }))
  );
  const pantsMats = PANTS_TONES.map((c) =>
    trackM(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, metalness: 0.02 }))
  );
  const shoeMats = SHOE_TONES.map((c) =>
    trackM(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.08 }))
  );

  return {
    pelvisGeo,
    torsoGeo,
    collarGeo,
    neckGeo,
    headGeo,
    noseGeo,
    eyeWhiteGeo,
    irisGeo,
    browGeo,
    hairShortGeo,
    hairLongBackGeo,
    hairBunGeo,
    beanieGeo,
    flowerCrownGeo,
    headbandGeo,
    upperArmGeo,
    forearmGeo,
    handGeo,
    thighGeo,
    shinGeo,
    shoeGeo,
    shoeSoleGeo,
    backpackGeo,
    phoneGeo,
    flashGeo,
    lanternGeo,
    drumGeo,
    robeHemGeo,
    eyeWhiteMat,
    irisMat,
    shoeSoleMat,
    phoneBodyMat,
    phoneScreenMat,
    skinMats,
    hairMats,
    pantsMats,
    shoeMats,
    trackedMaterials: mats,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export function createHyperRealisticHumanMesh(
  pool: HumanGeometryPool,
  options: HyperRealisticHumanOptions = {}
): HyperRealisticHumanActor {
  const seed = options.seed ?? 1;
  const castShadow = options.castShadow ?? false;
  const heightScale = options.heightScale ?? 0.94 + randSeeded(seed * 3.1) * 0.14;
  const buildScale = options.buildScale ?? 0.92 + randSeeded(seed * 5.7) * 0.16;

  const skinMat =
    options.skinHex !== undefined
      ? (() => {
          const m = new THREE.MeshStandardMaterial({ color: options.skinHex, roughness: 0.58 });
          pool.trackedMaterials.push(m);
          return m;
        })()
      : pool.skinMats[Math.floor(randSeeded(seed * 7.3) * pool.skinMats.length) % pool.skinMats.length];

  const hairMat =
    options.hairHex !== undefined
      ? (() => {
          const m = new THREE.MeshStandardMaterial({ color: options.hairHex, roughness: 0.76 });
          pool.trackedMaterials.push(m);
          return m;
        })()
      : pool.hairMats[Math.floor(randSeeded(seed * 11.1) * pool.hairMats.length) % pool.hairMats.length];

  const pantsMat =
    options.pantsHex !== undefined
      ? (() => {
          const m = new THREE.MeshStandardMaterial({ color: options.pantsHex, roughness: 0.86 });
          pool.trackedMaterials.push(m);
          return m;
        })()
      : pool.pantsMats[Math.floor(randSeeded(seed * 13.7) * pool.pantsMats.length) % pool.pantsMats.length];

  const shoeMat =
    options.shoeHex !== undefined
      ? (() => {
          const m = new THREE.MeshStandardMaterial({ color: options.shoeHex, roughness: 0.45 });
          pool.trackedMaterials.push(m);
          return m;
        })()
      : pool.shoeMats[Math.floor(randSeeded(seed * 17.3) * pool.shoeMats.length) % pool.shoeMats.length];

  const shirtHex =
    options.shirtHex ?? SHIRT_TONES[Math.floor(randSeeded(seed * 19.9) * SHIRT_TONES.length) % SHIRT_TONES.length];
  const torsoMat = new THREE.MeshStandardMaterial({
    color: shirtHex,
    roughness: 0.82,
    metalness: 0.03,
  });
  pool.trackedMaterials.push(torsoMat);

  const accentColor = options.accentHex ?? 0xf59e0b;
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.65,
    metalness: 0.1,
  });
  pool.trackedMaterials.push(accentMat);

  const root = new THREE.Group();
  root.scale.set(buildScale, heightScale, buildScale);

  // Pelvis root sits at ~0.88m hip height (standing feet rest squarely at y = 0.0)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.86, 0);
  root.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(pool.pelvisGeo, pantsMat);
  pelvisMesh.castShadow = castShadow;
  pelvisGroup.add(pelvisMesh);

  let robeMat: THREE.MeshStandardMaterial | null = null;
  if (options.hasCeremonialRobe) {
    robeMat = new THREE.MeshStandardMaterial({
      color: shirtHex,
      roughness: 0.84,
      side: THREE.DoubleSide,
    });
    pool.trackedMaterials.push(robeMat);
    const robe = new THREE.Mesh(pool.robeHemGeo, robeMat);
    robe.position.set(0, -0.26, 0);
    robe.castShadow = castShadow;
    pelvisGroup.add(robe);
  }

  // Upper Torso & Chest
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.06, 0);
  pelvisGroup.add(chestGroup);

  const torsoMesh = new THREE.Mesh(pool.torsoGeo, torsoMat);
  torsoMesh.castShadow = castShadow;
  torsoMesh.receiveShadow = true;
  chestGroup.add(torsoMesh);

  const collarMesh = new THREE.Mesh(pool.collarGeo, accentMat);
  collarMesh.position.set(0, 0.435, 0);
  chestGroup.add(collarMesh);

  if (options.hasBackpack) {
    const pack = new THREE.Mesh(pool.backpackGeo, accentMat);
    pack.position.set(0, 0.25, -0.155);
    pack.castShadow = castShadow;
    chestGroup.add(pack);
  }

  // Neck & Head with anatomical facial details
  const neckHeadGroup = new THREE.Group();
  neckHeadGroup.position.set(0, 0.44, 0);
  chestGroup.add(neckHeadGroup);

  const neckMesh = new THREE.Mesh(pool.neckGeo, skinMat);
  neckHeadGroup.add(neckMesh);

  const headMesh = new THREE.Mesh(pool.headGeo, skinMat);
  headMesh.position.set(0, 0.19, 0.01);
  headMesh.castShadow = castShadow;
  neckHeadGroup.add(headMesh);

  const nose = new THREE.Mesh(pool.noseGeo, skinMat);
  nose.position.set(0, 0.185, 0.112);
  neckHeadGroup.add(nose);

  [-0.036, 0.036].forEach((ex) => {
    const eyeW = new THREE.Mesh(pool.eyeWhiteGeo, pool.eyeWhiteMat);
    eyeW.position.set(ex, 0.208, 0.098);
    neckHeadGroup.add(eyeW);

    const iris = new THREE.Mesh(pool.irisGeo, pool.irisMat);
    iris.position.set(ex, 0.208, 0.106);
    neckHeadGroup.add(iris);

    const brow = new THREE.Mesh(pool.browGeo, hairMat);
    brow.position.set(ex, 0.232, 0.102);
    neckHeadGroup.add(brow);
  });

  // Hair / Headwear
  const style: HumanHairStyle =
    options.hairStyle ??
    (['short', 'long', 'bun', 'short'] as HumanHairStyle[])[
      Math.floor(randSeeded(seed * 23.3) * 4) % 4
    ];

  if (style === 'beanie') {
    const beanie = new THREE.Mesh(pool.beanieGeo, accentMat);
    beanie.position.set(0, 0.215, 0.005);
    neckHeadGroup.add(beanie);
  } else {
    const hairTop = new THREE.Mesh(pool.hairShortGeo, hairMat);
    hairTop.position.set(0, 0.205, 0.004);
    neckHeadGroup.add(hairTop);

    if (style === 'long') {
      const hairBack = new THREE.Mesh(pool.hairLongBackGeo, hairMat);
      hairBack.position.set(0, 0.11, -0.072);
      neckHeadGroup.add(hairBack);
    } else if (style === 'bun') {
      const bun = new THREE.Mesh(pool.hairBunGeo, hairMat);
      bun.position.set(0, 0.255, -0.105);
      neckHeadGroup.add(bun);
    } else if (style === 'flower_crown') {
      const crown = new THREE.Mesh(pool.flowerCrownGeo, accentMat);
      crown.position.set(0, 0.25, 0.005);
      neckHeadGroup.add(crown);
    } else if (style === 'headband') {
      const band = new THREE.Mesh(pool.headbandGeo, accentMat);
      band.position.set(0, 0.238, 0.008);
      neckHeadGroup.add(band);
    }
  }

  // Two-Segment Articulated Arms
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 0.4, 0);
    chestGroup.add(shoulder);

    const upper = new THREE.Mesh(pool.upperArmGeo, torsoMat);
    upper.castShadow = castShadow;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.24, 0);
    shoulder.add(elbow);

    const lower = new THREE.Mesh(pool.forearmGeo, skinMat);
    lower.castShadow = castShadow;
    elbow.add(lower);

    const hand = new THREE.Mesh(pool.handGeo, skinMat);
    hand.position.set(0, -0.24, 0);
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Two-Segment Articulated Legs (thigh 0.36 + shin 0.38 + foot 0.12 = 0.86m)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.04, 0);
    pelvisGroup.add(hip);

    const thigh = new THREE.Mesh(pool.thighGeo, pantsMat);
    thigh.castShadow = castShadow;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.37, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(pool.shinGeo, pantsMat);
    shin.castShadow = castShadow;
    knee.add(shin);

    const shoe = new THREE.Mesh(pool.shoeGeo, shoeMat);
    shoe.position.set(0, -0.39, 0.042);
    shoe.castShadow = castShadow;
    knee.add(shoe);

    const sole = new THREE.Mesh(pool.shoeSoleGeo, pool.shoeSoleMat);
    sole.position.set(0, -0.43, 0.042);
    knee.add(sole);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Optional Handheld Props
  let phoneScreen: THREE.Mesh | null = null;
  let flashBulb: THREE.Mesh | null = null;
  let flashMat: THREE.MeshBasicMaterial | null = null;

  if (options.hasPhoneCamera) {
    const phoneBody = new THREE.Mesh(pool.phoneGeo, pool.phoneBodyMat);
    phoneBody.position.set(0, -0.25, 0.04);
    rightArm.elbow.add(phoneBody);

    phoneScreen = new THREE.Mesh(pool.phoneGeo, pool.phoneScreenMat);
    phoneScreen.scale.set(0.82, 0.84, 0.4);
    phoneScreen.position.set(0, -0.25, 0.046);
    phoneScreen.visible = false;
    rightArm.elbow.add(phoneScreen);

    flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
    });
    pool.trackedMaterials.push(flashMat);
    flashBulb = new THREE.Mesh(pool.flashGeo, flashMat);
    flashBulb.position.set(0, -0.24, 0.11);
    flashBulb.visible = false;
    rightArm.elbow.add(flashBulb);
  }

  let lanternOrb: THREE.Mesh | null = null;
  let lanternMat: THREE.MeshStandardMaterial | null = null;
  if (options.hasLantern) {
    lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: accentColor,
      emissiveIntensity: 0.15,
      roughness: 0.35,
    });
    pool.trackedMaterials.push(lanternMat);
    lanternOrb = new THREE.Mesh(pool.lanternGeo, lanternMat);
    lanternOrb.position.set(0, -0.34, 0.05);
    leftArm.elbow.add(lanternOrb);
  }

  let drumGroup: THREE.Group | null = null;
  if (options.hasDrum) {
    drumGroup = new THREE.Group();
    const drumMesh = new THREE.Mesh(pool.drumGeo, accentMat);
    drumMesh.rotation.z = Math.PI * 0.42;
    drumGroup.add(drumMesh);
    drumGroup.position.set(-0.08, 0.14, 0.22);
    chestGroup.add(drumGroup);
  }

  return {
    root,
    pelvisGroup,
    chestGroup,
    neckHeadGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    torsoMat,
    robeMat,
    phoneScreen,
    flashBulb,
    flashMat,
    lanternOrb,
    lanternMat,
    drumGroup,
    heightScale,
  };
}

export interface HumanAnimParams {
  mode: HumanBehaviorMode;
  elapsedSec: number;
  walkPhase: number;
  phaseOffset?: number;
  lookPitchRad?: number;
  lookYawOffsetRad?: number;
}

/**
 * Animates a hyper-realistic articulated human with zero object allocations.
 */
export function animateHyperRealisticHuman(
  actor: HyperRealisticHumanActor,
  { mode, elapsedSec, walkPhase, phaseOffset = 0, lookPitchRad = 0, lookYawOffsetRad = 0 }: HumanAnimParams
): void {
  const breathe = Math.sin(elapsedSec * 2.1 + phaseOffset) * 0.018;

  if (mode === 'walk') {
    const hipSwing = Math.sin(walkPhase) * 0.44;
    const leftKneeBend = Math.max(0, Math.sin(walkPhase - 0.52)) * 0.78 + 0.06;
    const rightKneeBend = Math.max(0, Math.sin(walkPhase + Math.PI - 0.52)) * 0.78 + 0.06;
    const armSwing = Math.sin(walkPhase) * 0.38;

    actor.pelvisGroup.position.y = 0.855 + Math.abs(Math.sin(walkPhase)) * 0.032;
    actor.pelvisGroup.rotation.set(0.03, Math.cos(walkPhase) * 0.04, 0);
    actor.chestGroup.rotation.set(0.03 + breathe, -Math.cos(walkPhase) * 0.055, 0);
    actor.neckHeadGroup.rotation.set(-0.02 + lookPitchRad, lookYawOffsetRad * 0.4, 0);

    actor.leftHip.rotation.x = hipSwing;
    actor.rightHip.rotation.x = -hipSwing;
    actor.leftKnee.rotation.x = leftKneeBend;
    actor.rightKnee.rotation.x = rightKneeBend;

    actor.leftShoulder.rotation.set(-armSwing, 0, 0.06);
    actor.rightShoulder.rotation.set(armSwing, 0, -0.06);
    actor.leftElbow.rotation.x = -0.22 - Math.max(0, -armSwing) * 0.45;
    actor.rightElbow.rotation.x = -0.22 - Math.max(0, armSwing) * 0.45;
    return;
  }

  // Grounded neutral legs for non-walking modes
  actor.leftHip.rotation.x = 0;
  actor.rightHip.rotation.x = 0;
  actor.leftKnee.rotation.x = 0.04;
  actor.rightKnee.rotation.x = 0.04;
  actor.pelvisGroup.rotation.set(0, 0, 0);

  if (mode === 'idle_talk') {
    const gesture = Math.sin(elapsedSec * 2.6 + phaseOffset);
    const nod = Math.sin(elapsedSec * 3.4 + phaseOffset * 1.7) * 0.065;
    actor.pelvisGroup.position.y = 0.86;
    actor.pelvisGroup.rotation.z = Math.sin(elapsedSec * 0.8 + phaseOffset) * 0.025;
    actor.chestGroup.rotation.set(breathe, Math.sin(elapsedSec * 1.1 + phaseOffset) * 0.06, 0);
    actor.neckHeadGroup.rotation.set(nod + lookPitchRad, lookYawOffsetRad + Math.sin(elapsedSec * 0.9 + phaseOffset) * 0.14, 0);
    actor.leftShoulder.rotation.set(-0.18 + gesture * 0.14, 0, 0.08);
    actor.leftElbow.rotation.x = -0.62 - Math.abs(gesture) * 0.25;
    actor.rightShoulder.rotation.set(-0.24 - gesture * 0.16, 0, -0.08);
    actor.rightElbow.rotation.x = -0.78 + gesture * 0.24;
  } else if (mode === 'observe_sun') {
    const sway = Math.sin(elapsedSec * 1.0 + phaseOffset) * 0.03;
    actor.pelvisGroup.position.y = 0.86;
    actor.chestGroup.rotation.set(-0.04 + breathe, sway, 0);
    actor.neckHeadGroup.rotation.set(lookPitchRad !== 0 ? lookPitchRad : -0.26, lookYawOffsetRad, 0);
    actor.leftShoulder.rotation.set(-0.1, 0, 0.07);
    actor.leftElbow.rotation.x = -0.28;
    // Right hand optionally shading eyes or resting naturally
    actor.rightShoulder.rotation.set(-0.22, 0, -0.08);
    actor.rightElbow.rotation.x = -0.45 + Math.sin(elapsedSec * 0.7 + phaseOffset) * 0.08;
  } else if (mode === 'record_camera') {
    const micro = Math.sin(elapsedSec * 1.6 + phaseOffset) * 0.03;
    actor.pelvisGroup.position.y = 0.86;
    actor.chestGroup.rotation.set(-0.03 + breathe, 0, 0);
    actor.neckHeadGroup.rotation.set(lookPitchRad !== 0 ? lookPitchRad : -0.18, lookYawOffsetRad, 0);
    actor.rightShoulder.rotation.set(-1.12 + micro, -0.12, -0.06);
    actor.rightElbow.rotation.x = -0.95;
    actor.leftShoulder.rotation.set(-0.78 + micro, 0.22, 0.08);
    actor.leftElbow.rotation.x = -0.9;
  } else if (mode === 'dance_ritual') {
    const beat = Math.sin(elapsedSec * 4.4 + phaseOffset);
    const bounce = Math.abs(beat) * 0.055;
    actor.pelvisGroup.position.y = 0.82 - bounce;
    actor.leftKnee.rotation.x = 0.18 + bounce * 2.2;
    actor.rightKnee.rotation.x = 0.18 + bounce * 2.2;
    actor.leftHip.rotation.x = -0.1 - bounce;
    actor.rightHip.rotation.x = -0.1 - bounce;
    actor.chestGroup.rotation.set(0.05 + breathe, Math.sin(elapsedSec * 2.2 + phaseOffset) * 0.14, 0);
    actor.neckHeadGroup.rotation.set(-0.08 + beat * 0.05, lookYawOffsetRad, 0);
    if (actor.drumGroup) {
      actor.leftShoulder.rotation.set(-0.65, 0.25, 0.1);
      actor.leftElbow.rotation.x = -0.85;
      actor.rightShoulder.rotation.set(-0.75 + beat * 0.28, -0.2, -0.08);
      actor.rightElbow.rotation.x = -0.7 - Math.abs(beat) * 0.35;
    } else {
      actor.leftShoulder.rotation.set(-0.85 + beat * 0.35, 0, 0.24);
      actor.rightShoulder.rotation.set(-0.85 - beat * 0.35, 0, -0.24);
      actor.leftElbow.rotation.x = -0.65;
      actor.rightElbow.rotation.x = -0.65;
    }
  } else {
    // sit_rest
    actor.pelvisGroup.position.y = 0.46;
    actor.leftHip.rotation.x = -1.28;
    actor.rightHip.rotation.x = -1.28;
    actor.leftKnee.rotation.x = 1.32;
    actor.rightKnee.rotation.x = 1.32;
    actor.chestGroup.rotation.set(0.14 + breathe, 0, 0);
    actor.neckHeadGroup.rotation.set(0.12, Math.sin(elapsedSec * 0.5 + phaseOffset) * 0.12, 0);
    actor.leftShoulder.rotation.set(-0.45, 0.15, 0.08);
    actor.leftElbow.rotation.x = -0.7;
    actor.rightShoulder.rotation.set(-0.45, -0.15, -0.08);
    actor.rightElbow.rotation.x = -0.7;
  }
}
