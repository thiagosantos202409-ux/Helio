/**
 * Global NOAA & IANA Timezone Resolution Service
 * Automatically detects and applies the official NOAA timezone for any coordinate on Earth.
 */

import { NOAA_LOCATIONS } from '../data/noaaLocations';
import { getHistoricalTimezoneOffset, hasCustomTimezoneOverride } from '../engine/solarEngine';
import { fetchGoogleTimeZone } from './googleMapsService';
import { classifyNoaaTimezone, haversineDistanceKm } from './noaaClassifier';

export { classifyNoaaTimezone, haversineDistanceKm };

export interface ResolvedTimezone {
  timeZoneId: string;
  offsetHours: number;
  isDst: boolean;
  timezoneAbbrev: string;
  source: 'google' | 'noaa_regional' | 'noaa_nautical';
  locationName?: string;
}

/**
 * Resolves the full timezone information for any location and date in the world:
 * Combines client-side NOAA database and Google Maps Platform Timezone API.
 */
export async function resolveNoaaTimezoneForLocation(
  lat: number,
  lon: number,
  date: Date
): Promise<ResolvedTimezone> {
  // 1. Instant baseline resolution via NOAA classifier
  const baseline = classifyNoaaTimezone(lat, lon);
  const baselineHistorical = getHistoricalTimezoneOffset(baseline.timeZoneId, date);

  const result: ResolvedTimezone = {
    timeZoneId: baseline.timeZoneId,
    offsetHours: baselineHistorical.offsetHours,
    isDst: baselineHistorical.isDst,
    timezoneAbbrev: baselineHistorical.timezoneAbbrev,
    source: 'noaa_regional',
    locationName: baseline.locationName,
  };

  // 2. Query Google Maps Time Zone API for micro-boundary precision if available
  try {
    const gData = await fetchGoogleTimeZone(lat, lon, date);
    if (gData && gData.status === 'OK' && gData.timeZoneId) {
      if (hasCustomTimezoneOverride(gData.timeZoneId, date)) {
        const overridden = getHistoricalTimezoneOffset(gData.timeZoneId, date);
        return {
          timeZoneId: gData.timeZoneId,
          offsetHours: overridden.offsetHours,
          isDst: overridden.isDst,
          timezoneAbbrev: overridden.timezoneAbbrev,
          source: 'noaa_regional',
          locationName: baseline.locationName,
        };
      }
      const totalOffsetSec = gData.rawOffset + gData.dstOffset;
      const offsetHours = totalOffsetSec / 3600;
      return {
        timeZoneId: gData.timeZoneId,
        offsetHours,
        isDst: gData.dstOffset > 0,
        timezoneAbbrev: gData.timeZoneName || baselineHistorical.timezoneAbbrev,
        source: 'google',
        locationName: baseline.locationName,
      };
    }
  } catch (err) {
    console.warn('Google Timezone API lookup skipped, using NOAA classifier:', err);
  }

  return result;
}
