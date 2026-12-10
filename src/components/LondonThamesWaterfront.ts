import * as THREE from 'three';
import { RealCityBuilding, RealCityData, RealCityRoad } from '../types/solar';
import { RealCityGeographyProfile } from '../services/realCityGeographyService';

export interface LondonWaterfrontController {
  bridgeDeckHeightAt: (x: number, z: number) => number;
  isInsideWater: (x: number, z: number, margin?: number) => boolean;
  updateWaterfront: (elapsedSec: number, polesOn: boolean) => void;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function resolveLondonAnchors(profile: RealCityGeographyProfile): {
  eyeX: number;
  eyeZ: number;
  bbX: number;
  bbZ: number;
  bridgeZ: number;
} {
  const eyeLm = profile.landmarks.find((l) => l.kind === 'london_eye');
  const bbLm = profile.landmarks.find((l) => l.kind === 'big_ben');
  const swOffset = 150 / Math.SQRT2;
  const eyeX = eyeLm ? eyeLm.x : swOffset;
  const eyeZ = eyeLm ? eyeLm.z : -swOffset;
  const bbX = bbLm ? bbLm.x : eyeX - swOffset;
  const bbZ = bbLm ? bbLm.z : eyeZ + swOffset;
  const bridgeZ = bbZ + 28;
  return { eyeX, eyeZ, bbX, bbZ, bridgeZ };
}

/**
 * Canal real do Rio Tâmisa em Westminster (~250 m de largura real):
 * - Margem Oeste (Victoria Embankment / Parlamento): passa a Leste do Big Ben (bbX + 14)
 *   e abre suavemente para Oeste ao Norte, dando ~245 m de largura diante da London Eye.
 * - Margem Leste (South Bank / County Hall): atinge 252 m na Ponte de Westminster (bbX + 266),
 *   projeta o cais de South Bank sob as pernas da London Eye (eyeX - 2, com as 4 balsas a -24 m na água)
 *   e reabre para ~328 m ao Norte.
 */
export function createThamesBankSampler(profile: RealCityGeographyProfile) {
  const { eyeX, eyeZ, bbX, bbZ, bridgeZ } = resolveLondonAnchors(profile);

  const getWestBankX = (z: number): number => {
    const westNearBigBen = bbX + 14; // 7.3 m seco a Leste do Big Ben
    const westNorthOpen = eyeX - 248;
    // Transição suave entre eyeZ - 18 e bbZ - 18 (Norte do Big Ben)
    const kNorth = 1 - smoothstep(eyeZ - 18, bbZ - 18, z);
    // Leve alargamento ao Sul do Palácio de Westminster (z > bbZ + 210)
    const kSouth = smoothstep(bbZ + 200, bbZ + 460, z);
    return westNearBigBen + (westNorthOpen - westNearBigBen) * kNorth - 42 * kSouth;
  };

  const getEastBankX = (z: number): number => {
    const eastAtBridge = bbX + 266; // Largura exata de 252 m na Ponte de Westminster
    const eastAtEye = eyeX - 2; // Pernas da London Eye ficam em eyeX + 14 (16 m em terra firme), balsas em eyeX - 24 (na água!)
    const eastNorthOpen = eyeX + 80;

    // Curva suave do cais de South Bank até a Ponte de Westminster
    const kToBridge = smoothstep(eyeZ + 28, bridgeZ - 14, z);
    // Reabertura ao Norte da London Eye
    const kToNorth = 1 - smoothstep(eyeZ - 155, eyeZ - 38, z);

    let x = eastAtEye + (eastAtBridge - eastAtEye) * kToBridge;
    if (z < eyeZ - 38) {
      x = eastAtEye + (eastNorthOpen - eastAtEye) * kToNorth;
    }
    return x;
  };

  const isInsideWater = (x: number, z: number, margin = 0): boolean => {
    const wx = getWestBankX(z);
    const ex = getEastBankX(z);
    return x > wx - margin && x < ex + margin;
  };

  return { eyeX, eyeZ, bbX, bbZ, bridgeZ, getWestBankX, getEastBankX, isInsideWater };
}

/**
 * Remove os prédios genéricos da área central de Westminster / Big Ben / London Eye / Rio Tâmisa
 * e realoca-os para a área vazia externa (horizonte urbano distante, fora do canal do Tâmisa),
 * filtrando também águas parciais e vias que cruzam a água.
 */
export function prepareLondonWaterfrontData(
  data: RealCityData,
  profile: RealCityGeographyProfile
): RealCityData {
  if (profile.profileId !== 'london_50km') return data;

  const { eyeX, eyeZ, bbX, bbZ, bridgeZ, getWestBankX, getEastBankX, isInsideWater } =
    createThamesBankSampler(profile);
  const centerX = (bbX + eyeX) * 0.5;
  const centerZ = (bbZ + eyeZ) * 0.5;

  const isInClearedWaterfrontZone = (x: number, z: number, pad = 0): boolean => {
    // Grande área vazia aberta ao redor do Big Ben, London Eye, Ponte de Westminster e Rio Tâmisa
    if (Math.hypot(x - centerX, z - centerZ) < 440 + pad) return true;
    // Faixa completa do Rio Tâmisa + margens e alamedas ribeirinhas
    if (x > getWestBankX(z) - (95 + pad) && x < getEastBankX(z) + (95 + pad)) return true;
    // Corredor da Ponte de Westminster e seus acessos
    if (Math.abs(z - bridgeZ) < 62 + pad && x > bbX - 240 && x < bbX + 520) return true;
    return false;
  };

  const keptBuildings: RealCityBuilding[] = [];
  const toRelocate: RealCityBuilding[] = [];

  for (let i = 0; i < data.buildings.length; i++) {
    const b = data.buildings[i];
    const halfSpan = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) * 0.5;
    if (isInClearedWaterfrontZone(b.cx, b.cz, halfSpan)) {
      toRelocate.push(b);
    } else {
      keptBuildings.push(b);
    }
  }

