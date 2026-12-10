export const REAL_CITY_RADIUS_KM = 50;
export const REAL_CITY_RADIUS_M = REAL_CITY_RADIUS_KM * 1000;

export const METERS_PER_DEG_LAT = 111320;

export function metersPerDegLngAtLat(originLat: number): number {
  return Math.max(2000, METERS_PER_DEG_LAT * Math.cos((originLat * Math.PI) / 180));
}

export function wrapLongitudeDelta(dLng: number): number {
  return ((((dLng + 180) % 360) + 360) % 360) - 180;
}

/**
 * Exact East-North-Up local meter coordinates matching Three.js & solarEngine.ts:
 * +X = East, -X = West, -Z = North, +Z = South.
 */
export function toLocalENU(
  lat: number,
  lng: number,
  originLat: number,
  originLng: number
): [number, number] {
  const dLng = wrapLongitudeDelta(lng - originLng);
  const mPerLng = metersPerDegLngAtLat(originLat);
  const x = dLng * mPerLng;
  const z = -(lat - originLat) * METERS_PER_DEG_LAT;
  return [x, z];
}

export function localENUToLatLng(
  x: number,
  z: number,
  originLat: number,
  originLng: number
): { lat: number; lng: number } {
  const mPerLng = metersPerDegLngAtLat(originLat);
  const lat = Math.max(-85, Math.min(85, originLat - z / METERS_PER_DEG_LAT));
  const rawLng = originLng + x / mPerLng;
  const lng = wrapLongitudeDelta(rawLng);
  return { lat, lng };
}

export function pointInPolygon2D(
  x: number,
  z: number,
  poly: Array<[number, number]>
): boolean {
  if (!poly || poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const intersect =
      zi > z !== zj > z &&
      x < ((xj - xi) * (z - zi)) / (zj - zi === 0 ? 1e-9 : zj - zi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Compute oriented bounding box [width, depth, yawRad] aligned to the longest edge
 * of a footprint polygon so instanced outer buildings never look axis-aligned on diagonal streets.
 */
export function computeOrientedFootprintBox(poly: Array<[number, number]>): {
  cx: number;
  cz: number;
  width: number;
  depth: number;
  yawRad: number;
} {
  let longestLenSq = 0;
  let angle = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const lenSq = dx * dx + dz * dz;
    if (lenSq > longestLenSq) {
      longestLenSq = lenSq;
      angle = Math.atan2(dz, dx);
    }
  }

  const c = Math.cos(-angle);
  const s = Math.sin(-angle);
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;

  for (let i = 0; i < poly.length; i++) {
    const px = poly[i][0];
    const pz = poly[i][1];
    const u = px * c - pz * s;
    const v = px * s + pz * c;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }

  const midU = (minU + maxU) * 0.5;
  const midV = (minV + maxV) * 0.5;
  const cr = Math.cos(angle);
  const sr = Math.sin(angle);
  const cx = midU * cr - midV * sr;
  const cz = midU * sr + midV * cr;

  return {
    cx,
    cz,
    width: Math.max(2.5, maxU - minU),
    depth: Math.max(2.5, maxV - minV),
    yawRad: -angle,
  };
}
