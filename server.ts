import express from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Initialize GoogleGenAI SDK on server
const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// API Endpoint for Maps configuration
app.get('/api/maps-config', (_req, res) => {
  const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
  res.json({ apiKey });
});

// API Endpoint for Google Maps Platform Time Zone API
app.get('/api/timezone', async (req, res) => {
  try {
    const { lat, lng, timestamp } = req.query;
    if (!lat || !lng) {
      res.status(400).json({ error: 'Latitude e longitude são obrigatórios' });
      return;
    }
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey || apiKey === 'MY_GOOGLE_MAPS_API_KEY') {
      res.status(200).json({
        status: 'UNAVAILABLE',
        errorMessage: 'Chave do Google Maps Platform em configuração.',
      });
      return;
    }
    const ts = timestamp ? parseInt(String(timestamp), 10) : Math.floor(Date.now() / 1000);
    const url = `https://maps.googleapis.com/maps/api/timezone/json?location=${lat},${lng}&timestamp=${ts}&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Timezone API Error:', err);
    res.status(500).json({ error: err.message || 'Erro ao consultar Google Time Zone API' });
  }
});

// API Endpoint for Google Maps Platform Geocoding API (Procura de Locais)
app.get('/api/geocode', async (req, res) => {
  try {
    const { address } = req.query;
    if (!address) {
      res.status(400).json({ error: 'Parâmetro address é obrigatório' });
      return;
    }
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey || apiKey === 'MY_GOOGLE_MAPS_API_KEY') {
      res.status(200).json({ status: 'UNAVAILABLE', results: [] });
      return;
    }
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(String(address))}&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Geocode API Error:', err);
    res.status(500).json({ error: err.message || 'Erro ao consultar Geocoding API' });
  }
});

// Simple in-memory cache for Real City Overpass OSM queries (by rounded lat/lng)
const realCityCache = new Map<string, { ts: number; data: any }>();

// API Endpoint for Searching Any City in the World (Nominatim OSM + Google Geocode fallback)
app.get('/api/city-search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.status(400).json({ error: 'Parâmetro q é obrigatório' });
      return;
    }

    const results: Array<{ name: string; displayName: string; lat: number; lng: number; country: string }> = [];

    // 1. Try OpenStreetMap Nominatim (free worldwide city geocoder)
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=8&addressdetails=1&q=${encodeURIComponent(q)}`;
      const nomRes = await fetch(nomUrl, {
        headers: { 'User-Agent': 'HeliosSolar3D/1.0 (https://localhost)' },
        signal: AbortSignal.timeout(4500),
      });
      if (nomRes.ok) {
        const nomJson = await nomRes.json();
        if (Array.isArray(nomJson)) {
          for (const item of nomJson) {
            const lat = parseFloat(item.lat);
            const lng = parseFloat(item.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
            const addr = item.address || {};
            const cityLabel =
              addr.city ||
              addr.town ||
              addr.village ||
              addr.municipality ||
              addr.state ||
              String(item.display_name || q).split(',')[0];
            results.push({
              name: cityLabel,
              displayName: item.display_name || cityLabel,
              lat,
              lng,
              country: addr.country || '',
            });
          }
        }
      }
    } catch {
      // Fall through cleanly
    }

    // 2. Try Google Maps Geocode as backup if configured and Nominatim returned empty
    if (results.length === 0) {
      const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
      if (apiKey && apiKey !== 'MY_GOOGLE_MAPS_API_KEY') {
        try {
          const gUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(q)}&key=${apiKey}`;
          const gRes = await fetch(gUrl, { signal: AbortSignal.timeout(4500) });
          if (gRes.ok) {
            const gData = await gRes.json();
            if (gData.status === 'OK' && Array.isArray(gData.results)) {
              for (const r of gData.results.slice(0, 6)) {
                results.push({
                  name: r.address_components?.[0]?.long_name || r.formatted_address,
                  displayName: r.formatted_address,
                  lat: r.geometry.location.lat,
                  lng: r.geometry.location.lng,
                  country: '',
                });
              }
            }
          }
        } catch {
          // Ignore
        }
      }
    }

    res.json({ results });
  } catch (err: any) {
    console.error('City search error:', err);
    res.status(200).json({ results: [] });
  }
});

// Cache for regional 50km queries and individual neighborhood chunks
const regionalCityCache = new Map<string, { ts: number; data: any }>();
const chunkCityCache = new Map<string, { ts: number; data: any }>();

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

async function queryOverpassWithFallback(query: string, timeoutMs = 11000): Promise<any | null> {
  for (const endpoint of OVERPASS_MIRRORS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'HeliosSolar3D/2.0',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) continue;
      const text = await res.text();
      if (!text.startsWith('{')) continue;
      const json = JSON.parse(text);
      if (Array.isArray(json?.elements)) {
        return json;
      }
    } catch {
      // Try next Overpass mirror
    }
  }
  return null;
}

const OSM_COLOR_MAP: Record<string, number> = {
  white: 0xf1f5f9,
  cream: 0xf5ebd6,
  beige: 0xe6d6b8,
  tan: 0xd9c29c,
  sandstone: 0xd6b98d,
  limestone: 0xdcd5c7,
  yellow: 0xe7d293,
  ochre: 0xc99a5b,
  orange: 0xd9824c,
  red: 0xa64638,
  brick: 0x994a38,
  brown: 0x7c543e,
  grey: 0x9ca3af,
  gray: 0x9ca3af,
  lightgrey: 0xcbd5e1,
  lightgray: 0xcbd5e1,
  darkgrey: 0x4b5563,
  darkgray: 0x4b5563,
  silver: 0xcbd5e1,
  black: 0x1e293b,
  blue: 0x6096ba,
  green: 0x4f7d63,
  glass: 0x7dd3fc,
  copper: 0x4f8c79,
  slate: 0x475569,
};

function parseOsmColorHex(raw: unknown): number | undefined {
  if (!raw) return undefined;
  const s = String(raw).trim().toLowerCase();
  if (!s) return undefined;
  if (/^#[0-9a-f]{6}$/.test(s)) {
    return parseInt(s.slice(1), 16);
  }
  if (/^#[0-9a-f]{3}$/.test(s)) {
    const r = s[1];
    const g = s[2];
    const b = s[3];
    return parseInt(`${r}${r}${g}${g}${b}${b}`, 16);
  }
  const clean = s.replace(/[\s_-]+/g, '');
  if (OSM_COLOR_MAP[clean] !== undefined) return OSM_COLOR_MAP[clean];
  return undefined;
}

function parseOsmMeters(raw: unknown): number {
  if (raw === undefined || raw === null) return NaN;
  const s = String(raw).trim().toLowerCase();
  if (!s) return NaN;
  const ftMatch = s.match(/^(-?\d+(?:\.\d+)?)\s*(?:ft|'|feet)$/);
  if (ftMatch) return parseFloat(ftMatch[1]) * 0.3048;
  const numMatch = s.match(/^(-?\d+(?:\.\d+)?)/);
  return numMatch ? parseFloat(numMatch[1]) : NaN;
}

function createProjector(originLat: number, originLng: number) {
  const metersPerDegLat = 111320;
  const metersPerDegLng = Math.max(2000, 111320 * Math.cos((originLat * Math.PI) / 180));
  return (plat: number, plng: number): [number, number] => {
    let dLng = plng - originLng;
    if (dLng > 180) dLng -= 360;
    if (dLng < -180) dLng += 360;
    return [
      Number((dLng * metersPerDegLng).toFixed(2)),
      Number((-(plat - originLat) * metersPerDegLat).toFixed(2)),
    ];
  };
}

function simplifyLocalPolyline(
  pts: Array<[number, number]>,
  minDistM: number,
  maxPoints = 64
): Array<[number, number]> {
  if (pts.length <= 3) return pts;
  const out: Array<[number, number]> = [pts[0]];
  let last = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= minDistM) {
      out.push(p);
      last = p;
      if (out.length >= maxPoints - 1) break;
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Stitch outer ways of an OSM relation into closed polygon rings */
function stitchRelationOuterRings(
  members: any[],
  toLocal: (plat: number, plng: number) => [number, number]
): Array<Array<[number, number]>> {
  const segments: Array<Array<[number, number]>> = [];
  for (const m of members || []) {
    if (m?.type !== 'way' || !Array.isArray(m.geometry) || m.geometry.length < 2) continue;
    if (m.role && m.role !== 'outer') continue;
    const pts: Array<[number, number]> = [];
    for (const g of m.geometry) {
      if (Number.isFinite(g?.lat) && Number.isFinite(g?.lon)) {
        pts.push(toLocal(g.lat, g.lon));
      }
    }
    if (pts.length >= 2) segments.push(pts);
  }
  if (segments.length === 0) return [];

  const rings: Array<Array<[number, number]>> = [];
  const used = new Array<boolean>(segments.length).fill(false);

  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const ring = [...segments[i]];

    let mergedAny = true;
    while (mergedAny) {
      mergedAny = false;
      const startPt = ring[0];
      const endPt = ring[ring.length - 1];
      if (ring.length >= 4 && Math.hypot(endPt[0] - startPt[0], endPt[1] - startPt[1]) < 1.5) {
        break;
      }
      for (let j = 0; j < segments.length; j++) {
        if (used[j]) continue;
        const seg = segments[j];
        const s0 = seg[0];
        const s1 = seg[seg.length - 1];
        if (Math.hypot(s0[0] - endPt[0], s0[1] - endPt[1]) < 2.2) {
          ring.push(...seg.slice(1));
          used[j] = true;
          mergedAny = true;
          break;
        } else if (Math.hypot(s1[0] - endPt[0], s1[1] - endPt[1]) < 2.2) {
          ring.push(...[...seg].reverse().slice(1));
          used[j] = true;
          mergedAny = true;
          break;
        }
      }
    }
    if (ring.length >= 3) {
      rings.push(ring);
    }
  }
  return rings;
}

function inferStyleIdxFromTags(tags: Record<string, any>, seedId: number): number {
  const mat = String(tags['building:material'] || tags.building || '').toLowerCase();
  if (/glass|curtain_wall|steel|office|commercial|skyscraper/.test(mat)) return 0;
  if (/brick|terracotta/.test(mat)) return 2;
  if (/stone|limestone|sandstone|ashlar|historic|cathedral|church|palace|civic|government/.test(mat)) return 3;
  if (tags.historic || tags.tourism === 'attraction') return 3;
  return Math.abs(seedId) % 4;
}

function extractOsmCoreFeatures(
  elements: any[],
  toLocal: (plat: number, plng: number) => [number, number],
  maxRadiusM = 52000
) {
  const rawBuildings: Array<{
    id: string;
    name?: string;
    polygon: Array<[number, number]>;
    height: number;
    minHeight?: number;
    levels: number;
    styleIdx: number;
    colorHex?: number;
    roofColorHex?: number;
    roofShape?: string;
    buildingKind?: string;
    material?: string;
    hasShopfront?: boolean;
    isLandmarkPart: boolean;
    isPart: boolean;
    cx: number;
    cz: number;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  }> = [];

  const roads: Array<{
    id: string;
    name?: string;
    points: Array<[number, number]>;
    width: number;
    kind: string;
    bridge?: boolean;
    layer?: number;
  }> = [];
  const railways: Array<{ id: string; name?: string; points: Array<[number, number]>; width: number; kind: string }> = [];
  const parks: Array<{ id: string; name?: string; kind?: string; polygon: Array<[number, number]> }> = [];
  const forests: Array<{ id: string; name?: string; kind?: string; polygon: Array<[number, number]> }> = [];
  const pitches: Array<{ id: string; name?: string; kind?: string; polygon: Array<[number, number]> }> = [];
  const plazas: Array<{ id: string; name?: string; kind?: string; polygon: Array<[number, number]> }> = [];
  const marinas: Array<{ id: string; name?: string; kind?: string; polygon: Array<[number, number]> }> = [];
  const ports: Array<{ id: string; name?: string; kind?: string; polygon: Array<[number, number]> }> = [];
  const piers: Array<{ id: string; name?: string; points: Array<[number, number]>; width: number; kind: string }> = [];
  const waters: Array<{ id: string; name?: string; polygon: Array<[number, number]> }> = [];
  const waterways: Array<{ id: string; name?: string; points: Array<[number, number]>; width: number; kind: string }> = [];
  const coastlines: Array<{ id: string; points: Array<[number, number]>; width: number; kind: string }> = [];
  const beaches: Array<{ id: string; name?: string; polygon: Array<[number, number]> }> = [];
  const trees: Array<[number, number]> = [];
  const trafficSignals: Array<[number, number]> = [];
  const busStops: Array<[number, number]> = [];
  const geoPoints: Array<{
    id: string;
    name: string;
    kind: 'peak' | 'beach' | 'cliff' | 'tower' | 'monument' | 'bridge' | 'viewpoint' | 'waterway' | 'fountain';
    x: number;
    z: number;
    elevationM?: number;
  }> = [];
  const places: Array<{
    id: string;
    name: string;
    kind: 'city' | 'town' | 'suburb' | 'village' | 'airport' | 'peak' | 'landmark';
    x: number;
    z: number;
    lat: number;
    lng: number;
    elevationM?: number;
  }> = [];

  const pushBuildingPoly = (
    id: string,
    pts: Array<[number, number]>,
    tags: Record<string, any>,
    seedId: number,
    isPart: boolean
  ) => {
    if (pts.length < 3) return;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, sx = 0, sz = 0;
    for (const [x, z] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      sx += x;
      sz += z;
    }
    const cx = sx / pts.length;
    const cz = sz / pts.length;
    if (Math.hypot(cx, cz) > maxRadiusM) return;

    const parsedHeight = parseOsmMeters(tags.height);
    const parsedMinHeight = parseOsmMeters(tags.min_height);
    const parsedLevels = tags['building:levels'] ? parseInt(String(tags['building:levels']), 10) : NaN;
    const parsedMinLevels = tags['building:min_level'] ? parseInt(String(tags['building:min_level']), 10) : NaN;
    const levels = Number.isFinite(parsedLevels) && parsedLevels > 0 ? Math.min(110, parsedLevels) : 3 + (Math.abs(seedId) % 5);
    const height =
      Number.isFinite(parsedHeight) && parsedHeight > 2
        ? Math.min(550, parsedHeight)
        : Math.max(6, levels * 3.5);
    const minHeight =
      Number.isFinite(parsedMinHeight) && parsedMinHeight > 0.5 && parsedMinHeight < height - 1
        ? Number(parsedMinHeight.toFixed(1))
        : Number.isFinite(parsedMinLevels) && parsedMinLevels > 0
          ? Number(Math.min(height - 2, parsedMinLevels * 3.4).toFixed(1))
          : undefined;

    const isLandmarkPart = Boolean(
      tags.name || tags.historic || tags.tourism === 'attraction' || height >= 38 || isPart
    );

    const distCenter = Math.hypot(cx, cz);
    const simplifiedPoly = distCenter > 3000 ? simplifyLocalPolyline(pts, 4, 24) : pts.slice(0, 48);

    const rawBuildingTag = String(tags.building || '').toLowerCase();
    let buildingKind = rawBuildingTag !== 'yes' && rawBuildingTag ? rawBuildingTag : undefined;
    if (!buildingKind && tags.amenity) buildingKind = String(tags.amenity).toLowerCase();
    if (!buildingKind && tags.historic) buildingKind = String(tags.historic).toLowerCase();
    if (!buildingKind && tags.leisure === 'stadium') buildingKind = 'stadium';
    const hasShopfront = Boolean(
      tags.shop ||
      tags.amenity === 'cafe' ||
      tags.amenity === 'restaurant' ||
      tags.amenity === 'bar' ||
      rawBuildingTag === 'retail' ||
      rawBuildingTag === 'commercial'
    );

    rawBuildings.push({
      id,
      name: tags.name || tags['addr:housename'] || undefined,
      polygon: simplifiedPoly,
      height: Number(height.toFixed(1)),
      minHeight,
      levels,
      styleIdx: inferStyleIdxFromTags(tags, seedId),
      colorHex: parseOsmColorHex(tags['building:colour'] || tags['building:color']),
      roofColorHex: parseOsmColorHex(tags['roof:colour'] || tags['roof:color']),
      roofShape: tags['roof:shape'] ? String(tags['roof:shape']) : undefined,
      buildingKind,
      material: tags['building:material'] ? String(tags['building:material']).toLowerCase() : undefined,
      hasShopfront: hasShopfront || undefined,
      isLandmarkPart,
      isPart,
      cx,
      cz,
      minX,
      maxX,
      minZ,
      maxZ,
    });
  };

  for (const el of elements) {
    const tags: Record<string, any> = el.tags || {};
    if (el.type === 'node' && Number.isFinite(el.lat) && Number.isFinite(el.lon)) {
      const [nx, nz] = toLocal(el.lat, el.lon);
      if (Math.hypot(nx, nz) > maxRadiusM) continue;
      if (tags.natural === 'tree') {
        trees.push([nx, nz]);
      } else if (tags.highway === 'traffic_signals') {
        trafficSignals.push([nx, nz]);
      } else if (tags.highway === 'bus_stop' || tags.public_transport === 'platform') {
        busStops.push([nx, nz]);
      } else if (tags.amenity === 'fountain') {
        geoPoints.push({
          id: `gp_ft_${el.id}`,
          name: tags.name || 'Fonte',
          kind: 'fountain',
          x: nx,
          z: nz,
        });
      } else if (tags.natural === 'peak' && tags.name) {
        const ele = parseOsmMeters(tags.ele);
        geoPoints.push({
          id: `gp_${el.id}`,
          name: tags.name,
          kind: 'peak',
          x: nx,
          z: nz,
          elevationM: Number.isFinite(ele) ? ele : undefined,
        });
        places.push({
          id: `pl_pk_${el.id}`,
          name: tags.name,
          kind: 'peak',
          x: nx,
          z: nz,
          lat: el.lat,
          lng: el.lon,
          elevationM: Number.isFinite(ele) ? ele : undefined,
        });
      } else if (tags.man_made === 'tower' || tags.man_made === 'lighthouse') {
        geoPoints.push({
          id: `gp_${el.id}`,
          name: tags.name || 'Torre',
          kind: 'tower',
          x: nx,
          z: nz,
        });
        if (tags.name) {
          places.push({ id: `pl_tw_${el.id}`, name: tags.name, kind: 'landmark', x: nx, z: nz, lat: el.lat, lng: el.lon });
        }
      } else if (
        (tags.tourism === 'attraction' || tags.tourism === 'monument' || tags.tourism === 'viewpoint' || tags.historic) &&
        tags.name
      ) {
        geoPoints.push({
          id: `gp_${el.id}`,
          name: tags.name,
          kind: tags.tourism === 'viewpoint' ? 'viewpoint' : 'monument',
          x: nx,
          z: nz,
        });
        places.push({ id: `pl_at_${el.id}`, name: tags.name, kind: 'landmark', x: nx, z: nz, lat: el.lat, lng: el.lon });
      } else if (tags.place && tags.name) {
        const pKind =
          tags.place === 'city'
            ? 'city'
            : tags.place === 'town' || tags.place === 'borough'
              ? 'town'
              : tags.place === 'suburb' || tags.place === 'quarter'
                ? 'suburb'
                : 'village';
        places.push({
          id: `pl_${el.id}`,
          name: tags.name,
          kind: pKind,
          x: nx,
          z: nz,
          lat: el.lat,
          lng: el.lon,
        });
      }
      continue;
    }

    if (el.type === 'relation' && Array.isArray(el.members)) {
      const rings = stitchRelationOuterRings(el.members, toLocal);
      if (rings.length === 0) continue;

      if (tags.building || tags['building:part'] || tags.type === 'building') {
        rings.forEach((ring, ri) => {
          pushBuildingPoly(`b_rel_${el.id}_${ri}`, ring, tags, el.id + ri, Boolean(tags['building:part']));
        });
      } else if (tags.natural === 'water' || tags.waterway === 'riverbank' || tags.water) {
        rings.forEach((ring, ri) => {
          const simp = simplifyLocalPolyline(ring, 12, 72);
          if (simp.length >= 3) waters.push({ id: `w_rel_${el.id}_${ri}`, name: tags.name, polygon: simp });
        });
      } else if (tags.leisure === 'park' || tags.leisure === 'garden') {
        rings.forEach((ring, ri) => {
          const simp = simplifyLocalPolyline(ring, 10, 56);
          if (simp.length >= 3) parks.push({ id: `p_rel_${el.id}_${ri}`, name: tags.name, polygon: simp });
        });
      }
      continue;
    }

    if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;
    const pts: Array<[number, number]> = [];
    for (const g of el.geometry) {
      if (Number.isFinite(g?.lat) && Number.isFinite(g?.lon)) {
        pts.push(toLocal(g.lat, g.lon));
      }
    }
    if (pts.length < 2) continue;

    if ((tags.building || tags['building:part']) && pts.length >= 3) {
      pushBuildingPoly(
        `b_${el.id}`,
        pts,
        tags,
        el.id,
        Boolean(tags['building:part'])
      );
    } else if (tags.highway) {
      const hw = String(tags.highway);
      if ((hw === 'pedestrian' || tags.place === 'square') && tags.area === 'yes' && pts.length >= 3) {
        plazas.push({ id: `plz_${el.id}`, name: tags.name, kind: 'square', polygon: simplifyLocalPolyline(pts, 4, 40) });
      } else {
        const isBridge = Boolean(tags.bridge && tags.bridge !== 'no');
        const layer = tags.layer ? parseInt(String(tags.layer), 10) : undefined;
        const width =
          hw === 'motorway' || hw === 'trunk'
            ? 12.0
            : hw === 'primary'
              ? 9.2
              : hw === 'secondary' || hw === 'tertiary'
                ? 7.0
                : hw === 'cycleway'
                  ? 2.8
                  : hw === 'footway' || hw === 'path'
                    ? 2.6
                    : hw === 'pedestrian'
                      ? 5.2
                      : 4.6;
        const mid = pts[Math.floor(pts.length / 2)];
        const dist = Math.hypot(mid[0], mid[1]);
        if (dist > maxRadiusM) continue;
        roads.push({
          id: `r_${el.id}`,
          name: tags.name,
          points: dist > 3500 ? simplifyLocalPolyline(pts, 45, 42) : simplifyLocalPolyline(pts, 2, 48),
          width,
          kind: hw,
          bridge: isBridge || undefined,
          layer: Number.isFinite(layer) ? layer : undefined,
        });
      }
    } else if (tags.railway) {
      const mid = pts[Math.floor(pts.length / 2)];
      if (Math.hypot(mid[0], mid[1]) <= maxRadiusM) {
        railways.push({
          id: `rw_${el.id}`,
          name: tags.name,
          points: simplifyLocalPolyline(pts, 30, 48),
          width: 3.4,
          kind: String(tags.railway),
        });
      }
    } else if (tags.natural === 'coastline') {
      const mid = pts[Math.floor(pts.length / 2)];
      if (Math.hypot(mid[0], mid[1]) <= maxRadiusM) {
        coastlines.push({
          id: `cl_${el.id}`,
          points: simplifyLocalPolyline(pts, 40, 64),
          width: 12,
          kind: 'coastline',
        });
      }
    } else if (tags.waterway) {
      const ww = String(tags.waterway);
      if (ww === 'riverbank' && pts.length >= 3) {
        waters.push({ id: `w_rb_${el.id}`, name: tags.name, polygon: simplifyLocalPolyline(pts, 8, 64) });
      } else {
        const parsedW = parseOsmMeters(tags.width);
        const width =
          Number.isFinite(parsedW) && parsedW > 2
            ? Math.min(220, parsedW)
            : ww === 'river'
              ? 48
              : ww === 'canal'
                ? 18
                : ww === 'dock'
                  ? 32
                  : 8;
        waterways.push({
          id: `ww_${el.id}`,
          name: tags.name,
          points: simplifyLocalPolyline(pts, 20, 64),
          width,
          kind: ww,
        });
      }
    } else if (tags.natural === 'water' && pts.length >= 3) {
      waters.push({ id: `w_${el.id}`, name: tags.name, polygon: simplifyLocalPolyline(pts, 10, 64) });
    } else if ((tags.natural === 'beach' || tags.natural === 'sand') && pts.length >= 3) {
      beaches.push({ id: `be_${el.id}`, name: tags.name, polygon: simplifyLocalPolyline(pts, 6, 48) });
      if (tags.name) {
        geoPoints.push({ id: `gp_b_${el.id}`, name: tags.name, kind: 'beach', x: pts[0][0], z: pts[0][1] });
      }
    } else if (tags.natural === 'cliff' && pts.length >= 2) {
      geoPoints.push({
        id: `gp_c_${el.id}`,
        name: tags.name || 'Falésia / Escarpa',
        kind: 'cliff',
        x: pts[0][0],
        z: pts[0][1],
      });
    } else if ((tags.leisure === 'park' || tags.leisure === 'garden') && pts.length >= 3) {
      parks.push({ id: `p_${el.id}`, name: tags.name, kind: String(tags.leisure), polygon: simplifyLocalPolyline(pts, 6, 48) });
    } else if (
      (tags.natural === 'wood' ||
        tags.landuse === 'forest' ||
        tags.landuse === 'grass' ||
        tags.landuse === 'meadow' ||
        tags.landuse === 'recreation_ground' ||
        tags.landuse === 'village_green') &&
      pts.length >= 3
    ) {
      forests.push({
        id: `f_${el.id}`,
        name: tags.name,
        kind: String(tags.landuse || tags.natural),
        polygon: simplifyLocalPolyline(pts, 8, 48),
      });
    } else if (
      (tags.leisure === 'pitch' || tags.leisure === 'stadium' || tags.leisure === 'sports_centre' || tags.leisure === 'playground') &&
      pts.length >= 3
    ) {
      pitches.push({
        id: `pt_${el.id}`,
        name: tags.name,
        kind: String(tags.sport || tags.leisure),
        polygon: simplifyLocalPolyline(pts, 3, 36),
      });
    } else if (tags.place === 'square' && pts.length >= 3) {
      plazas.push({ id: `plz_sq_${el.id}`, name: tags.name, kind: 'square', polygon: simplifyLocalPolyline(pts, 4, 40) });
    } else if (tags.leisure === 'marina' && pts.length >= 3) {
      marinas.push({ id: `mar_${el.id}`, name: tags.name, kind: 'marina', polygon: simplifyLocalPolyline(pts, 8, 40) });
    } else if ((tags.landuse === 'port' || tags.landuse === 'harbour' || tags.harbour === 'yes') && pts.length >= 3) {
      ports.push({ id: `prt_${el.id}`, name: tags.name, kind: 'port', polygon: simplifyLocalPolyline(pts, 10, 48) });
    } else if (tags.man_made === 'pier' || tags.man_made === 'breakwater') {
      piers.push({
        id: `pier_${el.id}`,
        name: tags.name,
        points: simplifyLocalPolyline(pts, 3, 32),
        width: tags.man_made === 'breakwater' ? 6.0 : 4.2,
        kind: String(tags.man_made),
      });
    } else if (tags.aeroway === 'aerodrome' || tags.aeroway === 'runway') {
      const mid = pts[Math.floor(pts.length / 2)];
      if (tags.aeroway === 'runway') {
        roads.push({
          id: `aero_${el.id}`,
          name: tags.name || 'Pista',
          points: pts.slice(0, 12),
          width: 42,
          kind: 'runway',
        });
      } else if (tags.name) {
        places.push({
          id: `pl_ap_${el.id}`,
          name: tags.name,
          kind: 'airport',
          x: mid[0],
          z: mid[1],
          lat: el.geometry[0].lat,
          lng: el.geometry[0].lon,
        });
      }
    }
  }

  // Filter out giant outer building shells ONLY when multiple detailed building:part components exist inside them
  const parts = rawBuildings.filter((b) => b.isPart);
  const finalBuildings = rawBuildings
    .filter((b) => {
      if (b.isPart || parts.length === 0) return true;
      let enclosedParts = 0;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p.cx >= b.minX && p.cx <= b.maxX && p.cz >= b.minZ && p.cz <= b.maxZ) {
          enclosedParts++;
          if (enclosedParts >= 2) return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      const aProm = a.isLandmarkPart ? 0 : 1;
      const bProm = b.isLandmarkPart ? 0 : 1;
      if (aProm !== bProm) return aProm - bProm;
      return a.cx * a.cx + a.cz * a.cz - (b.cx * b.cx + b.cz * b.cz);
    })
    .map(({ isPart: _drop, ...rest }) => rest);

  return {
    buildings: finalBuildings,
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
  };
}

async function fetchOpenMeteoGrid(
  originLat: number,
  originLng: number,
  spanMeters: number,
  gridSize = 10
) {
  const metersPerDegLat = 111320;
  const metersPerDegLng = Math.max(2000, 111320 * Math.cos((originLat * Math.PI) / 180));
  const elevLats: string[] = [];
  const elevLngs: string[] = [];
  for (let gz = 0; gz < gridSize; gz++) {
    const zm = -spanMeters + (gz / (gridSize - 1)) * (spanMeters * 2);
    const pLat = Math.max(-85, Math.min(85, originLat - zm / metersPerDegLat));
    for (let gx = 0; gx < gridSize; gx++) {
      const xm = -spanMeters + (gx / (gridSize - 1)) * (spanMeters * 2);
      let pLng = originLng + xm / metersPerDegLng;
      if (pLng > 180) pLng -= 360;
      if (pLng < -180) pLng += 360;
      elevLats.push(pLat.toFixed(5));
      elevLngs.push(pLng.toFixed(5));
    }
  }
  const url = `https://api.open-meteo.com/v1/elevation?latitude=${elevLats.join(',')}&longitude=${elevLngs.join(',')}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5500) });
    if (!res.ok) return undefined;
    const json = await res.json();
    if (!Array.isArray(json?.elevation) || json.elevation.length !== gridSize * gridSize) return undefined;
    const vals = json.elevation.map((v: any) =>
      Number.isFinite(Number(v)) ? Number(Number(v).toFixed(1)) : 0
    );
    const midA = Math.floor((gridSize - 1) / 2) * gridSize + Math.floor((gridSize - 1) / 2);
    const centerElev = vals[midA] ?? 0;
    return {
      size: gridSize,
      spanMeters,
      baseElevationM: Number(centerElev.toFixed(1)),
      minElevationM: Number(Math.min(...vals).toFixed(1)),
      maxElevationM: Number(Math.max(...vals).toFixed(1)),
      source: 'open-meteo-dem' as const,
      values: vals,
    };
  } catch {
    return undefined;
  }
}

// API Endpoint for Real City 3D Buildings, Streets, Rivers & 50 km Regional Real Geography via OpenStreetMap Overpass
app.get('/api/real-city', async (req, res) => {
  try {
    const lat = parseFloat(String(req.query.lat));
    const lng = parseFloat(String(req.query.lng));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ error: 'lat e lng inválidos' });
      return;
    }

    const cacheKey = `v3_${lat.toFixed(4)},${lng.toFixed(4)}`;
    const cached = realCityCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < 12 * 60 * 1000) {
      res.json(cached.data);
      return;
    }

    const toLocal = createProjector(lat, lng);

    const coreQuery = `[out:json][timeout:14];(
      way["building"](around:1150,${lat},${lng});
      way["building:part"](around:950,${lat},${lng});
      relation["building"](around:1150,${lat},${lng});
      relation["type"="building"](around:1150,${lat},${lng});
      way["highway"~"motorway|trunk|primary|secondary|tertiary|residential|pedestrian|unclassified|living_street|service|cycleway|footway"](around:1250,${lat},${lng});
      way["waterway"~"river|riverbank|canal|dock|stream"](around:2600,${lat},${lng});
      relation["waterway"="riverbank"](around:2800,${lat},${lng});
      relation["natural"="water"](around:2800,${lat},${lng});
      way["natural"~"water|coastline|beach|sand|cliff|wood"](around:2400,${lat},${lng});
      way["leisure"~"park|garden|pitch|stadium|sports_centre|playground|marina"](around:1350,${lat},${lng});
      relation["leisure"~"park|garden"](around:1350,${lat},${lng});
      way["landuse"~"forest|grass|meadow|recreation_ground|village_green|port|harbour"](around:1400,${lat},${lng});
      way["place"="square"](around:1250,${lat},${lng});
      way["railway"~"rail|light_rail|tram"](around:1450,${lat},${lng});
      way["aeroway"="runway"](around:4500,${lat},${lng});
      node["natural"="tree"](around:750,${lat},${lng});
      node["highway"~"traffic_signals|bus_stop"](around:950,${lat},${lng});
      node["amenity"="fountain"](around:1200,${lat},${lng});
      node["natural"="peak"](around:8000,${lat},${lng});
      node["man_made"~"tower|lighthouse"](around:3200,${lat},${lng});
      node["tourism"~"attraction|monument|viewpoint|museum"](around:2400,${lat},${lng});
      way["man_made"~"bridge|tower|pier|breakwater"](around:1900,${lat},${lng});
    );out geom;`;

    // Regional 50 km real-world query (exact highways, rivers, coastlines, tall towers, landmarks, towns & peaks across 50 km)
    const regionalCacheKey = `reg50_${lat.toFixed(2)},${lng.toFixed(2)}`;
    const regionalCached = regionalCityCache.get(regionalCacheKey);
    const regionalPromise =
      regionalCached && Date.now() - regionalCached.ts < 20 * 60 * 1000
        ? Promise.resolve(regionalCached.data)
        : queryOverpassWithFallback(
            `[out:json][timeout:16];(
              way["highway"~"motorway|trunk|primary"](around:50000,${lat},${lng});
              way["waterway"~"river|canal"](around:50000,${lat},${lng});
              way["natural"="coastline"](around:50000,${lat},${lng});
              way["aeroway"~"runway|aerodrome"](around:50000,${lat},${lng});
              way["railway"="rail"](around:50000,${lat},${lng});
              way["building"]["height"](around:24000,${lat},${lng});
              way["man_made"="tower"](around:35000,${lat},${lng});
              way["historic"~"castle|palace|cathedral|monument"](around:35000,${lat},${lng});
              node["place"~"city|town|borough|suburb"](around:50000,${lat},${lng});
              node["natural"="peak"](around:50000,${lat},${lng});
              node["tourism"~"attraction|monument"](around:25000,${lat},${lng});
            );out geom;`,
            13500
          );

    const [coreOsm, regOsm, innerElevGrid, outerElevGrid] = await Promise.all([
      queryOverpassWithFallback(coreQuery, 11500),
      regionalPromise,
      fetchOpenMeteoGrid(lat, lng, 2500, 10),
      fetchOpenMeteoGrid(lat, lng, 50000, 10),
    ]);

    if (regOsm && !regionalCached) {
      regionalCityCache.set(regionalCacheKey, { ts: Date.now(), data: regOsm });
      if (regionalCityCache.size > 30) {
        const oldest = regionalCityCache.keys().next().value;
        if (oldest) regionalCityCache.delete(oldest);
      }
    }

    const coreParsed = coreOsm?.elements
      ? extractOsmCoreFeatures(coreOsm.elements, toLocal, 12000)
      : {
          buildings: [],
          roads: [],
          railways: [],
          parks: [],
          forests: [],
          pitches: [],
          plazas: [],
          marinas: [],
          ports: [],
          piers: [],
          waters: [],
          waterways: [],
          coastlines: [],
          beaches: [],
          trees: [],
          trafficSignals: [],
          busStops: [],
          geoPoints: [],
          places: [],
        };

    const regParsed = regOsm?.elements
      ? extractOsmCoreFeatures(regOsm.elements, toLocal, 51000)
      : {
          buildings: [],
          roads: [],
          railways: [],
          parks: [],
          forests: [],
          pitches: [],
          plazas: [],
          marinas: [],
          ports: [],
          piers: [],
          waters: [],
          waterways: [],
          coastlines: [],
          beaches: [],
          trees: [],
          trafficSignals: [],
          busStops: [],
          geoPoints: [],
          places: [],
        };

    const payload = {
      source: coreParsed.buildings.length > 0 || coreParsed.roads.length > 0 ? 'osm' : 'fallback',
      radiusKm: 50,
      buildings: coreParsed.buildings.slice(0, 2800),
      roads: coreParsed.roads.slice(0, 1500),
      railways: coreParsed.railways.slice(0, 240),
      parks: coreParsed.parks.slice(0, 160),
      forests: coreParsed.forests.slice(0, 140),
      pitches: coreParsed.pitches.slice(0, 120),
      plazas: coreParsed.plazas.slice(0, 80),
      marinas: coreParsed.marinas.slice(0, 40),
      ports: coreParsed.ports.slice(0, 40),
      piers: coreParsed.piers.slice(0, 50),
      waters: coreParsed.waters.slice(0, 130),
      waterways: coreParsed.waterways.slice(0, 140),
      coastlines: coreParsed.coastlines.slice(0, 140),
      beaches: coreParsed.beaches.slice(0, 56),
      trees: coreParsed.trees.slice(0, 650),
      trafficSignals: coreParsed.trafficSignals.slice(0, 90),
      busStops: coreParsed.busStops.slice(0, 70),
      geoPoints: [...coreParsed.geoPoints, ...regParsed.geoPoints].slice(0, 80),
      places: regParsed.places.slice(0, 160),
      elevationGrid: innerElevGrid,
      outerElevationGrid: outerElevGrid,
      regional: {
        radiusKm: 50,
        roads: regParsed.roads.slice(0, 1800),
        railways: regParsed.railways.slice(0, 500),
        waterways: regParsed.waterways.slice(0, 420),
        coastlines: regParsed.coastlines.slice(0, 320),
        waters: regParsed.waters.slice(0, 180),
        landmarks: regParsed.buildings.slice(0, 900),
        places: regParsed.places.slice(0, 180),
        outerElevationGrid: outerElevGrid,
      },
    };

    realCityCache.set(cacheKey, { ts: Date.now(), data: payload });
    if (realCityCache.size > 40) {
      const oldestKey = realCityCache.keys().next().value;
      if (oldestKey) realCityCache.delete(oldestKey);
    }

    res.json(payload);
  } catch {
    res.json({
      source: 'fallback',
      radiusKm: 50,
      buildings: [],
      roads: [],
      parks: [],
      waters: [],
      waterways: [],
      coastlines: [],
      beaches: [],
      geoPoints: [],
      places: [],
    });
  }
});