  // Realoca os prédios removidos para áreas vazias externas (Oeste distante e Leste distante),
  // mantendo-os fora do canal do Rio Tâmisa e com espaçamento limpo entre lotes.
  const relocatedBuildings: RealCityBuilding[] = [];
  let lotCursor = 0;
  for (let i = 0; i < toRelocate.length; i++) {
    const b = toRelocate[i];
    const bw = Math.max(4, b.maxX - b.minX);
    const bd = Math.max(4, b.maxZ - b.minZ);
    const bRad = Math.hypot(bw, bd) * 0.52;

    let placed = false;
    for (let attempt = 0; attempt < 24 && !placed; attempt++) {
      const idx = lotCursor++;
      const side = idx % 2 === 0 ? -1 : 1; // -1 = Oeste distante, +1 = Leste distante
      const ringLayer = Math.floor(idx / 28);
      const laneIdx = Math.floor((idx % 28) / 2);
      const baseAngle = ((laneIdx - 6.5) / 14) * 1.45;
      const distOut = 640 + ringLayer * 72 + ((idx * 17) % 34);
      const tx = centerX + side * (Math.cos(baseAngle) * distOut + 140);
      const tz = centerZ + Math.sin(baseAngle) * (distOut * 1.18);

      if (isInClearedWaterfrontZone(tx, tz, bRad + 20)) continue;
      if (tx > getWestBankX(tz) - (bRad + 65) && tx < getEastBankX(tz) + (bRad + 65)) continue;

      let overlap = false;
      for (let k = 0; k < keptBuildings.length && !overlap; k++) {
        const kb = keptBuildings[k];
        if (Math.hypot(kb.cx - tx, kb.cz - tz) < bRad + Math.max(kb.maxX - kb.minX, kb.maxZ - kb.minZ) * 0.55 + 6) {
          overlap = true;
        }
      }
      for (let k = 0; k < relocatedBuildings.length && !overlap; k++) {
        const rb = relocatedBuildings[k];
        if (Math.hypot(rb.cx - tx, rb.cz - tz) < bRad + Math.max(rb.maxX - rb.minX, rb.maxZ - rb.minZ) * 0.55 + 6) {
          overlap = true;
        }
      }
      if (overlap) continue;

      const dx = tx - b.cx;
      const dz = tz - b.cz;
      relocatedBuildings.push({
        ...b,
        polygon: b.polygon.map(([px, pz]) => [px + dx, pz + dz] as [number, number]),
        minX: b.minX + dx,
        maxX: b.maxX + dx,
        minZ: b.minZ + dz,
        maxZ: b.maxZ + dz,
        cx: tx,
        cz: tz,
      });
      placed = true;
    }
  }

