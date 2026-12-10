import {
  RealCityBuilding,
  RealCityData,
  RealCityElevationGrid,
  RealCityGeoPoint,
  RealCityPlaceLabel,
  RealCityPolygonFeature,
  RealCityRoad,
  RealCitySearchResult,
  RealCityWaterway,
} from '../types/solar';
import { NOAA_LOCATIONS } from '../data/noaaLocations';
import { pointInPolygon2D, REAL_CITY_RADIUS_KM } from './geoProjection';

export const WORLD_CITY_PRESETS: RealCitySearchResult[] = [
  // Brasil (incluindo pontos geográficos icônicos)
  { name: 'Santos (Litoral)', displayName: 'Santos (Praia do Gonzaga, Jardim da Orla & Porto), SP, Brasil', lat: -23.9685, lng: -46.332, country: 'Brasil', region: 'Brasil' },
  { name: 'São Paulo', displayName: 'São Paulo, Brasil', lat: -23.5614, lng: -46.6559, country: 'Brasil', region: 'Brasil' },
  { name: 'Rio de Janeiro', displayName: 'Rio de Janeiro, Brasil', lat: -22.9068, lng: -43.1729, country: 'Brasil', region: 'Brasil' },
  { name: 'Copacabana (Rio)', displayName: 'Praia de Copacabana, Rio de Janeiro, Brasil', lat: -22.9714, lng: -43.1823, country: 'Brasil', region: 'Brasil' },
  { name: 'Pão de Açúcar (Urca)', displayName: 'Pão de Açúcar / Urca, Rio de Janeiro, Brasil', lat: -22.9492, lng: -43.1546, country: 'Brasil', region: 'Brasil' },
  { name: 'Campos do Jordão', displayName: 'Campos do Jordão (Serra da Mantiqueira), SP, Brasil', lat: -22.7394, lng: -45.5914, country: 'Brasil', region: 'Brasil' },
  { name: 'Gramado', displayName: 'Gramado (Serra Gaúcha), RS, Brasil', lat: -29.3746, lng: -50.8764, country: 'Brasil', region: 'Brasil' },
  { name: 'Brasília', displayName: 'Brasília, DF, Brasil', lat: -15.7938, lng: -47.8827, country: 'Brasil', region: 'Brasil' },
  { name: 'Salvador', displayName: 'Salvador, Bahia, Brasil', lat: -12.9714, lng: -38.5014, country: 'Brasil', region: 'Brasil' },
  { name: 'Recife', displayName: 'Recife, Pernambuco, Brasil', lat: -8.0476, lng: -34.8770, country: 'Brasil', region: 'Brasil' },
  { name: 'Fortaleza', displayName: 'Fortaleza, Ceará, Brasil', lat: -3.7319, lng: -38.5267, country: 'Brasil', region: 'Brasil' },
  { name: 'Manaus', displayName: 'Manaus, Amazonas, Brasil', lat: -3.1190, lng: -60.0217, country: 'Brasil', region: 'Brasil' },
  { name: 'Rio Branco', displayName: 'Rio Branco, Acre, Brasil', lat: -9.9750, lng: -67.8243, country: 'Brasil', region: 'Brasil' },
  { name: 'Cuiabá', displayName: 'Cuiabá, Mato Grosso, Brasil', lat: -15.6014, lng: -56.0979, country: 'Brasil', region: 'Brasil' },
  { name: 'Campo Grande', displayName: 'Campo Grande, MS, Brasil', lat: -20.4697, lng: -54.6201, country: 'Brasil', region: 'Brasil' },
  { name: 'Belém', displayName: 'Belém, Pará, Brasil', lat: -1.4558, lng: -48.5044, country: 'Brasil', region: 'Brasil' },
  { name: 'Altamira', displayName: 'Altamira / Oeste Paraense, PA, Brasil', lat: -3.2033, lng: -52.2064, country: 'Brasil', region: 'Brasil' },
  { name: 'Palmas / Araguaína', displayName: 'Palmas / Araguaína, Tocantins, Brasil', lat: -10.2491, lng: -48.3243, country: 'Brasil', region: 'Brasil' },
  { name: 'Curitiba', displayName: 'Curitiba, Paraná, Brasil', lat: -25.4284, lng: -49.2733, country: 'Brasil', region: 'Brasil' },
  { name: 'Porto Alegre', displayName: 'Porto Alegre, RS, Brasil', lat: -30.0346, lng: -51.2177, country: 'Brasil', region: 'Brasil' },
  { name: 'Fernando de Noronha', displayName: 'Fernando de Noronha, PE, Brasil', lat: -3.8549, lng: -32.4233, country: 'Brasil', region: 'Brasil' },
  // Américas
  { name: 'Nova York', displayName: 'Manhattan, Nova York, EUA', lat: 40.758, lng: -73.9855, country: 'Estados Unidos', region: 'Américas' },
  { name: 'San Francisco (Golden Gate)', displayName: 'San Francisco / Golden Gate, EUA', lat: 37.8078, lng: -122.4750, country: 'Estados Unidos', region: 'Américas' },
  { name: 'Miami', displayName: 'Miami Beach, Flórida, EUA', lat: 25.7617, lng: -80.1918, country: 'Estados Unidos', region: 'Américas' },
  { name: 'Los Angeles', displayName: 'Los Angeles, Califórnia, EUA', lat: 34.0522, lng: -118.2437, country: 'Estados Unidos', region: 'Américas' },
  { name: 'Toronto', displayName: 'Toronto, Canadá', lat: 43.6532, lng: -79.3832, country: 'Canadá', region: 'Américas' },
  { name: 'Vancouver (BC)', displayName: 'Vancouver, Colúmbia Britânica, Canadá', lat: 49.2827, lng: -123.1207, country: 'Canadá', region: 'Américas' },
  { name: 'Calgary (Alberta)', displayName: 'Calgary, Alberta, Canadá', lat: 51.0447, lng: -114.0719, country: 'Canadá', region: 'Américas' },
  { name: 'Edmonton (Alberta)', displayName: 'Edmonton, Alberta, Canadá', lat: 53.5461, lng: -113.4938, country: 'Canadá', region: 'Américas' },
  { name: 'Yellowknife (NWT)', displayName: 'Yellowknife, Territórios do Noroeste, Canadá', lat: 62.4540, lng: -114.3718, country: 'Canadá', region: 'Américas' },
  { name: 'Winnipeg (Manitoba)', displayName: 'Winnipeg, Manitoba, Canadá', lat: 49.8951, lng: -97.1384, country: 'Canadá', region: 'Américas' },
  { name: 'Cidade do México', displayName: 'Cidade do México, México', lat: 19.4326, lng: -99.1332, country: 'México', region: 'Américas' },
  { name: 'Havana', displayName: 'Havana, Cuba', lat: 23.1365, lng: -82.3589, country: 'Cuba', region: 'Américas' },
  { name: 'Bogotá', displayName: 'Bogotá, Colômbia', lat: 4.7110, lng: -74.0721, country: 'Colômbia', region: 'Américas' },
  { name: 'Lima', displayName: 'Lima, Peru', lat: -12.0464, lng: -77.0428, country: 'Peru', region: 'Américas' },
  { name: 'Santiago', displayName: 'Santiago, Chile', lat: -33.4489, lng: -70.6693, country: 'Chile', region: 'Américas' },
  { name: 'Buenos Aires', displayName: 'Buenos Aires, Argentina', lat: -34.6037, lng: -58.3816, country: 'Argentina', region: 'Américas' },
  { name: 'Ushuaia', displayName: 'Ushuaia, Terra do Fogo, Argentina', lat: -54.8019, lng: -68.3030, country: 'Argentina', region: 'Américas' },
  // Europa
  { name: 'Serra da Estrela (Torre)', displayName: 'Serra da Estrela (Torre 1.993 m), Portugal', lat: 40.3219, lng: -7.6129, country: 'Portugal', region: 'Europa' },
  { name: 'Lisboa', displayName: 'Lisboa, Portugal', lat: 38.7223, lng: -9.1393, country: 'Portugal', region: 'Europa' },
  { name: 'Londres (Westminster & Big Ben)', displayName: 'Big Ben (150 m SW da London Eye), Londres, Reino Unido', lat: 51.502371, lng: -0.121073, country: 'Reino Unido', region: 'Europa' },
  { name: 'Londres', displayName: 'Londres (Trafalgar Square), Reino Unido', lat: 51.5074, lng: -0.1278, country: 'Reino Unido', region: 'Europa' },
  { name: 'Paris', displayName: 'Paris, França', lat: 48.8566, lng: 2.3522, country: 'França', region: 'Europa' },
  { name: 'Chamonix / Mont Blanc', displayName: 'Chamonix / Mont Blanc (Alpes), França', lat: 45.9237, lng: 6.8694, country: 'França', region: 'Europa' },
  { name: 'Madri', displayName: 'Madri, Espanha', lat: 40.4168, lng: -3.7038, country: 'Espanha', region: 'Europa' },
  { name: 'Puerta del Sol (Madri)', displayName: 'Puerta del Sol, Real Casa de Correos & Tío Pepe, Madri, Espanha', lat: 40.4169, lng: -3.7038, country: 'Espanha', region: 'Europa' },
  { name: 'Santiago de Compostela (Galiza)', displayName: 'Santiago de Compostela, Galiza, Espanha', lat: 42.8782, lng: -8.5448, country: 'Espanha', region: 'Europa' },
  { name: 'Vigo (Galiza)', displayName: 'Vigo & Rias Baixas, Galiza, Espanha', lat: 42.2406, lng: -8.7207, country: 'Espanha', region: 'Europa' },
  { name: 'A Coruña (Galiza)', displayName: 'A Coruña & Torre de Hércules, Galiza, Espanha', lat: 43.3623, lng: -8.4115, country: 'Espanha', region: 'Europa' },
  { name: 'Roma', displayName: 'Roma, Itália', lat: 41.9028, lng: 12.4964, country: 'Itália', region: 'Europa' },
  { name: 'Berlim', displayName: 'Berlim, Alemanha', lat: 52.5200, lng: 13.4050, country: 'Alemanha', region: 'Europa' },
  { name: 'Atenas', displayName: 'Atenas, Grécia', lat: 37.9838, lng: 23.7275, country: 'Grécia', region: 'Europa' },
  { name: 'Moscou', displayName: 'Moscou, Rússia', lat: 55.7558, lng: 37.6173, country: 'Rússia', region: 'Europa' },
  { name: 'Reykjavík', displayName: 'Reykjavík, Islândia', lat: 64.1466, lng: -21.9426, country: 'Islândia', region: 'Europa' },
  // África & Oriente Médio
  { name: 'Cairo', displayName: 'Cairo, Egito', lat: 30.0444, lng: 31.2357, country: 'Egito', region: 'África & Oriente' },
  { name: 'Casablanca', displayName: 'Casablanca, Marrocos', lat: 33.5731, lng: -7.5898, country: 'Marrocos', region: 'África & Oriente' },
  { name: 'Cidade do Cabo', displayName: 'Cidade do Cabo, África do Sul', lat: -33.9249, lng: 18.4241, country: 'África do Sul', region: 'África & Oriente' },
  { name: 'Nairóbi', displayName: 'Nairóbi, Quênia', lat: -1.2921, lng: 36.8219, country: 'Quênia', region: 'África & Oriente' },
  { name: 'Dubai', displayName: 'Downtown Dubai, EAU', lat: 25.1972, lng: 55.2744, country: 'Emirados Árabes', region: 'África & Oriente' },
  { name: 'Istambul', displayName: 'Istambul, Turquia', lat: 41.0082, lng: 28.9784, country: 'Turquia', region: 'África & Oriente' },
  // Ásia
  { name: 'Tóquio', displayName: 'Shinjuku, Tóquio, Japão', lat: 35.6895, lng: 139.6917, country: 'Japão', region: 'Ásia' },
  { name: 'Seul', displayName: 'Seul, Coreia do Sul', lat: 37.5665, lng: 126.9780, country: 'Coreia do Sul', region: 'Ásia' },
  { name: 'Pequim', displayName: 'Pequim, China', lat: 39.9042, lng: 116.4074, country: 'China', region: 'Ásia' },
  { name: 'Singapura', displayName: 'Singapura', lat: 1.3521, lng: 103.8198, country: 'Singapura', region: 'Ásia' },
  { name: 'Bangkok', displayName: 'Bangkok, Tailândia', lat: 13.7563, lng: 100.5018, country: 'Tailândia', region: 'Ásia' },
  { name: 'Nova Delhi', displayName: 'Nova Delhi, Índia', lat: 28.6139, lng: 77.2090, country: 'Índia', region: 'Ásia' },
  // Oceania & Pacífico
  { name: 'Sydney', displayName: 'Sydney, Austrália', lat: -33.8688, lng: 151.2093, country: 'Austrália', region: 'Oceania' },
  { name: 'Auckland', displayName: 'Auckland, Nova Zelândia', lat: -36.8485, lng: 174.7633, country: 'Nova Zelândia', region: 'Oceania' },
  { name: 'Honolulu', displayName: 'Honolulu, Havaí, EUA', lat: 21.3069, lng: -157.8583, country: 'Estados Unidos', region: 'Oceania' },
  { name: 'Kiritimati', displayName: 'Kiritimati (UTC+14), Kiribati', lat: 1.8721, lng: -157.4278, country: 'Kiribati', region: 'Oceania' },
];