// Dynamic Sector Streaming Endpoint for exploring anywhere inside the 50 km Real City zone
app.get('/api/real-city-chunk', async (req, res) => {
  try {
    const originLat = parseFloat(String(req.query.originLat));
    const originLng = parseFloat(String(req.query.originLng));
    const chunkLat = parseFloat(String(req.query.chunkLat));
    const chunkLng = parseFloat(String(req.query.chunkLng));
    if (
      !Number.isFinite(originLat) ||
      !Number.isFinite(originLng) ||
      !Number.isFinite(chunkLat) ||
      !Number.isFinite(chunkLng)
    ) {
      res.status(400).json({ error: 'Parâmetros de chunk inválidos' });
      return;
    }

    const cacheKey = `v3_${originLat.toFixed(3)},${originLng.toFixed(3)}:${chunkLat.toFixed(3)},${chunkLng.toFixed(3)}`;
    const cached = chunkCityCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < 15 * 60 * 1000) {
      res.json(cached.data);
      return;
    }

    const toLocal = createProjector(originLat, originLng);
    const query = `[out:json][timeout:10];(
      way["building"](around:850,${chunkLat},${chunkLng});
      way["building:part"](around:750,${chunkLat},${chunkLng});
      relation["building"](around:850,${chunkLat},${chunkLng});
      way["highway"~"motorway|trunk|primary|secondary|tertiary|residential|pedestrian|unclassified|living_street|cycleway"](around:900,${chunkLat},${chunkLng});
      way["waterway"~"river|riverbank|canal"](around:1200,${chunkLat},${chunkLng});
      way["natural"~"water|beach|wood"](around:1200,${chunkLat},${chunkLng});
      way["leisure"~"park|garden|pitch|stadium"](around:900,${chunkLat},${chunkLng});
      way["landuse"~"forest|grass|recreation_ground"](around:900,${chunkLat},${chunkLng});
      way["railway"~"rail|light_rail|tram"](around:900,${chunkLat},${chunkLng});
    );out geom;`;

    const osm = await queryOverpassWithFallback(query, 9000);
    if (!osm?.elements) {
      res.json({
        buildings: [],
        roads: [],
        railways: [],
        parks: [],
        forests: [],
        pitches: [],
        waters: [],
        waterways: [],
        beaches: [],
      });
      return;
    }
    const parsed = extractOsmCoreFeatures(osm.elements, toLocal, 52000);
    const payload = {
      buildings: parsed.buildings.slice(0, 1200),
      roads: parsed.roads.slice(0, 650),
      railways: parsed.railways.slice(0, 80),
      parks: parsed.parks.slice(0, 45),
      forests: parsed.forests.slice(0, 45),
      pitches: parsed.pitches.slice(0, 40),
      waters: parsed.waters.slice(0, 45),
      waterways: parsed.waterways.slice(0, 45),
      beaches: parsed.beaches.slice(0, 24),
    };

    chunkCityCache.set(cacheKey, { ts: Date.now(), data: payload });
    if (chunkCityCache.size > 120) {
      const oldest = chunkCityCache.keys().next().value;
      if (oldest) chunkCityCache.delete(oldest);
    }
    res.json(payload);
  } catch {
    res.json({
      buildings: [],
      roads: [],
      railways: [],
      parks: [],
      forests: [],
      pitches: [],
      waters: [],
      waterways: [],
      beaches: [],
    });
  }
});