  // Filtra polígonos parciais de água no centro (substituídos pelo Rio Tâmisa contínuo em tamanho real)
  const filteredWaters = data.waters.filter((w) => {
    if (!w.polygon || w.polygon.length === 0) return false;
    let cx = 0;
    let cz = 0;
    for (const [px, pz] of w.polygon) {
      cx += px;
      cz += pz;
    }
    cx /= w.polygon.length;
    cz /= w.polygon.length;
    return !isInsideWater(cx, cz, 45) && Math.hypot(cx - centerX, cz - centerZ) > 520;
  });

  // Filtra ruas que atravessariam a água ou os monumentos centrais e adiciona alamedas reais das margens + Ponte
  const filteredRoads: RealCityRoad[] = data.roads.filter((r) => {
    if (!r.points || r.points.length < 2) return false;
    for (let i = 0; i < r.points.length; i++) {
      const [rx, rz] = r.points[i];
      if (isInsideWater(rx, rz, 10)) return false;
      if (Math.hypot(rx - bbX, rz - bbZ) < 22) return false;
      if (Math.hypot(rx - eyeX, rz - eyeZ) < 24) return false;
      // Área do Palácio de Westminster na margem Oeste
      if (rx >= bbX - 48 && rx <= bbX - 4 && rz >= bbZ + 44 && rz <= bbZ + 184) return false;
    }
    return true;
  });

  // Adiciona alameda Victoria Embankment (Margem Oeste), South Bank Walk (Margem Leste) e acesso à Ponte de Westminster
  const westBoulevardPts: Array<[number, number]> = [];
  const eastBoulevardPts: Array<[number, number]> = [];
  for (let z = eyeZ - 640; z <= eyeZ + 640; z += 40) {
    westBoulevardPts.push([getWestBankX(z) - 16, z]);
    eastBoulevardPts.push([getEastBankX(z) + 18, z]);
  }
  filteredRoads.push(
    {
      id: 'london_victoria_embankment',
      points: westBoulevardPts,
      width: 11,
      kind: 'primary',
    },
    {
      id: 'london_south_bank_road',
      points: eastBoulevardPts,
      width: 10,
      kind: 'secondary',
    },
    {
      id: 'london_westminster_bridge_approach_west',
      points: [
        [bbX - 320, bridgeZ],
        [getWestBankX(bridgeZ) - 4, bridgeZ],
      ],
      width: 16,
      kind: 'primary',
    },
    {
      id: 'london_westminster_bridge_approach_east',
      points: [
        [getEastBankX(bridgeZ) + 4, bridgeZ],
        [getEastBankX(bridgeZ) + 320, bridgeZ],
      ],
      width: 16,
      kind: 'primary',
    }
  );

  // Ponto de spawn seco e panorâmico na Praça do Parlamento / Victoria Embankment frente ao Big Ben e Tâmisa
  const safeSpawn: [number, number] = [bbX - 24, bbZ - 20];

  return {
    ...data,
    buildings: [...keptBuildings, ...relocatedBuildings],
    waters: filteredWaters,
    roads: filteredRoads,
    spawnPoint: safeSpawn,
  };
}

/**
 * Constrói o Rio Tâmisa contínuo em tamanho real (~250 m de largura x 3.300 m de extensão),
 * as muralhas de pedra de Victoria Embankment e South Bank, e a Ponte de Westminster
 * em escala real (252 m de vão sobre a água x 26 m de largura, 7 arcos góticos verdes e 6 pilares).
 */