export async function searchWorldCities(query: string): Promise<RealCitySearchResult[]> {
  const q = query.trim();
  if (!q) return WORLD_CITY_PRESETS;

  const qLower = q.toLowerCase();
  const localMatches: RealCitySearchResult[] = [];

  for (const preset of WORLD_CITY_PRESETS) {
    if (
      preset.name.toLowerCase().includes(qLower) ||
      preset.displayName.toLowerCase().includes(qLower)
    ) {
      localMatches.push(preset);
    }
  }

  for (const loc of NOAA_LOCATIONS) {
    if (
      loc.name.toLowerCase().includes(qLower) ||
      loc.country.toLowerCase().includes(qLower)
    ) {
      if (!localMatches.some((m) => Math.hypot(m.lat - loc.latitude, m.lng - loc.longitude) < 0.08)) {
        localMatches.push({
          name: loc.name,
          displayName: `${loc.name}, ${loc.country}`,
          lat: loc.latitude,
          lng: loc.longitude,
          country: loc.country,
        });
      }
    }
  }

  try {
    const res = await fetch(`/api/city-search?q=${encodeURIComponent(q)}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const json = await res.json();
      const apiResults: RealCitySearchResult[] = Array.isArray(json?.results) ? json.results : [];
      if (apiResults.length > 0) {
        return apiResults;
      }
    }
  } catch {
    // Fallback to local matches cleanly
  }

  return localMatches;
}

function seededRand(seed: number): () => number {
  let s = Math.abs(Math.floor(seed * 9301 + 49297)) % 233280;
  if (s <= 0) s = 1337;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function normalizePolygonBuilding(raw: any, fallbackIdx = 0): RealCityBuilding | null {
  const pts: Array<[number, number]> = raw?.polygon;
  if (!Array.isArray(pts) || pts.length < 3) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let sumX = 0;
  let sumZ = 0;

  for (const [x, z] of pts) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    sumX += x;
    sumZ += z;
  }

  const w = maxX - minX;
  const d = maxZ - minZ;
  if (w < 1.8 || d < 1.8) return null;

  const rawId = String(raw.id || `b_${fallbackIdx}`);
  const height = Math.max(4.0, Math.min(600, Number(raw.height) || 14));
  const rawMinH = Number(raw.minHeight);
  const minHeight =
    Number.isFinite(rawMinH) && rawMinH > 0.4 && rawMinH < height - 1 ? rawMinH : undefined;

  return {
    id: rawId,
    name: raw.name || `Edifício ${rawId.replace(/^b_/, '').slice(0, 6)}`,
    polygon: pts,
    height,
    minHeight,
    levels: Math.max(1, Number(raw.levels) || 4),
    styleIdx: Number.isFinite(Number(raw.styleIdx)) ? Number(raw.styleIdx) : fallbackIdx % 4,
    colorHex: Number.isFinite(Number(raw.colorHex)) ? Number(raw.colorHex) : undefined,
    roofColorHex: Number.isFinite(Number(raw.roofColorHex)) ? Number(raw.roofColorHex) : undefined,
    roofShape: raw.roofShape ? String(raw.roofShape) : undefined,
    buildingKind: raw.buildingKind ? String(raw.buildingKind) : undefined,
    material: raw.material ? String(raw.material) : undefined,
    hasShopfront: Boolean(raw.hasShopfront) || undefined,
    isLandmarkPart: Boolean(raw.isLandmarkPart),
    minX,
    maxX,
    minZ,
    maxZ,
    cx: sumX / pts.length,
    cz: sumZ / pts.length,
  };
}

function isPointInsideBuilding(x: number, z: number, buildings: RealCityBuilding[], margin = 2.0): boolean {
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (
      x >= b.minX - margin &&
      x <= b.maxX + margin &&
      z >= b.minZ - margin &&
      z <= b.maxZ + margin
    ) {
      if (b.polygon && b.polygon.length >= 3) {
        if (pointInPolygon2D(x, z, b.polygon)) return true;
        // Also check slight margin around centroid for tight alleys
        if (Math.hypot(x - b.cx, z - b.cz) < Math.min(b.maxX - b.minX, b.maxZ - b.minZ) * 0.4 + margin) {
          return true;
        }
      } else {
        return true;
      }
    }
  }
  return false;
}

function pickClearSpawnPoint(
  buildings: RealCityBuilding[],
  roads: RealCityRoad[]
): [number, number] {
  const candidates: Array<[number, number]> = [];

  // Prefer actual street / plaza road points closest to exact target coordinate (0,0)
  const nearRoadPts: Array<{ x: number; z: number; d: number }> = [];
  for (const r of roads) {
    for (let i = 0; i < r.points.length; i++) {
      const [rx, rz] = r.points[i];
      const d = Math.hypot(rx, rz);
      if (d < 85) {
        nearRoadPts.push({ x: rx, z: rz, d });
      }
    }
  }
  nearRoadPts.sort((a, b) => a.d - b.d);
  nearRoadPts.slice(0, 24).forEach((p) => candidates.push([p.x, p.z]));

  candidates.push([0, 6], [0, -6], [6, 0], [-6, 0], [12, 12], [-12, 12], [0, 0]);

  for (const [cx, cz] of candidates) {
    if (!isPointInsideBuilding(cx, cz, buildings, 2.2)) {
      return [cx, cz];
    }
  }

  for (let r = 8; r <= 120; r += 6) {
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      const sx = Math.cos(ang) * r;
      const sz = Math.sin(ang) * r;
      if (!isPointInsideBuilding(sx, sz, buildings, 2.2)) {
        return [Number(sx.toFixed(1)), Number(sz.toFixed(1))];
      }
    }
  }

  return [0, 24];
}

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function computeBearingDeg(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = Math.PI / 180;
  const phi1 = lat1 * toRad;
  const phi2 = lat2 * toRad;
  const dLon = (lng2 - lng1) * toRad;
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function interpolateEarthCoord(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  t: number
): { lat: number; lng: number } {
  const k = Math.max(0, Math.min(1, t));
  const lat = lat1 + (lat2 - lat1) * k;
  let dLng = lng2 - lng1;
  if (dLng > 180) dLng -= 360;
  if (dLng < -180) dLng += 360;
  let lng = lng1 + dLng * k;
  if (lng > 180) lng -= 360;
  if (lng < -180) lng += 360;
  return { lat, lng };
}

export function generateAdaptedCityData(
  lat: number,
  lng: number,
  cityName?: string,
  country?: string
): RealCityData {
  // Minimal offline fallback used ONLY when network/Overpass is completely unreachable
  const seedVal = Math.abs(lat * 137.3 + lng * 293.7) + 17.1;
  const rand = seededRand(seedVal);
  const buildings: RealCityBuilding[] = [];
  const roads: RealCityRoad[] = [];
  const parks: RealCityPolygonFeature[] = [];
  const waters: RealCityPolygonFeature[] = [];

  [-360, -180, 0, 180, 360].forEach((coord, idx) => {
    roads.push({
      id: `fb_ns_${idx}`,
      points: [[coord, -600], [coord, 600]],
      width: coord === 0 ? 10 : 7,
      kind: coord === 0 ? 'primary' : 'secondary',
    });
    roads.push({
      id: `fb_ew_${idx}`,
      points: [[-600, coord], [600, coord]],
      width: coord === 0 ? 10 : 7,
      kind: coord === 0 ? 'primary' : 'secondary',
    });
  });

  let bCount = 0;
  for (let bx = -240; bx <= 240; bx += 60) {
    for (let bz = -240; bz <= 240; bz += 60) {
      if (Math.hypot(bx, bz) < 28 || rand() < 0.35) continue;
      const w = 14 + rand() * 10;
      const d = 14 + rand() * 10;
      const height = Number((10 + rand() * 34).toFixed(1));
      const norm = normalizePolygonBuilding(
        {
          id: `b_fb_${bCount}`,
          polygon: [
            [bx - w / 2, bz - d / 2],
            [bx + w / 2, bz - d / 2],
            [bx + w / 2, bz + d / 2],
            [bx - w / 2, bz + d / 2],
          ],
          height,
          levels: Math.max(2, Math.round(height / 3.4)),
          styleIdx: bCount % 4,
          name: `Edifício ${bCount + 1}`,
        },
        bCount
      );
      if (norm) {
        buildings.push(norm);
        bCount++;
      }
    }
  }

  return {
    cityName: cityName || `Lat ${lat.toFixed(2)}°, Lon ${lng.toFixed(2)}°`,
    country: country || 'Mundo',
    latitude: lat,
    longitude: lng,
    radiusKm: REAL_CITY_RADIUS_KM,
    source: 'adapted',
    buildings,
    roads,
    parks,
    waters,
    spawnPoint: [0, 8],
  };
}

function filterValidRoads(raw: any): RealCityRoad[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r: any) => Array.isArray(r?.points) && r.points.length >= 2);
}

function filterValidPolygons(raw: any): RealCityPolygonFeature[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((p: any) => Array.isArray(p?.polygon) && p.polygon.length >= 3);
}

function filterValidWaterways(raw: any): RealCityWaterway[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((w: any) => Array.isArray(w?.points) && w.points.length >= 2);
}

function filterValidPointPairs(raw: any): Array<[number, number]> {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (p: any) => Array.isArray(p) && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1]))
  );
}

export interface RealCityChunkData {
  buildings: RealCityBuilding[];
  roads: RealCityRoad[];
  railways: RealCityRoad[];
  parks: RealCityPolygonFeature[];
  forests: RealCityPolygonFeature[];
  pitches: RealCityPolygonFeature[];
  waters: RealCityPolygonFeature[];
  waterways: RealCityWaterway[];
  beaches: RealCityPolygonFeature[];
}

export async function fetchRealCityChunk(
  originLat: number,
  originLng: number,
  chunkLat: number,
  chunkLng: number,
  signal?: AbortSignal
): Promise<RealCityChunkData | null> {
  try {
    const res = await fetch(
      `/api/real-city-chunk?originLat=${encodeURIComponent(originLat)}&originLng=${encodeURIComponent(originLng)}&chunkLat=${encodeURIComponent(chunkLat)}&chunkLng=${encodeURIComponent(chunkLng)}`,
      { signal: signal || AbortSignal.timeout(11000) }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const buildings: RealCityBuilding[] = [];
    (Array.isArray(json?.buildings) ? json.buildings : []).forEach((b: any, i: number) => {
      const norm = normalizePolygonBuilding(b, i);
      if (norm) buildings.push(norm);
    });
    return {
      buildings,
      roads: filterValidRoads(json?.roads),
      railways: filterValidRoads(json?.railways),
      parks: filterValidPolygons(json?.parks),
      forests: filterValidPolygons(json?.forests),
      pitches: filterValidPolygons(json?.pitches),
      waters: filterValidPolygons(json?.waters),
      waterways: filterValidWaterways(json?.waterways),
      beaches: filterValidPolygons(json?.beaches),
    };
  } catch {
    return null;
  }
}

export async function fetchRealCityData(
  lat: number,
  lng: number,
  cityName?: string,
  country?: string
): Promise<RealCityData> {
  let elevationGrid: RealCityElevationGrid | undefined;
  let outerElevationGrid: RealCityElevationGrid | undefined;
  let beaches: RealCityPolygonFeature[] = [];
  let geoPoints: RealCityGeoPoint[] = [];

  try {
    const res = await fetch(`/api/real-city?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`, {
      signal: AbortSignal.timeout(16000),
    });
    if (res.ok) {
      const json = await res.json();
      const rawBuildings = Array.isArray(json?.buildings) ? json.buildings : [];
      if (json?.elevationGrid && Array.isArray(json.elevationGrid.values)) {
        elevationGrid = json.elevationGrid as RealCityElevationGrid;
      }
      if (json?.outerElevationGrid && Array.isArray(json.outerElevationGrid.values)) {
        outerElevationGrid = json.outerElevationGrid as RealCityElevationGrid;
      }

      const buildings: RealCityBuilding[] = [];
      rawBuildings.forEach((b: any, idx: number) => {
        const norm = normalizePolygonBuilding(b, idx);
        if (norm) buildings.push(norm);
      });

      const roads = filterValidRoads(json?.roads);
      const railways = filterValidRoads(json?.railways);
      const parks = filterValidPolygons(json?.parks);
      const forests = filterValidPolygons(json?.forests);
      const pitches = filterValidPolygons(json?.pitches);
      const plazas = filterValidPolygons(json?.plazas);
      const marinas = filterValidPolygons(json?.marinas);
      const ports = filterValidPolygons(json?.ports);
      const piers = filterValidRoads(json?.piers);
      const waters = filterValidPolygons(json?.waters);
      const waterways = filterValidWaterways(json?.waterways);
      const coastlines = filterValidRoads(json?.coastlines);
      beaches = filterValidPolygons(json?.beaches);
      const trees = filterValidPointPairs(json?.trees);
      const trafficSignals = filterValidPointPairs(json?.trafficSignals);
      const busStops = filterValidPointPairs(json?.busStops);
      geoPoints = (Array.isArray(json?.geoPoints) ? json.geoPoints : []).filter(
        (g: any) => Number.isFinite(g?.x) && Number.isFinite(g?.z)
      );
      const places: RealCityPlaceLabel[] = (Array.isArray(json?.places) ? json.places : []).filter(
        (p: any) => Number.isFinite(p?.x) && Number.isFinite(p?.z) && p?.name
      );

      const rawReg = json?.regional;
      const regLandmarks: RealCityBuilding[] = [];
      if (Array.isArray(rawReg?.landmarks)) {
        rawReg.landmarks.forEach((b: any, idx: number) => {
          const norm = normalizePolygonBuilding(b, idx);
          if (norm) regLandmarks.push(norm);
        });
      }
      const regional = rawReg
        ? {
            radiusKm: Number(rawReg.radiusKm) || REAL_CITY_RADIUS_KM,
            roads: filterValidRoads(rawReg.roads),
            railways: filterValidRoads(rawReg.railways),
            waterways: filterValidWaterways(rawReg.waterways),
            coastlines: filterValidRoads(rawReg.coastlines),
            waters: filterValidPolygons(rawReg.waters),
            landmarks: regLandmarks,
            places: (Array.isArray(rawReg.places) ? rawReg.places : []).filter(
              (p: any) => Number.isFinite(p?.x) && Number.isFinite(p?.z) && p?.name
            ),
            outerElevationGrid: rawReg.outerElevationGrid || outerElevationGrid,
          }
        : undefined;

      const hasAnyRealFeature =
        json?.source === 'osm' ||
        buildings.length >= 1 ||
        roads.length >= 1 ||
        waterways.length >= 1 ||
        coastlines.length >= 1 ||
        (regional?.roads.length ?? 0) >= 1 ||
        (regional?.places.length ?? 0) >= 1;

      if (hasAnyRealFeature) {
        const spawnPoint = pickClearSpawnPoint(buildings, roads);
        return {
          cityName: cityName || `Lat ${lat.toFixed(2)}°, Lon ${lng.toFixed(2)}°`,
          country: country || 'Mundo',
          latitude: lat,
          longitude: lng,
          radiusKm: Number(json?.radiusKm) || REAL_CITY_RADIUS_KM,
          source: 'osm',
          buildings,
          roads,
          railways,
          parks,
          forests,
          pitches,
          plazas,
          marinas,
          ports,
          piers,
          waters,
          waterways,
          coastlines,
          beaches,
          trees,
          trafficSignals,
          busStops,
          geoPoints,
          places,
          elevationGrid,
          outerElevationGrid,
          regional,
          spawnPoint,
        };
      }
    }
  } catch {
    // Fallback cleanly below if offline
  }

  const adapted = generateAdaptedCityData(lat, lng, cityName, country);
  return {
    ...adapted,
    beaches: beaches.length > 0 ? beaches : undefined,
    geoPoints: geoPoints.length > 0 ? geoPoints : undefined,
    elevationGrid,
    outerElevationGrid,
  };
}