// Dedicated endpoint for real-world DEM point elevation sampling (up to 100 coordinates)
app.get('/api/elevation', async (req, res) => {
  try {
    const rawLats = String(req.query.lats || '').split(',').map((s) => parseFloat(s.trim()));
    const rawLngs = String(req.query.lngs || '').split(',').map((s) => parseFloat(s.trim()));
    if (
      rawLats.length === 0 ||
      rawLats.length !== rawLngs.length ||
      rawLats.length > 100 ||
      rawLats.some((v) => !Number.isFinite(v) || v < -90 || v > 90) ||
      rawLngs.some((v) => !Number.isFinite(v) || v < -180 || v > 180)
    ) {
      res.status(400).json({ error: 'Coordenadas de elevação inválidas' });
      return;
    }
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${rawLats.map((v) => v.toFixed(5)).join(',')}&longitude=${rawLngs.map((v) => v.toFixed(5)).join(',')}`;
    const elevRes = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!elevRes.ok) {
      res.status(502).json({ elevations: rawLats.map(() => 0) });
      return;
    }
    const json = await elevRes.json();
    const elevations = Array.isArray(json?.elevation)
      ? json.elevation.map((v: any) => (Number.isFinite(Number(v)) ? Number(Number(v).toFixed(1)) : 0))
      : rawLats.map(() => 0);
    res.json({ elevations });
  } catch {
    res.status(200).json({ elevations: [] });
  }
});

// API Endpoint for Gemini Solar Advisor with Google Search Grounding
app.post('/api/solar-advisor', async (req, res) => {
  try {
    const { userQuery, params, results } = req.body;

    if (!userQuery || typeof userQuery !== 'string') {
      res.status(400).json({ error: 'Parâmetro userQuery é obrigatório' });
      return;
    }

    const ai = getGenAI();
    if (!ai) {
      res.status(200).json({
        text: `ℹ️ A chave do Gemini (GEMINI_API_KEY) está sendo configurada no painel de Segredos do AI Studio.

[Análise Local da Mecânica Solar (Modo Servidor)]:
- Localização: Lat ${params?.latitude}°, Lon ${params?.longitude}°
- Fuso Civil: UTC${params?.civilTimezoneOffset >= 0 ? '+' : ''}${params?.civilTimezoneOffset}
- Elevação Solar (Altitude): ${results?.solarAltitudeDeg}° (Zênite: ${results?.solarZenithDeg}°)
- Azimute: ${results?.solarAzimuthDeg}°
- Equação do Tempo (EoT): ${results?.equationOfTimeMinutes?.toFixed(2)} minutos
- Hora Solar Verdadeira (LST): ${results?.lstLocalFormatted}
- Meio-Dia Solar Local: ${results?.solarNoonLocalFormatted}
- Fase da Iluminação: ${results?.twilightPhase}`
      });
      return;
    }

    const contextPrompt = `
Você é Helios AI, um especialista sênior em astronomia solar, mecânica orbital, Google Maps Platform e fusos horários NOAA históricos.
Analise os seguintes parâmetros solares calculados em tempo real pelo motor da simulação:

[DADOS DA SIMULAÇÃO SOLAR]
- Data/Hora UTC: ${params?.referenceDate}
- Hora Civil Local: ${results?.localCivilTimeFormatted} (Fuso: UTC${params?.civilTimezoneOffset >= 0 ? '+' : ''}${params?.civilTimezoneOffset})
- Coordenadas: Lat ${params?.latitude}°, Lon ${params?.longitude}°
- Inclinação Axial: ${params?.axialTilt}°
- Equação do Tempo (EoT): ${results?.equationOfTimeMinutes?.toFixed(4)} minutos
- Tempo Solar Verdadeiro UTC (TST UTC): ${results?.tstUtcFormatted} (${results?.tstUtcMinutes?.toFixed(2)} min)
- Tempo Solar Local (LST Local): ${results?.lstLocalFormatted} (${results?.lstLocalMinutes?.toFixed(2)} min)
- Meio-Dia Solar Local: ${results?.solarNoonLocalFormatted}
- Nascer / Pôr do Sol Local: ${results?.sunriseLocalFormatted} / ${results?.sunsetLocalFormatted} (Duração: ${results?.daylightDurationHours}h)
- Posicionamento 3D: Altitude = ${results?.solarAltitudeDeg}°, Zênite = ${results?.solarZenithDeg}°, Azimute = ${results?.solarAzimuthDeg}°
- Ponto Subsolar: Lat ${results?.subsolarLatitude}°, Lon ${results?.subsolarLongitude}°
- Fase da Atmosfera / Crepúsculo: ${results?.twilightPhase} (Intensidade Solar: ${results?.sunIntensity?.toFixed(2)})
- Vetor de Luz Direcionada 3D: (${results?.lightVector3D?.x?.toFixed(4)}, ${results?.lightVector3D?.y?.toFixed(4)}, ${results?.lightVector3D?.z?.toFixed(4)})

[PERGUNTA DO USUÁRIO]:
"${userQuery}"

Responda em Português com precisão científica e insights sobre o momento solar, a física das sombras e iluminação, o fuso horário ou informações em tempo real buscadas na web. Responda em markdown elegante.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: contextPrompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const groundingChunks = (response.candidates?.[0]?.groundingMetadata as any)?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web?.uri)
      .map((chunk: any) => ({
        title: chunk.web?.title || 'Web Reference',
        url: chunk.web?.uri,
      }));

    res.json({
      text: response.text || 'Nenhuma resposta gerada pelo modelo.',
      sources,
    });
  } catch (err: any) {
    console.error('Express Gemini API Error:', err);
    res.status(500).json({ error: err.message || 'Erro ao processar chamada do Gemini no servidor.' });
  }
});

// Configure Vite Middlewares in Development Mode
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });
  app.use(vite.middlewares);
  app.use('*', async (req, res, next) => {
    const url = req.originalUrl;
    try {
      let template = await import('fs').then(fs => fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8'));
      template = await vite.transformIndexHtml(url, template);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
} else {
  // Production Static Files Serving
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