export function buildLondonThamesAndWestminsterBridge(
  cityGroup: THREE.Group,
  profile: RealCityGeographyProfile,
  isSoftwareGl: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): LondonWaterfrontController {
  const { eyeZ, bbX, bridgeZ, getWestBankX, getEastBankX, isInsideWater } =
    createThamesBankSampler(profile);

  const westBridgeX = getWestBankX(bridgeZ);
  const eastBridgeX = getEastBankX(bridgeZ);
  const riverSpanWidth = eastBridgeX - westBridgeX; // ~252 m
  const bridgeCenterX = (westBridgeX + eastBridgeX) * 0.5;
  const deckY = 8.4;
  const rampLen = 44;

  // 1. Geometria contínua da superfície do Rio Tâmisa (3.300 m Norte-Sul)
  const zMin = eyeZ - 1650;
  const zMax = eyeZ + 1650;
  const zStep = 22;
  const zSamples: number[] = [];
  for (let z = zMin; z <= zMax + 0.01; z += zStep) {
    zSamples.push(z);
  }

  const riverVerts: number[] = [];
  const riverIndices: number[] = [];
  const riverUvs: number[] = [];

  for (let i = 0; i < zSamples.length; i++) {
    const z = zSamples[i];
    const wx = getWestBankX(z);
    const ex = getEastBankX(z);
    const vCoord = (z - zMin) / 40;
    riverVerts.push(wx, -0.16, z, ex, -0.16, z);
    riverUvs.push(0, vCoord, (ex - wx) / 40, vCoord);
    if (i < zSamples.length - 1) {
      const base = i * 2;
      riverIndices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const riverGeo = trackGeo(new THREE.BufferGeometry());
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverVerts, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(riverUvs, 2));
  riverGeo.setIndex(riverIndices);
  riverGeo.computeVertexNormals();

  const thamesWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b415c,
      roughness: 0.14,
      metalness: 0.82,
      emissive: new THREE.Color(0x051f2e),
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  const riverMesh = new THREE.Mesh(riverGeo, thamesWaterMat);
  riverMesh.receiveShadow = !isSoftwareGl;
  cityGroup.add(riverMesh);

  // Leito escuro sob a água + faixa sutil de maré nas margens
  const bankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 }));
  const copingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 }));
  const promWalkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));

  const buildEmbankmentWall = (isWest: boolean) => {
    const wallVerts: number[] = [];
    const wallIndices: number[] = [];
    const topVerts: number[] = [];
    const topIndices: number[] = [];
    const wallBottom = -0.5;
    const wallTop = 1.28;
    const promW = 9.0;

    for (let i = 0; i < zSamples.length; i++) {
      const z = zSamples[i];
      const bx = isWest ? getWestBankX(z) : getEastBankX(z);
      const inlandDir = isWest ? -1 : 1;

      // Face vertical do cais voltada para a água
      wallVerts.push(bx, wallBottom, z, bx, wallTop, z);
      // Calçadão de granito ribeirinho
      topVerts.push(bx, wallTop, z, bx + inlandDir * promW, wallTop, z);

      if (i < zSamples.length - 1) {
        const b = i * 2;
        if (isWest) {
          wallIndices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          topIndices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
        } else {
          wallIndices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
          topIndices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
    }

    const wallGeo = trackGeo(new THREE.BufferGeometry());
    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallVerts, 3));
    wallGeo.setIndex(wallIndices);
    wallGeo.computeVertexNormals();
    const wallMesh = new THREE.Mesh(wallGeo, bankMat);
    cityGroup.add(wallMesh);

    const topGeo = trackGeo(new THREE.BufferGeometry());
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topVerts, 3));
    topGeo.setIndex(topIndices);
    topGeo.computeVertexNormals();
    const topMesh = new THREE.Mesh(topGeo, promWalkMat);
    topMesh.receiveShadow = !isSoftwareGl;
    cityGroup.add(topMesh);
  };

  buildEmbankmentWall(true);
  buildEmbankmentWall(false);

  // Parapeito de granito e postes clássicos de margem próximos ao centro
  const parapetPostGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.95, 0.45));
  const riverRailGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.25, 22.0));
  for (let z = eyeZ - 360; z <= eyeZ + 380; z += 22) {
    const wx = getWestBankX(z);
    const ex = getEastBankX(z);
    const wPost = new THREE.Mesh(parapetPostGeo, copingMat);
    wPost.position.set(wx - 0.25, 1.75, z);
    cityGroup.add(wPost);

    const ePost = new THREE.Mesh(parapetPostGeo, copingMat);
    ePost.position.set(ex + 0.25, 1.75, z);
    cityGroup.add(ePost);

    if (z + 22 <= eyeZ + 380) {
      const wNext = getWestBankX(z + 22);
      const eNext = getEastBankX(z + 22);
      const wRail = new THREE.Mesh(riverRailGeo, bankMat);
      wRail.position.set((wx + wNext) * 0.5 - 0.25, 1.85, z + 11);
      wRail.rotation.y = Math.atan2(wNext - wx, 22);
      cityGroup.add(wRail);

      const eRail = new THREE.Mesh(riverRailGeo, bankMat);
      eRail.position.set((ex + eNext) * 0.5 + 0.25, 1.85, z + 11);
      eRail.rotation.y = Math.atan2(eNext - ex, 22);
      cityGroup.add(eRail);
    }
  }

  // 2. PONTE DE WESTMINSTER EM TAMANHO REAL (252 m de vão x 26 m de largura, 7 arcos góticos verdes, 6 pilares no Tâmisa)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(bridgeCenterX, 0, bridgeZ);

  const westminsterGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.44, metalness: 0.42 })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.65 })
  );
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.78 })
  );
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.88, metalness: 0.05 })
  );
  const sidewalkDeckMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, metalness: 0.05 })
  );
  const laneWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 })
  );
  const bridgeLampBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xffd166,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    })
  );

  const halfSpan = riverSpanWidth * 0.5; // ~126 m
  const totalDeckLen = riverSpanWidth + 20; // 272 m cobrindo encontros das duas margens
  const deckW = 26;

  // Tabuleiro principal (asfalto central 16 m + calçadas elevadas Norte/Sul 4.8 m cada)
  const mainDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalDeckLen, 1.3, deckW)),
    darkIronMat
  );
  mainDeck.position.y = deckY - 0.65;
  mainDeck.castShadow = !isSoftwareGl;
  mainDeck.receiveShadow = !isSoftwareGl;
  bridgeGroup.add(mainDeck);

  const roadSurface = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalDeckLen, 0.14, 16.2)),
    asphaltMat
  );
  roadSurface.position.y = deckY + 0.07;
  roadSurface.receiveShadow = !isSoftwareGl;
  bridgeGroup.add(roadSurface);

  // Faixas tracejadas de tráfego (4 pistas)
  const dashGeo = trackGeo(new THREE.BoxGeometry(4.4, 0.04, 0.22));
  [-4.0, 0.0, 4.0].forEach((lz, lIdx) => {
    if (lIdx === 1) {
      // Linha dupla central contínua
      const centerLine = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(totalDeckLen, 0.04, 0.24)),
        goldTrimMat
      );
      centerLine.position.set(0, deckY + 0.14, lz);
      bridgeGroup.add(centerLine);
    } else {
      for (let dx = -halfSpan + 4; dx <= halfSpan - 4; dx += 10) {
        const dash = new THREE.Mesh(dashGeo, laneWhiteMat);
        dash.position.set(dx, deckY + 0.14, lz);
        bridgeGroup.add(dash);
      }
    }
  });

  // Calçadas elevadas + parapeitos góticos verdes + luminárias vitorianas (Norte & Sul)
  const parapetRailGeo = trackGeo(new THREE.BoxGeometry(totalDeckLen, 0.22, 0.42));
  const parapetBaseGeo = trackGeo(new THREE.BoxGeometry(totalDeckLen, 0.45, 0.5));
  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 3.6, 8));
  const lampGlobeGeo = trackGeo(new THREE.SphereGeometry(0.28, 8, 8));

  [-1, 1].forEach((side) => {
    const sw = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalDeckLen, 0.34, 4.8)),
      sidewalkDeckMat
    );
    sw.position.set(0, deckY + 0.17, side * 10.5);
    sw.receiveShadow = !isSoftwareGl;
    bridgeGroup.add(sw);

    const railBase = new THREE.Mesh(parapetBaseGeo, westminsterGreenMat);
    railBase.position.set(0, deckY + 0.54, side * 12.7);
    bridgeGroup.add(railBase);

    const railTop = new THREE.Mesh(parapetRailGeo, westminsterGreenMat);
    railTop.position.set(0, deckY + 1.48, side * 12.7);
    bridgeGroup.add(railTop);

    // Medalhões dourados na faixa externa
    const fascia = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalDeckLen, 0.55, 0.32)),
      westminsterGreenMat
    );
    fascia.position.set(0, deckY - 0.18, side * 13.05);
    bridgeGroup.add(fascia);
  });

  // 7 Vãos em arco gótico + 6 Pilares de granito dentro do Rio Tâmisa + Postes de iluminação
  const numSpans = 7;
  const spanLen = riverSpanWidth / numSpans; // 36.0 m cada arco!
  const pierGeo = trackGeo(new THREE.BoxGeometry(3.8, 10.2, deckW + 2.4));
  const cutwaterGeo = trackGeo(new THREE.CylinderGeometry(1.9, 2.2, 10.2, 6));
  const pierCapGeo = trackGeo(new THREE.BoxGeometry(4.6, 0.85, deckW + 3.2));

  for (let pi = 0; pi <= numSpans; pi++) {
    const px = -halfSpan + pi * spanLen;
    if (pi > 0 && pi < numSpans) {
      // Pilar de granito no leito do rio
      const pier = new THREE.Mesh(pierGeo, bankMat);
      pier.position.set(px, 3.8, 0);
      pier.castShadow = !isSoftwareGl;
      pier.receiveShadow = !isSoftwareGl;
      bridgeGroup.add(pier);

      [-1, 1].forEach((endSide) => {
        const cw = new THREE.Mesh(cutwaterGeo, bankMat);
        cw.position.set(px, 3.8, endSide * (deckW * 0.5 + 1.1));
        bridgeGroup.add(cw);
      });

      const cap = new THREE.Mesh(pierCapGeo, copingMat);
      cap.position.set(px, deckY - 0.85, 0);
      bridgeGroup.add(cap);
    } else {
      // Encontros de pedra nas duas margens
      const abutment = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(10, 10.4, deckW + 4)),
        bankMat
      );
      abutment.position.set(px + (pi === 0 ? -4 : 4), 3.9, 0);
      bridgeGroup.add(abutment);
    }

    // Postes vitorianos sobre cada pilar e centro de vão
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(lampPostGeo, darkIronMat);
      post.position.set(px, deckY + 2.2, side * 12.55);
      bridgeGroup.add(post);

      const globe = new THREE.Mesh(lampGlobeGeo, bridgeLampBulbMat);
      globe.position.set(px, deckY + 4.15, side * 12.55);
      bridgeGroup.add(globe);
    });
  }

  // Arcos de ferro fundido verde-Westminster nos 7 vãos
  const archSegments = 10;
  const archRibDepth = 0.65;
  const archRibThick = 0.72;
  const strutGeo = trackGeo(new THREE.BoxGeometry(0.42, 1, 0.36));

  for (let s = 0; s < numSpans; s++) {
    const xStart = -halfSpan + s * spanLen;
    const xCenter = xStart + spanLen * 0.5;
    const archRise = 5.4;
    const springY = deckY - 6.35; // Base do arco acima da linha d'água (y ≈ 2.05)

    for (let seg = 0; seg < archSegments; seg++) {
      const u0 = -1 + (seg / archSegments) * 2;
      const u1 = -1 + ((seg + 1) / archSegments) * 2;
      const lx0 = xCenter + u0 * (spanLen * 0.48);
      const lx1 = xCenter + u1 * (spanLen * 0.48);
      const ly0 = springY + (1 - u0 * u0) * archRise;
      const ly1 = springY + (1 - u1 * u1) * archRise;
      const segLen = Math.hypot(lx1 - lx0, ly1 - ly0);
      const tilt = Math.atan2(ly1 - ly0, lx1 - lx0);

      [-12.6, -4.2, 4.2, 12.6].forEach((rz) => {
        const rib = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(segLen + 0.15, archRibDepth, archRibThick)),
          westminsterGreenMat
        );
        rib.position.set((lx0 + lx1) * 0.5, (ly0 + ly1) * 0.5, rz);
        rib.rotation.z = tilt;
        bridgeGroup.add(rib);
      });

      // Montantes verticais entre o arco e o tabuleiro nas faces externas
      if (seg % 2 === 1) {
        const spandrelH = Math.max(0.4, deckY - 0.7 - ly0);
        [-12.6, 12.6].forEach((rz) => {
          const strut = new THREE.Mesh(strutGeo, westminsterGreenMat);
          strut.scale.y = spandrelH;
          strut.position.set(lx0, ly0 + spandrelH * 0.5, rz);
          bridgeGroup.add(strut);
        });
      }
    }

    // Brasão dourado no topo de cada arco externo
    [-12.95, 12.95].forEach((rz) => {
      const crest = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.24, 12)),
        goldTrimMat
      );
      crest.rotation.x = Math.PI / 2;
      crest.position.set(xCenter, deckY - 0.55, rz);
      bridgeGroup.add(crest);
    });
  }

  // Rampas de acesso suaves em pedra/asfalto nas duas margens (conectam nível da rua y=0.03 até y=8.4)
  const buildApproachRamp = (isWestSide: boolean) => {
    const startX = isWestSide ? -halfSpan - 8 : halfSpan + 8;
    const endX = isWestSide ? startX - rampLen : startX + rampLen;
    const rampAngle = Math.atan2(deckY, rampLen);
    const hypoLen = Math.hypot(rampLen, deckY);

    const rampMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hypoLen, 1.2, deckW)),
      bankMat
    );
    rampMesh.position.set((startX + endX) * 0.5, deckY * 0.5 - 0.55, 0);
    rampMesh.rotation.z = isWestSide ? rampAngle : -rampAngle;
    rampMesh.receiveShadow = !isSoftwareGl;
    bridgeGroup.add(rampMesh);

    const rampRoad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hypoLen, 0.14, 16.2)),
      asphaltMat
    );
    rampRoad.position.set((startX + endX) * 0.5, deckY * 0.5 + 0.08, 0);
    rampRoad.rotation.z = isWestSide ? rampAngle : -rampAngle;
    rampRoad.receiveShadow = !isSoftwareGl;
    bridgeGroup.add(rampRoad);
  };

  buildApproachRamp(true);
  buildApproachRamp(false);

  cityGroup.add(bridgeGroup);

  const bridgeDeckHeightAt = (x: number, z: number): number => {
    if (Math.abs(z - bridgeZ) > deckW * 0.5 + 0.4) return -999;
    const localX = x - bridgeCenterX;
    if (Math.abs(localX) <= halfSpan + 8) {
      return deckY + 0.15;
    }
    const distPast = Math.abs(localX) - (halfSpan + 8);
    if (distPast > 0 && distPast <= rampLen) {
      return (1 - distPast / rampLen) * (deckY + 0.15);
    }
    return -999;
  };

  const updateWaterfront = (elapsedSec: number, polesOn: boolean) => {
    const shimmer = 0.18 + Math.sin(elapsedSec * 1.15) * 0.04;
    thamesWaterMat.emissiveIntensity = polesOn ? shimmer + 0.08 : shimmer * 0.5;
    bridgeLampBulbMat.emissiveIntensity = polesOn ? 2.6 : 0.15;
  };

  return {
    bridgeDeckHeightAt,
    isInsideWater,
    updateWaterfront,
  };
}
