import * as THREE from 'three';
import { RealCityBuilding, RealCityData, RealCityPolygonFeature, RealCityRoad } from '../types/solar';
import { RealCityGeographyProfile } from '../services/realCityGeographyService';

export interface SantosCoastWaterfrontController {
  isInsideWater: (x: number, z: number, margin?: number) => boolean;
  updateWaterfront: (elapsedSec: number, deltaSec: number, polesOn: boolean) => void;
}

const SANTOS_CANAL_X = [-340, -145, 145, 340];
const SANTOS_ZONES = {
  beachfrontAvenueZ: -26,
  parkNorthZ: -17,
  parkSouthZ: 10,
  bikeLaneNorthZ: 10.2,
  bikeLaneSouthZ: 14.0,
  calcadaoNorthZ: 14.0,
  calcadaoSouthZ: 25.5,
  sandNorthZ: 25.5,
  wetSandNorthZ: 78.0,
  shorelineZ: 93.0,
};

function createSantosMosaicTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7e5e4';
  ctx.fillRect(0, 0, size, size);

  // Calçadão geométrico típico da Orla de Santos (faixas em zigue-zague / pedra portuguesa preta e bege)
  const stripeCount = 4;
  const bandH = size / stripeCount;
  for (let r = 0; r < stripeCount; r++) {
    const yBase = r * bandH;
    ctx.fillStyle = r % 2 === 0 ? '#1e293b' : '#475569';
    ctx.beginPath();
    ctx.moveTo(0, yBase + bandH * 0.18);
    for (let x = 0; x <= size; x += 32) {
      const zig = (Math.floor(x / 32) % 2 === 0 ? 1 : -1) * (bandH * 0.18);
      ctx.lineTo(x, yBase + bandH * 0.25 + zig);
    }
    for (let x = size; x >= 0; x -= 32) {
      const zig = (Math.floor(x / 32) % 2 === 0 ? 1 : -1) * (bandH * 0.18);
      ctx.lineTo(x, yBase + bandH * 0.52 + zig);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Subtle natural stone grain speckles
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 420; i++) {
    const px = ((i * 73) % 251);
    const py = ((i * 137) % 251);
    ctx.fillRect(px, py, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(95, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSantosSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#ebd39e');
  grad.addColorStop(0.68, '#e3c485');
  grad.addColorStop(0.84, '#cfa968'); // Compact wet sand band (Areia batida de Santos!)
  grad.addColorStop(1.0, '#b58d52');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal tide ripples & sand grains
  for (let i = 0; i < 16; i++) {
    ctx.strokeStyle = i > 10 ? 'rgba(120, 83, 40, 0.16)' : 'rgba(255, 245, 215, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const y = (i / 16) * size;
    for (let x = 0; x <= size; x += 16) {
      const wave = Math.sin((x / size) * Math.PI * 4 + i) * 2.5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 95, 45, 0.08)' : 'rgba(255, 250, 230, 0.1)';
    ctx.fillRect((i * 89) % size, (i * 53) % size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(36, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSantosCoastBuildingTextures(maxAnisotropy: number): {
  dayMaps: THREE.CanvasTexture[];
  emissiveMaps: THREE.CanvasTexture[];
} {
  const palettes = [
    { wall: '#f1f5f9', slab: '#cbd5e1', glass: '#38bdf8', balcony: '#94a3b8', lit: '#fef08a' },
    { wall: '#f5ebe0', slab: '#d6ccc2', glass: '#0284c7', balcony: '#a8a29e', lit: '#fde68a' },
    { wall: '#e2e8f0', slab: '#94a3b8', glass: '#0369a1', balcony: '#64748b', lit: '#fef3c7' },
    { wall: '#fef3c7', slab: '#d97706', glass: '#0f172a', balcony: '#b45309', lit: '#fed7aa' },
  ];

  const dayMaps: THREE.CanvasTexture[] = [];
  const emissiveMaps: THREE.CanvasTexture[] = [];

  for (let s = 0; s < palettes.length; s++) {
    const p = palettes[s];
    const size = 256;
    const dCan = document.createElement('canvas');
    dCan.width = size;
    dCan.height = size;
    const dCtx = dCan.getContext('2d')!;

    const eCan = document.createElement('canvas');
    eCan.width = size;
    eCan.height = size;
    const eCtx = eCan.getContext('2d')!;

    dCtx.fillStyle = p.wall;
    dCtx.fillRect(0, 0, size, size);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, size, size);

    const cols = 4;
    const rows = 8;
    const cw = size / cols;
    const ch = size / rows;

    for (let r = 0; r < rows; r++) {
      // Floor slab / balcony horizontal architectural cornice band
      dCtx.fillStyle = p.slab;
      dCtx.fillRect(0, r * ch, size, 4);

      for (let c = 0; c < cols; c++) {
        const wx = c * cw + 6;
        const wy = r * ch + 5;
        const ww = cw - 12;
        const wh = ch - 11;

        // Window recess + glass
        dCtx.fillStyle = '#334155';
        dCtx.fillRect(wx - 1.5, wy - 1.5, ww + 3, wh + 3);
        dCtx.fillStyle = p.glass;
        dCtx.fillRect(wx, wy, ww, wh);

        // Glass balcony railing bar across lower half
        dCtx.fillStyle = p.balcony;
        dCtx.fillRect(wx - 2, wy + wh * 0.62, ww + 4, 3);

        const hash = Math.abs(Math.sin((s + 1) * 23.1 + r * 9.3 + c * 15.7));
        if (hash > 0.25) {
          eCtx.fillStyle = p.lit;
          eCtx.fillRect(wx, wy, ww, wh * 0.72);
        }
      }
    }

    const dTex = new THREE.CanvasTexture(dCan);
    dTex.wrapS = THREE.RepeatWrapping;
    dTex.wrapT = THREE.RepeatWrapping;
    dTex.colorSpace = THREE.SRGBColorSpace;
    dTex.anisotropy = maxAnisotropy;
    dayMaps.push(dTex);

    const eTex = new THREE.CanvasTexture(eCan);
    eTex.wrapS = THREE.RepeatWrapping;
    eTex.wrapT = THREE.RepeatWrapping;
    eTex.colorSpace = THREE.SRGBColorSpace;
    eTex.anisotropy = maxAnisotropy;
    emissiveMaps.push(eTex);
  }

  return { dayMaps, emissiveMaps };
}

/**
 * Prepares Santos Litoral OSM/fallback city data:
 * - Clears buildings from the beach, Jardim da Orla park, waterfront promenade, and drainage canals
 * - Adds iconic Santos beachfront avenues, ciclovia, calçadão, park paths, and coastal apartment high-rises
 */
export function prepareSantosCoastData(
  data: RealCityData,
  profile: RealCityGeographyProfile
): RealCityData {
  if (profile.profileId !== 'santos_litoral_50km') return data;

  const isNearCanal = (x: number, pad = 10) =>
    SANTOS_CANAL_X.some((cx) => Math.abs(x - cx) < 7.5 + pad);

  const keptBuildings: RealCityBuilding[] = [];
  for (let i = 0; i < data.buildings.length; i++) {
    const b = data.buildings[i];
    const halfZ = (b.maxZ - b.minZ) * 0.5;
    const halfX = (b.maxX - b.minX) * 0.5;
    // Keep city buildings strictly north of Av. da Orla (z <= -37m) and clear of Canals
    if (b.cz + halfZ > -36.5) continue;
    if (isNearCanal(b.cx, halfX + 3)) continue;
    keptBuildings.push(b);
  }

  // Ensure iconic Santos beachfront skyline towers exist along Av. Vicente de Carvalho / Pres. Wilson
  // (plus second row in Gonzaga/Boqueirão) if OSM didn't already populate dense front-line towers
  const hasFrontlineTowers =
    keptBuildings.filter((b) => b.cz >= -85 && b.cz <= -36 && Math.abs(b.cx) <= 280).length >= 16;

  if (!hasFrontlineTowers) {
    const blocks = [
      { xStart: -440, xEnd: -360 },
      { xStart: -318, xEnd: -168 },
      { xStart: -122, xEnd: -22 },
      { xStart: 22, xEnd: 122 },
      { xStart: 168, xEnd: 318 },
      { xStart: 360, xEnd: 460 },
    ];
    let idx = 0;
    const santosTowerNames = [
      'Edifício Atlântico Gonzaga',
      'Residencial Jardim da Orla',
      'Torre Boqueirão',
      'Edifício Costa Dourada',
      'Miramar Praia Palace',
      'Torre Embaré Vista Mar',
      'Edifício José Menino (Inclinado)',
      'Residencial Ponta da Praia',
    ];
    blocks.forEach((blk) => {
      for (let bx = blk.xStart + 18; bx <= blk.xEnd - 18; bx += 34) {
        [ -55, -106, -158 ].forEach((bz, rowIdx) => {
          const skipChance = Math.abs(Math.sin(bx * 0.31 + bz * 0.17));
          if (rowIdx === 2 && skipChance < 0.25) return;
          const w = 18 + (idx % 4) * 2.5;
          const d = 14 + ((idx + rowIdx) % 3) * 2.2;
          const h =
            rowIdx === 0
              ? 36 + ((idx * 7) % 28)
              : rowIdx === 1
                ? 42 + ((idx * 11) % 32)
                : 28 + ((idx * 5) % 26);

          // Avoid overlapping any kept OSM building
          const overlaps = keptBuildings.some(
            (kb) => Math.abs(kb.cx - bx) < w * 0.7 + 8 && Math.abs(kb.cz - bz) < d * 0.7 + 8
          );
          if (overlaps) return;

          keptBuildings.push({
            id: `santos_orla_${idx}`,
            name: santosTowerNames[idx % santosTowerNames.length],
            polygon: [
              [bx - w / 2, bz - d / 2],
              [bx + w / 2, bz - d / 2],
              [bx + w / 2, bz + d / 2],
              [bx - w / 2, bz + d / 2],
            ],
            height: h,
            levels: Math.max(8, Math.round(h / 3.1)),
            styleIdx: idx % 4,
            minX: bx - w / 2,
            maxX: bx + w / 2,
            minZ: bz - d / 2,
            maxZ: bz + d / 2,
            cx: bx,
            cz: bz,
          });
          idx++;
        });
      }
    });
  }

  // Enrich road & promenade network so living traffic (cars, buses, bikes, pedestrians) flows naturally
  const santosRoads: RealCityRoad[] = data.roads.filter((r) => {
    // Filter out OSM service/path stubs that run straight into the sea
    return !r.points.every(([, pz]) => pz > 28);
  });

  // 1. Av. Presidente Wilson / Av. Vicente de Carvalho (main divided coastal boulevard)
  santosRoads.push({
    id: 'santos_av_orla_norte',
    points: [
      [-620, -29.5],
      [-240, -29.5],
      [0, -29.5],
      [240, -29.5],
      [620, -29.5],
    ],
    width: 7.2,
    kind: 'primary',
  });
  santosRoads.push({
    id: 'santos_av_orla_sul',
    points: [
      [-620, -21.5],
      [-240, -21.5],
      [0, -21.5],
      [240, -21.5],
      [620, -21.5],
    ],
    width: 7.2,
    kind: 'primary',
  });

  // 2. Av. Ana Costa (eixo icônico até a Praça das Bandeiras)
  santosRoads.push({
    id: 'santos_av_ana_costa',
    points: [
      [0, -420],
      [0, -180],
      [0, -34],
    ],
    width: 11,
    kind: 'primary',
  });

  // 3. Ciclovia da Orla (bikes & rollers) & Calçadão da Praia (pedestres 0-120 anos)
  santosRoads.push({
    id: 'santos_ciclovia_orla',
    points: [
      [-580, 12.1],
      [-220, 12.1],
      [0, 12.1],
      [220, 12.1],
      [580, 12.1],
    ],
    width: 3.8,
    kind: 'pedestrian',
  });
  santosRoads.push({
    id: 'santos_calcadao_orla',
    points: [
      [-560, 20.0],
      [-200, 20.0],
      [0, 20.0],
      [200, 20.0],
      [560, 20.0],
    ],
    width: 4.4,
    kind: 'pedestrian',
  });
  // Alamedas internas do Jardim da Orla
  santosRoads.push({
    id: 'santos_jardim_alameda',
    points: [
      [-480, -3.5],
      [-150, -3.5],
      [0, -3.5],
      [150, -3.5],
      [480, -3.5],
    ],
    width: 4.0,
    kind: 'pedestrian',
  });

  // 4. Emissário Submarino Pier walkway
  santosRoads.push({
    id: 'santos_emissario_walk',
    points: [
      [-430, 18],
      [-430, 110],
      [-430, 205],
    ],
    width: 4.2,
    kind: 'pedestrian',
  });

  const santosParks: RealCityPolygonFeature[] = [
    ...data.parks,
    {
      id: 'santos_jardim_da_orla',
      polygon: [
        [-600, -16],
        [600, -16],
        [600, 9.5],
        [-600, 9.5],
      ],
    },
  ];

  // Ensure clean coastal promenade spawn right beside Praça das Bandeiras / Calçadão do Gonzaga
  const safeSpawn: [number, number] = [-12, 19.5];

  return {
    ...data,
    buildings: keptBuildings,
    roads: santosRoads,
    parks: santosParks,
    spawnPoint: safeSpawn,
  };
}

export function buildSantosCoastWaterfront(
  cityGroup: THREE.Group,
  data: RealCityData,
  _profile: RealCityGeographyProfile,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): SantosCoastWaterfrontController {
  const santosGroup = new THREE.Group();
  santosGroup.name = 'santosCoastWaterfront';
  cityGroup.add(santosGroup);

  const halfSpanX = 1250;
  const fullSpanX = halfSpanX * 2;

  // ============================================================================
  // 1. ANIMATED ATLANTIC OCEAN BAY + BREAKING SURF FOAM + WET SAND + BEACH SAND
  // ============================================================================
  const sandTex = trackTex(createSantosSandTexture(maxAnisotropy));
  const sandMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const sandDepth = SANTOS_ZONES.shorelineZ - SANTOS_ZONES.sandNorthZ + 8;
  const sandMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(fullSpanX, sandDepth)),
    sandMat
  );
  sandMesh.rotation.x = -Math.PI / 2;
  sandMesh.position.set(0, 0.022, (SANTOS_ZONES.sandNorthZ + SANTOS_ZONES.shorelineZ + 8) * 0.5);
  sandMesh.receiveShadow = !isSoftwareGl;
  santosGroup.add(sandMesh);

  // GPU Vertex Wave Ocean (PBR MeshStandardMaterial extended via onBeforeCompile)
  const oceanUniformTime = { value: 0 };
  const oceanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b5e8a,
      roughness: 0.14,
      metalness: 0.72,
      transparent: true,
      opacity: 0.95,
    })
  );
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaveTime = oceanUniformTime;
    shader.vertexShader =
      `uniform float uWaveTime;\nvarying float vWaveHeight;\nvarying float vShoreDist;\n` +
      shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float shoreZ = max(0.0, position.y); // Plane rotated -PI/2 maps local +Y -> -Z or +Z
      float swash = sin(position.x * 0.045 + uWaveTime * 1.35) * 0.14
                  + sin(position.y * 0.18 - uWaveTime * 2.1) * 0.24
                  + cos((position.x * 0.03 - position.y * 0.11) + uWaveTime * 1.65) * 0.11;
      transformed.z += swash;
      vWaveHeight = swash;
      vShoreDist = abs(position.y);
      `
    );
    shader.fragmentShader =
      `varying float vWaveHeight;\nvarying float vShoreDist;\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      float crest = smoothstep(0.16, 0.42, vWaveHeight);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.96, 1.0), crest * 0.52);
      `
    );
  };

  const seaLen = 1750;
  const seaMesh = new THREE.Mesh(
    trackGeo(
      new THREE.PlaneGeometry(
        fullSpanX,
        seaLen,
        isSoftwareGl ? 36 : 72,
        isSoftwareGl ? 28 : 56
      )
    ),
    oceanMat
  );
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.set(0, -0.22, SANTOS_ZONES.shorelineZ + seaLen * 0.5 - 6);
  santosGroup.add(seaMesh);

  // Two animated breaking surf foam ribbons along the shoreline
  const foamMat1 = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      roughness: 0.48,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const foamMat2 = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.55,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );
  const surfRibbon1 = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(fullSpanX, 5.2)),
    foamMat1
  );
  surfRibbon1.rotation.x = -Math.PI / 2;
  surfRibbon1.position.set(0, 0.045, SANTOS_ZONES.shorelineZ - 2.5);
  santosGroup.add(surfRibbon1);

  const surfRibbon2 = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(fullSpanX, 4.4)),
    foamMat2
  );
  surfRibbon2.rotation.x = -Math.PI / 2;
  surfRibbon2.position.set(0, 0.032, SANTOS_ZONES.shorelineZ + 11.5);
  santosGroup.add(surfRibbon2);

  // ============================================================================
  // 2. CALÇADÃO DE PEDRA PORTUGUESA + CICLOVIA VERMELHA DA ORLA
  // ============================================================================
  const mosaicTex = trackTex(createSantosMosaicTexture(maxAnisotropy));
  const calcadaoMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: mosaicTex,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const calcadaoMesh = new THREE.Mesh(
    trackGeo(
      new THREE.PlaneGeometry(
        fullSpanX,
        SANTOS_ZONES.calcadaoSouthZ - SANTOS_ZONES.calcadaoNorthZ
      )
    ),
    calcadaoMat
  );
  calcadaoMesh.rotation.x = -Math.PI / 2;
  calcadaoMesh.position.set(
    0,
    0.042,
    (SANTOS_ZONES.calcadaoNorthZ + SANTOS_ZONES.calcadaoSouthZ) * 0.5
  );
  calcadaoMesh.receiveShadow = !isSoftwareGl;
  santosGroup.add(calcadaoMesh);

  // Red Santos Orla Ciclovia + crisp white dashed divider
  const cicloviaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72, metalness: 0.05 })
  );
  const cicloviaMesh = new THREE.Mesh(
    trackGeo(
      new THREE.PlaneGeometry(
        fullSpanX,
        SANTOS_ZONES.bikeLaneSouthZ - SANTOS_ZONES.bikeLaneNorthZ
      )
    ),
    cicloviaMat
  );
  cicloviaMesh.rotation.x = -Math.PI / 2;
  cicloviaMesh.position.set(
    0,
    0.044,
    (SANTOS_ZONES.bikeLaneNorthZ + SANTOS_ZONES.bikeLaneSouthZ) * 0.5
  );
  cicloviaMesh.receiveShadow = !isSoftwareGl;
  santosGroup.add(cicloviaMesh);

  const dashCount = 240;
  const dashGeo = trackGeo(new THREE.PlaneGeometry(2.6, 0.16));
  const dashMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
  const _d = new THREE.Object3D();
  for (let i = 0; i < dashCount; i++) {
    _d.position.set(-595 + i * 5.0, 0.048, 12.1);
    _d.rotation.set(-Math.PI / 2, 0, 0);
    _d.scale.setScalar(1);
    _d.updateMatrix();
    dashInst.setMatrixAt(i, _d.matrix);
  }
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.computeBoundingSphere();
  santosGroup.add(dashInst);

  // ============================================================================
  // 3. JARDIM DA ORLA DE SANTOS (MAIOR JARDIM DE PRAIA DO MUNDO)
  // ============================================================================
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e6b34, roughness: 0.88, metalness: 0.02 })
  );
  const borderStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 })
  );
  const pathAlamedaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.86 })
  );

  // Garden segments split cleanly across the 4 Canals and Praça das Bandeiras (x = 0)
  const gardenSegments = [
    [-640, -352],
    [-328, -157],
    [-133, -24],
    [24, 133],
    [157, 328],
    [352, 640],
  ];
  gardenSegments.forEach(([x0, x1]) => {
    const w = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    const parkD = SANTOS_ZONES.parkSouthZ - SANTOS_ZONES.parkNorthZ;
    const parkZ = (SANTOS_ZONES.parkNorthZ + SANTOS_ZONES.parkSouthZ) * 0.5;

    const lawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.14, parkD)), lawnMat);
    lawn.position.set(cx, 0.07, parkZ);
    lawn.receiveShadow = !isSoftwareGl;
    santosGroup.add(lawn);

    // North & South white garden stone curbs
    [SANTOS_ZONES.parkNorthZ + 0.25, SANTOS_ZONES.parkSouthZ - 0.25].forEach((cz) => {
      const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.2, 0.42)), borderStoneMat);
      curb.position.set(cx, 0.1, cz);
      santosGroup.add(curb);
    });

    // Central sandy/stone park promenade path
    const walkPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.16, 3.6)), pathAlamedaMat);
    walkPath.position.set(cx, 0.078, parkZ);
    santosGroup.add(walkPath);
  });

  // Praça das Bandeiras (x = 0, z = -3.5) with Multi-tier Animated Luminous Fountain & Flagpoles
  const pracaPlaza = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(21, 22, 0.18, 28)),
    borderStoneMat
  );
  pracaPlaza.position.set(0, 0.09, -3.5);
  santosGroup.add(pracaPlaza);

  const fountainRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })
  );
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.3,
      roughness: 0.15,
      metalness: 0.6,
      transparent: true,
      opacity: 0.88,
    })
  );
  const fountainBasin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(7.2, 7.6, 0.65, 24)),
    fountainRimMat
  );
  fountainBasin.position.set(0, 0.35, -3.5);
  santosGroup.add(fountainBasin);

  const fountainPool = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 0.2, 24)),
    fountainWaterMat
  );
  fountainPool.position.set(0, 0.62, -3.5);
  santosGroup.add(fountainPool);

  const fountainPedestal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.1, 1.5, 2.2, 14)),
    fountainRimMat
  );
  fountainPedestal.position.set(0, 1.5, -3.5);
  santosGroup.add(fountainPedestal);

  // Animated fountain water jets (18 instanced columns rising & pulsing!)
  const JET_COUNT = 18;
  const jetGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 1.0, 7));
  jetGeo.translate(0, 0.5, 0);
  const jetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.78,
    })
  );
  const jetInst = new THREE.InstancedMesh(jetGeo, jetMat, JET_COUNT);
  jetInst.frustumCulled = false;
  santosGroup.add(jetInst);

  // Praça das Bandeiras: 3 Flagpoles (Brasil, Estado de SP, Santos) with fluttering flags
  const flagPoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.28 }));
  const flagColors = [0x16a34a, 0x1e293b, 0x0284c7]; // Brasil (Verde), SP (Preto/Branco), Santos (Azul/Branco)
  const flagSpecs: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  [-11.5, 0, 11.5].forEach((fx, fi) => {
    const fz = -15.0;
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 13.5, 8)), flagPoleMat);
    pole.position.set(fx, 6.75, fz);
    santosGroup.add(pole);

    const flagGeo = trackGeo(new THREE.PlaneGeometry(3.2, 2.0, 6, 1));
    flagGeo.translate(1.6, 0, 0);
    const flagMat = trackMat(
      new THREE.MeshStandardMaterial({ color: flagColors[fi], roughness: 0.55, side: THREE.DoubleSide })
    );
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(fx, 12.2, fz);
    santosGroup.add(flag);
    flagSpecs.push({ mesh: flag, phase: fi * 1.4 });
  });

  // Swaying Palmeiras Imperiais & Coqueiros along Jardim da Orla & Calçadão
  const PALM_COUNT = isSoftwareGl ? 64 : 112;
  const palmPositions: Array<{ x: number; z: number; h: number; leanX: number; leanZ: number; phase: number }> = [];
  for (let i = 0; i < PALM_COUNT; i++) {
    const px = -560 + (i / (PALM_COUNT - 1)) * 1120;
    if (SANTOS_CANAL_X.some((cx) => Math.abs(px - cx) < 12) || Math.abs(px) < 22) continue;
    const pz = i % 3 === 0 ? 15.2 : i % 2 === 0 ? -12.5 : 5.5;
    palmPositions.push({
      x: px + Math.sin(i * 4.7) * 2.5,
      z: pz,
      h: 7.4 + (i % 5) * 1.15,
      leanX: Math.sin(i * 2.3) * 0.06,
      leanZ: 0.04 + Math.cos(i * 1.7) * 0.05,
      phase: i * 0.83,
    });
  }

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.28, 1.0, 7));
  trunkGeo.translate(0, 0.5, 0);
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x856648, roughness: 0.9 }));
  const palmTrunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
  palmPositions.forEach((p, i) => {
    _d.position.set(p.x, 0.12, p.z);
    _d.rotation.set(p.leanZ, 0, p.leanX);
    _d.scale.set(1, p.h, 1);
    _d.updateMatrix();
    palmTrunkInst.setMatrixAt(i, _d.matrix);
  });
  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmTrunkInst.computeBoundingSphere();
  santosGroup.add(palmTrunkInst);

  // Palm crowns (6 fronds per palm for rich tropical silhouette, animated sway in update loop)
  const FROND_PER_PALM = 6;
  const frondGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.08, 2.8));
  frondGeo.translate(0, 0, 1.35);
  const frondMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.68 }));
  const palmFrondInst = new THREE.InstancedMesh(
    frondGeo,
    frondMat,
    palmPositions.length * FROND_PER_PALM
  );
  palmFrondInst.frustumCulled = false;
  santosGroup.add(palmFrondInst);

  // Dense Tropical Flowerbeds (hibiscus, ixora, bougainvillea, alamanda) along Jardim da Orla
  const FLOWER_COUNT = isSoftwareGl ? 180 : 380;
  const flowerGeo = trackGeo(new THREE.DodecahedronGeometry(0.42, 0));
  const flowerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWER_COUNT);
  const flowerColors = [0xe11d48, 0xf97316, 0xfacc15, 0xd946ef, 0xef4444, 0x22c55e, 0xec4899];
  const _col = new THREE.Color();
  let flIdx = 0;
  for (let i = 0; i < FLOWER_COUNT * 2 && flIdx < FLOWER_COUNT; i++) {
    const fx = -540 + ((i * 37.3) % 1080);
    if (SANTOS_CANAL_X.some((cx) => Math.abs(fx - cx) < 11) || Math.abs(fx) < 22) continue;
    const fz = (i % 2 === 0 ? -9.8 : 2.8) + Math.sin(i * 1.9) * 3.2;
    _d.position.set(fx, 0.34, fz);
    _d.rotation.set(0, i * 0.7, 0);
    const sc = 0.8 + (i % 4) * 0.22;
    _d.scale.set(sc * 1.3, sc * 0.72, sc * 1.3);
    _d.updateMatrix();
    flowerInst.setMatrixAt(flIdx, _d.matrix);
    _col.setHex(flowerColors[flIdx % flowerColors.length]);
    flowerInst.setColorAt(flIdx, _col);
    flIdx++;
  }
  flowerInst.count = flIdx;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  flowerInst.computeBoundingSphere();
  santosGroup.add(flowerInst);

  // Garden Wooden Pergolas, Benches & Ornamental Boardwalk Lamps
  const pergolaWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.78 }));
  const benchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 }));
  const parkLampPoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.4 }));
  const parkLampGlobeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xffd166, emissiveIntensity: 0 })
  );

  [-235, -78, 78, 235].forEach((px) => {
    const perg = new THREE.Group();
    perg.position.set(px, 0.14, -3.5);
    [[-3.2, -1.8], [3.2, -1.8], [-3.2, 1.8], [3.2, 1.8]].forEach(([cx, cz]) => {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 3.1, 0.24)), pergolaWoodMat);
      post.position.set(cx, 1.55, cz);
      perg.add(post);
    });
    for (let r = -3.4; r <= 3.4; r += 0.85) {
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.2, 4.4)), pergolaWoodMat);
      beam.position.set(r, 3.18, 0);
      perg.add(beam);
    }
    santosGroup.add(perg);
  });

  // Animated Playground Swings at Jardim da Orla (x = 56, z = -10.5)
  const playgroundGroup = new THREE.Group();
  playgroundGroup.position.set(56, 0.14, -10.5);
  const swingFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.4 }));
  const swingSeatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
  const topBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8)), swingFrameMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 2.75;
  playgroundGroup.add(topBar);
  [-2.2, 2.2].forEach((sx) => {
    [-0.95, 0.95].forEach((sz) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 3.05, 6)), swingFrameMat);
      leg.position.set(sx, 1.4, sz * 0.5);
      leg.rotation.x = sz > 0 ? 0.32 : -0.32;
      playgroundGroup.add(leg);
    });
  });
  const swingPivots: THREE.Group[] = [];
  [-1.0, 1.0].forEach((sx) => {
    const piv = new THREE.Group();
    piv.position.set(sx, 2.75, 0);
    [-0.25, 0.25].forEach((cx) => {
      const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 2.0, 5)), swingFrameMat);
      chain.position.set(cx, -1.0, 0);
      piv.add(chain);
    });
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.08, 0.28)), swingSeatMat);
    seat.position.y = -2.02;
    piv.add(seat);
    playgroundGroup.add(piv);
    swingPivots.push(piv);
  });
  santosGroup.add(playgroundGroup);

  // Ornamental white coastal lampposts & park benches along Calçadão & Jardim
  const lampXs: number[] = [];
  for (let lx = -480; lx <= 480; lx += 32) {
    if (SANTOS_CANAL_X.some((cx) => Math.abs(lx - cx) < 9)) continue;
    lampXs.push(lx);
  }
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 8));
  const lampGlobeGeo = trackGeo(new THREE.SphereGeometry(0.28, 8, 8));
  const benchGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.45, 0.65));
  const parkLampPoleInst = new THREE.InstancedMesh(lampPoleGeo, parkLampPoleMat, lampXs.length);
  const parkLampGlobeInst = new THREE.InstancedMesh(lampGlobeGeo, parkLampGlobeMat, lampXs.length);
  const benchInst = new THREE.InstancedMesh(benchGeo, benchMat, lampXs.length);
  lampXs.forEach((lx, i) => {
    _d.position.set(lx, 2.3, 15.2);
    _d.rotation.set(0, 0, 0);
    _d.scale.setScalar(1);
    _d.updateMatrix();
    parkLampPoleInst.setMatrixAt(i, _d.matrix);

    _d.position.set(lx, 4.72, 15.2);
    _d.updateMatrix();
    parkLampGlobeInst.setMatrixAt(i, _d.matrix);

    _d.position.set(lx + 4.5, 0.34, 17.5);
    _d.updateMatrix();
    benchInst.setMatrixAt(i, _d.matrix);
  });
  parkLampPoleInst.instanceMatrix.needsUpdate = true;
  parkLampPoleInst.computeBoundingSphere();
  parkLampGlobeInst.instanceMatrix.needsUpdate = true;
  parkLampGlobeInst.computeBoundingSphere();
  benchInst.instanceMatrix.needsUpdate = true;
  benchInst.computeBoundingSphere();
  santosGroup.add(parkLampPoleInst, parkLampGlobeInst, benchInst);

  // ============================================================================
  // 4. CANAIS DE SANTOS (CANAIS 1, 2, 3, 4) & PONTES COM GRADIS
  // ============================================================================
  const canalWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 }));
  const canalWaterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.2, metalness: 0.65 })
  );
  const canalBridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }));
  const ironRailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 }));

  SANTOS_CANAL_X.forEach((cx) => {
    const canalGrp = new THREE.Group();
    canalGrp.position.x = cx;
    const canalLen = 490;
    const canalCenterZ = -160; // Runs from inland north (-405m) to beach outfall (+85m)

    const water = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.14, canalLen)), canalWaterMat);
    water.position.set(0, -0.05, canalCenterZ);
    canalGrp.add(water);

    [-4.1, 4.1].forEach((sideX) => {
      const bank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.55, canalLen)), canalWallMat);
      bank.position.set(sideX, 0.16, canalCenterZ);
      canalGrp.add(bank);

      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.85, canalLen)), ironRailMat);
      rail.position.set(sideX, 0.72, canalCenterZ);
      canalGrp.add(rail);
    });

    // Bridges crossing the canal at Av. da Orla (-25.5), Ciclovia/Calçadão (+16), and inland avenues (-90, -180)
    [-180, -90, -25.5, 16.5].forEach((bz) => {
      const deckW = bz < -15 ? 16.5 : 14.5;
      const bridgeDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(11.4, 0.45, deckW)),
        canalBridgeMat
      );
      bridgeDeck.position.set(0, 0.24, bz);
      canalGrp.add(bridgeDeck);

      [-deckW * 0.46, deckW * 0.46].forEach((rz) => {
        const parapet = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(11.6, 0.72, 0.28)),
          ironRailMat
        );
        parapet.position.set(0, 0.78, bz + rz);
        canalGrp.add(parapet);
      });
    });

    santosGroup.add(canalGrp);
  });

  // ============================================================================
  // 5. QUIOSQUES DE PRAIA, POSTOS DE SALVAMENTO (1–5), GUARDA-SÓIS & QUADRAS
  // ============================================================================
  const kioskWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  const kioskAwningMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 }));
  const kioskLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0 })
  );

  [-300, -195, -82, 42, 195, 300].forEach((kx) => {
    const kGrp = new THREE.Group();
    kGrp.position.set(kx, 0.04, 24.5);

    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 1.15, 3.2)), kioskWallMat);
    counter.position.y = 0.58;
    kGrp.add(counter);

    const kioskCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 2.6, 2.4)), kioskWallMat);
    kioskCore.position.y = 1.3;
    kGrp.add(kioskCore);

    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.28, 5.2)), kioskAwningMat);
    roof.position.y = 2.82;
    kGrp.add(roof);

    const lampStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.14, 0.16)), kioskLightMat);
    lampStrip.position.set(0, 2.64, 2.2);
    kGrp.add(lampStrip);

    santosGroup.add(kGrp);
  });

  // 5 Postos de Salvamento da Praia de Santos (elevated coastal guard stations)
  const postoRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }));
  [-380, -190, -15, 185, 380].forEach((px) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, 0.03, 35);

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 2.4, 4.4)), kioskWallMat);
    base.position.y = 1.2;
    pGrp.add(base);

    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.25, 5.2)), pergolaWoodMat);
    deck.position.y = 2.5;
    pGrp.add(deck);

    const booth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.1, 2.8)), kioskWallMat);
    booth.position.y = 3.65;
    pGrp.add(booth);

    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.2, 1.1, 4)), postoRedMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.25;
    pGrp.add(roof);

    santosGroup.add(pGrp);
  });

  // Guarda-sóis coloridos & cadeiras de praia espalhados pela areia
  const UMB_COUNT = isSoftwareGl ? 60 : 120;
  const umbPoleGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.25, 5));
  const umbTopGeo = trackGeo(new THREE.ConeGeometry(1.5, 0.62, 8));
  const umbPoleInst = new THREE.InstancedMesh(umbPoleGeo, benchMat, UMB_COUNT);
  const umbTopInst = new THREE.InstancedMesh(
    umbTopGeo,
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide })),
    UMB_COUNT
  );
  const umbColors = [0xef4444, 0x0ea5e9, 0xfacc15, 0x10b981, 0xf97316, 0xec4899, 0x2563eb];
  const umbPositions: Array<{ x: number; z: number; phase: number }> = [];
  for (let i = 0; i < UMB_COUNT; i++) {
    const ux = -420 + (i / (UMB_COUNT - 1)) * 840 + Math.sin(i * 4.3) * 14;
    const uz = 40 + (Math.abs(Math.cos(i * 2.7)) * 31);
    umbPositions.push({ x: ux, z: uz, phase: i * 0.61 });
    _d.position.set(ux, 1.15, uz);
    _d.rotation.set(0, 0, 0);
    _d.scale.setScalar(1);
    _d.updateMatrix();
    umbPoleInst.setMatrixAt(i, _d.matrix);

    _d.position.set(ux, 2.3, uz);
    _d.updateMatrix();
    umbTopInst.setMatrixAt(i, _d.matrix);
    _col.setHex(umbColors[i % umbColors.length]);
    umbTopInst.setColorAt(i, _col);
  }
  umbPoleInst.instanceMatrix.needsUpdate = true;
  umbPoleInst.computeBoundingSphere();
  umbTopInst.instanceMatrix.needsUpdate = true;
  if (umbTopInst.instanceColor) umbTopInst.instanceColor.needsUpdate = true;
  umbTopInst.frustumCulled = false;
  santosGroup.add(umbPoleInst, umbTopInst);

  // Quadras de Beach Tennis / Vôlei de Praia com Jogadores & Bolas Animadas!
  const netMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  const ballMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 }));
  const courtSpecs = [
    { cx: -75, cz: 58 },
    { cx: 52, cz: 56 },
    { cx: 215, cz: 60 },
  ];
  const courtBalls: Array<{ mesh: THREE.Mesh; cx: number; cz: number; phase: number }> = [];
  const courtPlayers: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
  const playerMatA = trackMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.7 }));
  const playerMatB = trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.7 }));

  courtSpecs.forEach((c, idx) => {
    const netPanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.0, 1.05)), netMat);
    netPanel.position.set(c.cx, 1.75, c.cz);
    santosGroup.add(netPanel);
    [-4.6, 4.6].forEach((px) => {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6)), ironRailMat);
      post.position.set(c.cx + px, 1.2, c.cz);
      santosGroup.add(post);
    });

    const ball = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 10)), ballMat);
    ball.position.set(c.cx, 2.5, c.cz);
    santosGroup.add(ball);
    courtBalls.push({ mesh: ball, cx: c.cx, cz: c.cz, phase: idx * 2.1 });

    // 4 animated players per court
    [
      { dx: -2.1, dz: -3.2, mat: playerMatA, ph: 0 },
      { dx: 2.1, dz: -3.6, mat: playerMatA, ph: 1.4 },
      { dx: -2.0, dz: 3.4, mat: playerMatB, ph: 2.8 },
      { dx: 2.0, dz: 3.1, mat: playerMatB, ph: 4.1 },
    ].forEach((pl) => {
      const pMesh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.22, 1.05, 4, 8)), pl.mat);
      pMesh.position.set(c.cx + pl.dx, 0.9, c.cz + pl.dz);
      santosGroup.add(pMesh);
      courtPlayers.push({ mesh: pMesh, baseX: c.cx + pl.dx, baseZ: c.cz + pl.dz, phase: pl.ph + idx });
    });
  });

  // ============================================================================
  // 6. EMISSÁRIO SUBMARINO & PARQUE ROBERTO MÁRIO SANTINI + ILHA URUBUQUEÇABA
  // ============================================================================
  const emissarioGrp = new THREE.Group();
  emissarioGrp.position.set(-430, 0.15, 22);
  const pierDeckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 }));
  const tomieRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35, metalness: 0.25 }));

  const pierDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 1.2, 200)), pierDeckMat);
  pierDeck.position.set(0, 1.2, 100);
  emissarioGrp.add(pierDeck);

  // Sculptural red wave arch inspired by Tomie Ohtake's monument on Santos Emissário
  const waveArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(9.5, 0.85, 8, 22, Math.PI)),
    tomieRedMat
  );
  waveArch.position.set(0, 2.0, 168);
  waveArch.rotation.y = Math.PI * 0.22;
  emissarioGrp.add(waveArch);

  const miranteRound = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(16, 17, 1.4, 24)), pierDeckMat);
  miranteRound.position.set(0, 1.3, 198);
  emissarioGrp.add(miranteRound);
  santosGroup.add(emissarioGrp);

  // Ilha Urubuqueçaba (rocky green island off José Menino, x = -410, z = +290)
  const islandGroup = new THREE.Group();
  islandGroup.position.set(-410, -0.5, 290);
  const islandRock = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(42, 18, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94 }))
  );
  islandRock.scale.set(1.25, 0.65, 0.95);
  islandRock.position.y = 4.5;
  islandGroup.add(islandRock);
  const islandCap = new THREE.Mesh(
    trackGeo(new THREE.DodecahedronGeometry(26, 1)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e5628, roughness: 0.88 }))
  );
  islandCap.scale.set(1.2, 0.55, 0.9);
  islandCap.position.y = 10.5;
  islandGroup.add(islandCap);
  santosGroup.add(islandGroup);

  // ============================================================================
  // 7. MOVING MARITIME TRAFFIC, SURFERS, BATHERS & SEAGULLS
  // ============================================================================
  // A) Surfers riding waves near z = +98..+122
  const SURFER_COUNT = isSoftwareGl ? 10 : 18;
  const boardGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.08, 1.9));
  const surferGeo = trackGeo(new THREE.CapsuleGeometry(0.18, 0.78, 4, 6));
  const boardMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
  const surferMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 }));
  const boardInst = new THREE.InstancedMesh(boardGeo, boardMat, SURFER_COUNT);
  const surferInst = new THREE.InstancedMesh(surferGeo, surferMat, SURFER_COUNT);
  boardInst.frustumCulled = false;
  surferInst.frustumCulled = false;
  santosGroup.add(boardInst, surferInst);

  // B) Cargo Ships & Cruise Ship gliding slowly across Porto de Santos Bay channel
  interface ShipRig {
    group: THREE.Group;
    baseZ: number;
    speed: number;
    dir: 1 | -1;
    xSpan: number;
    phase: number;
    beaconMat: THREE.MeshStandardMaterial;
  }
  const ships: ShipRig[] = [];
  const hullDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 }));
  const hullRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 }));
  const bridgeWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
  const containerColors = [0xdc2626, 0x0284c7, 0xd97706, 0x059669, 0x475569];

  [
    { x: -160, z: 330, speed: 3.4, dir: 1 as const, isCruise: false },
    { x: 240, z: 420, speed: 2.8, dir: -1 as const, isCruise: true },
    { x: 60, z: 520, speed: 3.1, dir: 1 as const, isCruise: false },
  ].forEach((sc, idx) => {
    const sg = new THREE.Group();
    sg.position.set(sc.x, 0, sc.z);
    if (sc.dir === -1) sg.rotation.y = Math.PI;

    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 0.4 })
    );
    const hull = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sc.isCruise ? 72 : 66, 5.2, 13)),
      sc.isCruise ? bridgeWhiteMat : hullDarkMat
    );
    hull.position.y = 2.0;
    sg.add(hull);

    const waterline = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sc.isCruise ? 73 : 67, 1.4, 13.2)), hullRedMat);
    waterline.position.y = 0.2;
    sg.add(waterline);

    if (sc.isCruise) {
      const decks = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 7.5, 11.4)), bridgeWhiteMat);
      decks.position.set(0, 7.6, 0);
      sg.add(decks);
    } else {
      for (let c = 0; c < 4; c++) {
        const stack = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(10.5, 4.4, 10.5)),
          trackMat(new THREE.MeshStandardMaterial({ color: containerColors[(c + idx) % containerColors.length], roughness: 0.6 }))
        );
        stack.position.set(-18 + c * 11.5, 6.4, 0);
        sg.add(stack);
      }
      const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 9.5, 11.2)), bridgeWhiteMat);
      bridge.position.set(22, 8.8, 0);
      sg.add(bridge);
    }

    const mastLight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.65, 8, 8)), beaconMat);
    mastLight.position.set(sc.isCruise ? 0 : 22, 15.2, 0);
    sg.add(mastLight);

    santosGroup.add(sg);
    ships.push({
      group: sg,
      baseZ: sc.z,
      speed: sc.speed,
      dir: sc.dir,
      xSpan: 980,
      phase: idx * 2.1,
      beaconMat,
    });
  });

  // Sailboats gliding smoothly closer to the bay (z = 165..265)
  const sailboats: Array<{ group: THREE.Group; baseX: number; baseZ: number; phase: number; radiusX: number }> = [];
  const sailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, side: THREE.DoubleSide }));
  for (let i = 0; i < 6; i++) {
    const sb = new THREE.Group();
    const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 1.1, 6.2)), bridgeWhiteMat);
    hull.position.y = 0.35;
    sb.add(hull);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 6.8, 6)), ironRailMat);
    mast.position.y = 3.6;
    sb.add(mast);
    const sail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 5.6, 3)), sailMat);
    sail.scale.set(0.15, 1, 1.35);
    sail.position.set(0, 3.9, 0.4);
    sb.add(sail);
    const bx = -280 + i * 115;
    const bz = 175 + (i % 3) * 32;
    sb.position.set(bx, 0, bz);
    santosGroup.add(sb);
    sailboats.push({ group: sb, baseX: bx, baseZ: bz, phase: i * 1.3, radiusX: 38 + (i % 3) * 14 });
  }

  // Animated Seagulls circling smoothly above beach & ocean
  const GULL_COUNT = isSoftwareGl ? 10 : 20;
  const gullGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.06, 0.28));
  const gullInst = new THREE.InstancedMesh(gullGeo, sailMat, GULL_COUNT);
  gullInst.frustumCulled = false;
  santosGroup.add(gullInst);

  // Moving Beachgoers & Swimmers along wet sand & shallow surf (z = 42..98)
  const BATHER_COUNT = isSoftwareGl ? 24 : 52;
  const batherBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.19, 0.85, 4, 6));
  const batherHeadGeo = trackGeo(new THREE.SphereGeometry(0.15, 7, 7));
  const batherBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
  const batherHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.68 }));
  const batherBodyInst = new THREE.InstancedMesh(batherBodyGeo, batherBodyMat, BATHER_COUNT);
  const batherHeadInst = new THREE.InstancedMesh(batherHeadGeo, batherHeadMat, BATHER_COUNT);
  batherBodyInst.frustumCulled = false;
  batherHeadInst.frustumCulled = false;
  const batherPalette = [0xf43f5e, 0x0ea5e9, 0xfacc15, 0x10b981, 0xf97316, 0x6366f1, 0xf8fafc];
  const batherSpecs: Array<{
    baseX: number;
    baseZ: number;
    speedX: number;
    phase: number;
    isSwimmer: boolean;
  }> = [];
  for (let i = 0; i < BATHER_COUNT; i++) {
    const isSwimmer = i % 3 === 0;
    const bx = -380 + (i / Math.max(1, BATHER_COUNT - 1)) * 760 + Math.sin(i * 3.7) * 14;
    const bz = isSwimmer ? 94.5 + (i % 5) * 2.1 : 64 + (i % 7) * 3.6;
    batherSpecs.push({
      baseX: bx,
      baseZ: bz,
      speedX: (i % 2 === 0 ? 1 : -1) * (isSwimmer ? 0.45 : 1.05),
      phase: i * 0.91,
      isSwimmer,
    });
    _col.setHex(batherPalette[i % batherPalette.length]);
    batherBodyInst.setColorAt(i, _col);
  }
  if (batherBodyInst.instanceColor) batherBodyInst.instanceColor.needsUpdate = true;
  santosGroup.add(batherBodyInst, batherHeadInst);

  // ============================================================================
  // 8. HYPER-DETAILED COASTAL ARCHITECTURAL BALCONIES & PODIUMS ON BEACHFRONT TOWERS
  // ============================================================================
  // Add projecting 3D balconies ("sacadas"), rooftop helipads/cores, & warm podium colonnades
  // directly onto oceanfront buildings facing the Praia & Jardim da Orla (z in -175..-36).
  const frontlineBuildings = data.buildings
    .filter((b) => b.cz >= -175 && b.cz <= -36 && Math.abs(b.cx) <= 520)
    .slice(0, isSoftwareGl ? 36 : 75);

  if (frontlineBuildings.length > 0) {
    const balconySlabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.48 }));
    const balconyGlassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.16, metalness: 0.55, transparent: true, opacity: 0.72 })
    );
    const podiumMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.12, roughness: 0.4 })
    );
    const crownCoreMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.52 }));
    const helipadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));

    const slabCount = frontlineBuildings.reduce((sum, b) => sum + Math.min(10, Math.max(2, Math.floor(b.height / 4.8))), 0);
    const slabGeo = trackGeo(new THREE.BoxGeometry(1, 0.34, 1.45));
    const railGeo = trackGeo(new THREE.BoxGeometry(1, 0.78, 0.14));
    const slabInst = new THREE.InstancedMesh(slabGeo, balconySlabMat, Math.max(1, slabCount));
    const railInst = new THREE.InstancedMesh(railGeo, balconyGlassMat, Math.max(1, slabCount));
    const podiumInst = new THREE.InstancedMesh(
      trackGeo(new THREE.BoxGeometry(1, 3.6, 1.2)),
      podiumMat,
      frontlineBuildings.length
    );
    const crownInst = new THREE.InstancedMesh(
      trackGeo(new THREE.BoxGeometry(1, 2.8, 1)),
      crownCoreMat,
      frontlineBuildings.length
    );
    const helipadInst = new THREE.InstancedMesh(
      trackGeo(new THREE.CylinderGeometry(3.4, 3.6, 0.35, 16)),
      helipadMat,
      frontlineBuildings.length
    );

    let sIdx = 0;
    frontlineBuildings.forEach((b, bIdx) => {
      const bw = Math.max(6, (b.maxX - b.minX) * 0.86);
      const bd = Math.max(6, b.maxZ - b.minZ);
      const frontZ = b.cz + bd * 0.5 + 0.58;
      // Optional characteristic Santos slight tilt (Prédios Tortos on first beachfront block!)
      const isTilted = b.id.startsWith('santos_orla_') && bIdx % 7 === 0;
      const tiltRad = isTilted ? 0.022 : 0;

      // Ground-floor coastal shopfront canopy / commercial facade
      _d.position.set(b.cx, 1.85, frontZ - 0.15);
      _d.rotation.set(0, 0, tiltRad);
      _d.scale.set(bw * 0.96, 1, 1);
      _d.updateMatrix();
      podiumInst.setMatrixAt(bIdx, _d.matrix);

      // Rooftop water-tank/elevator core & helipad disc on tall beachfront towers
      _d.position.set(b.cx - b.height * Math.sin(tiltRad) - bw * 0.18, b.height + 1.4, b.cz - bd * 0.12);
      _d.rotation.set(0, 0, tiltRad);
      _d.scale.set(Math.max(3.2, bw * 0.34), 1, Math.max(3.0, bd * 0.36));
      _d.updateMatrix();
      crownInst.setMatrixAt(bIdx, _d.matrix);

      _d.position.set(b.cx - b.height * Math.sin(tiltRad) + bw * 0.16, b.height + 0.22, b.cz + bd * 0.1);
      _d.rotation.set(0, 0, tiltRad);
      _d.scale.set(b.height >= 42 ? 1 : 0.001, 1, b.height >= 42 ? 1 : 0.001);
      _d.updateMatrix();
      helipadInst.setMatrixAt(bIdx, _d.matrix);

      const floors = Math.min(10, Math.max(2, Math.floor(b.height / 4.8)));
      for (let f = 1; f <= floors && sIdx < slabCount; f++) {
        const fy = 4.6 + f * ((b.height - 5.2) / (floors + 0.5));
        _d.position.set(b.cx - fy * Math.sin(tiltRad), fy, frontZ);
        _d.rotation.set(0, 0, tiltRad);
        _d.scale.set(bw, 1, 1);
        _d.updateMatrix();
        slabInst.setMatrixAt(sIdx, _d.matrix);

        _d.position.set(b.cx - fy * Math.sin(tiltRad), fy + 0.45, frontZ + 0.66);
        _d.scale.set(bw, 1, 1);
        _d.updateMatrix();
        railInst.setMatrixAt(sIdx, _d.matrix);
        sIdx++;
      }
    });

    slabInst.count = sIdx;
    railInst.count = sIdx;
    slabInst.instanceMatrix.needsUpdate = true;
    slabInst.computeBoundingSphere();
    railInst.instanceMatrix.needsUpdate = true;
    railInst.computeBoundingSphere();
    podiumInst.instanceMatrix.needsUpdate = true;
    podiumInst.computeBoundingSphere();
    crownInst.instanceMatrix.needsUpdate = true;
    crownInst.computeBoundingSphere();
    helipadInst.instanceMatrix.needsUpdate = true;
    helipadInst.computeBoundingSphere();
    santosGroup.add(slabInst, railInst, podiumInst, crownInst, helipadInst);
  }

  // Track subtle daytime/nighttime emissives
  const isInsideWater = (x: number, z: number, margin = 0): boolean => {
    if (z > SANTOS_ZONES.shorelineZ - margin) return true;
    return SANTOS_CANAL_X.some((cx) => Math.abs(x - cx) < 3.6 + margin && z < SANTOS_ZONES.shorelineZ);
  };

  return {
    isInsideWater,
    updateWaterfront: (elapsedSec: number, deltaSec: number, polesOn: boolean) => {
      oceanUniformTime.value = elapsedSec;

      // Shoreline surf foam swash oscillation
      const swashCycle = Math.sin(elapsedSec * 1.45);
      surfRibbon1.position.z = SANTOS_ZONES.shorelineZ - 2.6 + swashCycle * 2.8;
      foamMat1.opacity = 0.56 + 0.24 * (0.5 + 0.5 * swashCycle);
      surfRibbon2.position.z = SANTOS_ZONES.shorelineZ + 11.0 + Math.sin(elapsedSec * 1.45 + 1.4) * 3.1;
      foamMat2.opacity = 0.36 + 0.22 * (0.5 + 0.5 * Math.cos(elapsedSec * 1.45));

      // Nighttime / sunset coastal illumination
      parkLampGlobeMat.emissiveIntensity = polesOn ? 2.1 : 0.05;
      kioskLightMat.emissiveIntensity = polesOn ? 1.85 : 0.1;
      fountainWaterMat.emissiveIntensity = polesOn ? 1.35 : 0.25;
      jetMat.emissiveIntensity = polesOn ? 1.45 : 0.3;

      // Fountain water jets at Praça das Bandeiras
      for (let i = 0; i < JET_COUNT; i++) {
        const ang = (i / JET_COUNT) * Math.PI * 2;
        const rad = i % 3 === 0 ? 1.8 : 4.2;
        const hJet =
          (i % 3 === 0 ? 3.2 : 1.9) +
          Math.sin(elapsedSec * 3.4 + i * 0.7) * 0.85;
        _d.position.set(Math.cos(ang) * rad, 0.65, -3.5 + Math.sin(ang) * rad);
        _d.rotation.set(0, 0, i % 3 === 0 ? 0.08 : -0.18);
        _d.scale.set(1, Math.max(0.4, hJet), 1);
        _d.updateMatrix();
        jetInst.setMatrixAt(i, _d.matrix);
      }
      jetInst.instanceMatrix.needsUpdate = true;

      // Gentle Atlantic sea breeze swaying palm fronds & beach umbrellas
      let fIdx = 0;
      for (let i = 0; i < palmPositions.length; i++) {
        const p = palmPositions[i];
        const sway = Math.sin(elapsedSec * 1.35 + p.phase) * 0.09;
        const topX = p.x + Math.sin(p.leanX) * p.h;
        const topZ = p.z + Math.sin(p.leanZ) * p.h;
        for (let k = 0; k < FROND_PER_PALM; k++) {
          const az = (k / FROND_PER_PALM) * Math.PI * 2 + p.phase * 0.3;
          _d.position.set(topX, p.h + 0.15, topZ);
          _d.rotation.set(0.28 + sway, az, sway * 0.5);
          _d.scale.setScalar(1);
          _d.updateMatrix();
          palmFrondInst.setMatrixAt(fIdx++, _d.matrix);
        }
      }
      palmFrondInst.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < umbPositions.length; i++) {
        const u = umbPositions[i];
        const w = Math.sin(elapsedSec * 1.8 + u.phase) * 0.035;
        _d.position.set(u.x, 2.3, u.z);
        _d.rotation.set(w, u.phase, w * 0.7);
        _d.scale.setScalar(1);
        _d.updateMatrix();
        umbTopInst.setMatrixAt(i, _d.matrix);
      }
      umbTopInst.instanceMatrix.needsUpdate = true;

      // Playground swings gentle pendulum motion
      for (let i = 0; i < swingPivots.length; i++) {
        swingPivots[i].rotation.x = Math.sin(elapsedSec * 2.1 + i * 1.6) * 0.38;
      }

      // Beach volleyball / beach tennis courts animated players & bouncing balls
      for (let i = 0; i < courtBalls.length; i++) {
        const b = courtBalls[i];
        const t = elapsedSec * 1.85 + b.phase;
        const ping = Math.sin(t);
        b.mesh.position.set(
          b.cx + Math.cos(t * 0.7) * 1.8,
          2.1 + Math.abs(Math.cos(t * 1.5)) * 2.2,
          b.cz + ping * 3.6
        );
      }
      for (let i = 0; i < courtPlayers.length; i++) {
        const pl = courtPlayers[i];
        const jump = Math.max(0, Math.sin(elapsedSec * 2.9 + pl.phase)) * 0.35;
        pl.mesh.position.set(
          pl.baseX + Math.sin(elapsedSec * 1.4 + pl.phase) * 0.7,
          0.9 + jump,
          pl.baseZ
        );
      }

      // Surfers riding swells toward the Santos beach
      for (let i = 0; i < SURFER_COUNT; i++) {
        const sx = -320 + ((i * 39) % 640);
        const rideT = ((elapsedSec * (0.28 + (i % 3) * 0.05) + i * 0.31) % 1);
        const sz = 128 - rideT * 28;
        const sy = 0.08 + Math.sin(sz * 0.18 - elapsedSec * 2.1) * 0.22;
        const carve = Math.sin(elapsedSec * 2.6 + i) * 0.35;

        _d.position.set(sx + carve * 2.5, sy, sz);
        _d.rotation.set(0.08, carve, 0);
        _d.scale.setScalar(1);
        _d.updateMatrix();
        boardInst.setMatrixAt(i, _d.matrix);

        _d.position.set(sx + carve * 2.5, sy + 0.65, sz);
        _d.rotation.set(0.15, carve, 0);
        _d.scale.setScalar(1);
        _d.updateMatrix();
        surferInst.setMatrixAt(i, _d.matrix);
      }
      boardInst.instanceMatrix.needsUpdate = true;
      surferInst.instanceMatrix.needsUpdate = true;

      // Cargo & cruise ships moving across the Porto de Santos channel
      for (let i = 0; i < ships.length; i++) {
        const s = ships[i];
        s.group.position.x += s.dir * s.speed * deltaSec;
        if (s.group.position.x > s.xSpan) s.group.position.x = -s.xSpan;
        if (s.group.position.x < -s.xSpan) s.group.position.x = s.xSpan;
        s.group.position.y = Math.sin(elapsedSec * 0.75 + s.phase) * 0.22;
        s.group.rotation.z = Math.sin(elapsedSec * 0.6 + s.phase) * 0.015;
        s.beaconMat.emissiveIntensity = polesOn ? 2.2 : 0.3;
      }

      // Sailboats gliding & tacking gracefully on the bay
      for (let i = 0; i < sailboats.length; i++) {
        const sb = sailboats[i];
        const t = elapsedSec * 0.18 + sb.phase;
        const nx = sb.baseX + Math.sin(t) * sb.radiusX;
        const nz = sb.baseZ + Math.cos(t * 0.7) * 14;
        const dx = Math.cos(t) * sb.radiusX;
        const dz = -Math.sin(t * 0.7) * 14 * 0.7;
        sb.group.position.set(nx, Math.sin(elapsedSec * 1.4 + sb.phase) * 0.14, nz);
        sb.group.rotation.y = Math.atan2(dx, dz);
        sb.group.rotation.z = Math.sin(elapsedSec * 1.1 + sb.phase) * 0.08;
      }

      // Seagulls gliding & circling above the surf & beach
      for (let i = 0; i < GULL_COUNT; i++) {
        const ang = elapsedSec * (0.28 + (i % 4) * 0.06) + i * 1.1;
        const gx = -260 + ((i * 53) % 520) + Math.cos(ang) * 28;
        const gz = 68 + Math.sin(ang) * 34;
        const gy = 14 + (i % 5) * 2.4 + Math.sin(elapsedSec * 2.2 + i) * 1.2;
        const flap = Math.sin(elapsedSec * 9.5 + i * 1.7) * 0.25;
        _d.position.set(gx, gy, gz);
        _d.rotation.set(flap * 0.3, -ang, flap);
        _d.scale.set(1, 1, 1);
        _d.updateMatrix();
        gullInst.setMatrixAt(i, _d.matrix);
      }
      gullInst.instanceMatrix.needsUpdate = true;

      // Praça das Bandeiras fluttering flags
      for (let i = 0; i < flagSpecs.length; i++) {
        const fl = flagSpecs[i];
        fl.mesh.rotation.y = Math.sin(elapsedSec * 3.1 + fl.phase) * 0.24;
      }

      // Beachgoers walking along wet sand & bathers bobbing in shallow waves
      for (let i = 0; i < batherSpecs.length; i++) {
        const bs = batherSpecs[i];
        const bx = bs.baseX + Math.sin(elapsedSec * 0.25 * Math.abs(bs.speedX) + bs.phase) * 16 * Math.sign(bs.speedX);
        const bz = bs.baseZ + Math.cos(elapsedSec * 0.4 + bs.phase) * 1.8;
        const by = bs.isSwimmer
          ? -0.22 + Math.sin(elapsedSec * 2.4 + bs.phase) * 0.14
          : 0.8 + Math.abs(Math.sin(elapsedSec * 5.2 + bs.phase)) * 0.06;
        _d.position.set(bx, by, bz);
        _d.rotation.set(0, bs.speedX > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
        _d.scale.setScalar(bs.isSwimmer ? 0.85 : 1.0);
        _d.updateMatrix();
        batherBodyInst.setMatrixAt(i, _d.matrix);

        _d.position.set(bx, by + (bs.isSwimmer ? 0.56 : 0.72), bz);
        _d.rotation.set(0, 0, 0);
        _d.scale.setScalar(1);
        _d.updateMatrix();
        batherHeadInst.setMatrixAt(i, _d.matrix);
      }
      batherBodyInst.instanceMatrix.needsUpdate = true;
      batherHeadInst.instanceMatrix.needsUpdate = true;
    },
  };
}
