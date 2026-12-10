import React, { useEffect, useRef } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import { TimezoneCoverage } from '../services/timezoneCoverage';
import { CustomTzCoverageScope, CustomTzPolygonPoint } from '../types/solar';

interface TimezoneCoverageOverlayProps {
  coverage: TimezoneCoverage;
  visible: boolean;
  observerLat: number;
  observerLng: number;
  customCoverage?: CustomTzCoverageScope | null;
  drawingPoints?: CustomTzPolygonPoint[];
  isDrawingTerritory?: boolean;
}

export const TimezoneCoverageOverlay: React.FC<TimezoneCoverageOverlayProps> = ({
  coverage,
  visible,
  observerLng,
  customCoverage,
  drawingPoints = [],
  isDrawingTerritory = false,
}) => {
  const map = useMap();
  const shapesRef = useRef<any[]>([]);
  const linesRef = useRef<any[]>([]);

  useEffect(() => {
    shapesRef.current.forEach((p) => p.setMap(null));
    shapesRef.current = [];
    linesRef.current.forEach((l) => l.setMap(null));
    linesRef.current = [];

    if (
      !map ||
      (!visible && !isDrawingTerritory && !(customCoverage && customCoverage.enabled !== false && customCoverage.scopeType !== 'global')) ||
      typeof (window as any).google === 'undefined' ||
      !(window as any).google.maps
    ) {
      return;
    }

    const { maps } = (window as any).google;
    const { centralMeridianLng, westLimitLng, eastLimitLng } = coverage;

    const buildSwathPolygon = (
      w: number,
      e: number,
      color = '#0284c7',
      stroke = '#38bdf8',
      fillOpacity = 0.16,
      zIndex = 5
    ) => {
      const path = [
        { lat: 85, lng: w },
        { lat: 85, lng: e },
        { lat: -85, lng: e },
        { lat: -85, lng: w },
      ];

      return new maps.Polygon({
        paths: path,
        strokeColor: stroke,
        strokeOpacity: 0.85,
        strokeWeight: 2,
        fillColor: color,
        fillOpacity,
        clickable: false,
        zIndex,
        map,
      });
    };

    // 1. ALWAYS keep the standard 15° Swath + Central Gold Meridian + Observer Meridian when visible
    if (visible) {
      if (westLimitLng < -180) {
        shapesRef.current.push(buildSwathPolygon(-180, eastLimitLng));
        shapesRef.current.push(buildSwathPolygon(westLimitLng + 360, 180));
      } else if (eastLimitLng > 180) {
        shapesRef.current.push(buildSwathPolygon(westLimitLng, 180));
        shapesRef.current.push(buildSwathPolygon(-180, eastLimitLng - 360));
      } else {
        shapesRef.current.push(buildSwathPolygon(westLimitLng, eastLimitLng));
      }

      const centralLine = new maps.Polyline({
        path: [
          { lat: 85, lng: centralMeridianLng },
          { lat: -85, lng: centralMeridianLng },
        ],
        strokeColor: '#f59e0b',
        strokeOpacity: 0.95,
        strokeWeight: 3.5,
        clickable: false,
        zIndex: 6,
        map,
      });
      linesRef.current.push(centralLine);

      const observerLine = new maps.Polyline({
        path: [
          { lat: 85, lng: observerLng },
          { lat: -85, lng: observerLng },
        ],
        strokeColor: '#10b981',
        strokeOpacity: 0.85,
        strokeWeight: 2,
        strokeDasharray: '6, 6',
        clickable: false,
        zIndex: 7,
        map,
      });
      linesRef.current.push(observerLine);
    }

    // 2. ALSO draw Custom Fuso Próprio coverage (Drawn Territory Polygon, Circle, BBox, or Meridian Band)
    if (
      customCoverage &&
      customCoverage.enabled !== false &&
      customCoverage.scopeType !== 'global' &&
      !isDrawingTerritory
    ) {
      if (
        customCoverage.scopeType === 'drawn_polygon' &&
        customCoverage.polygonPoints &&
        customCoverage.polygonPoints.length >= 3
      ) {
        shapesRef.current.push(
          new maps.Polygon({
            paths: customCoverage.polygonPoints,
            strokeColor: '#34d399',
            strokeOpacity: 0.95,
            strokeWeight: 3,
            fillColor: '#10b981',
            fillOpacity: 0.22,
            clickable: false,
            zIndex: 9,
            map,
          })
        );
      } else if (customCoverage.scopeType === 'place_radius') {
        shapesRef.current.push(
          new maps.Circle({
            center: { lat: customCoverage.centerLat, lng: customCoverage.centerLon },
            radius: Math.max(1000, customCoverage.radiusKm * 1000),
            strokeColor: '#34d399',
            strokeOpacity: 0.95,
            strokeWeight: 2.5,
            fillColor: '#10b981',
            fillOpacity: 0.16,
            clickable: false,
            zIndex: 9,
            map,
          })
        );
      } else if (customCoverage.scopeType === 'bbox') {
        shapesRef.current.push(
          new maps.Rectangle({
            bounds: {
              south: Math.min(customCoverage.latMin, customCoverage.latMax),
              north: Math.max(customCoverage.latMin, customCoverage.latMax),
              west: Math.min(customCoverage.lonMin, customCoverage.lonMax),
              east: Math.max(customCoverage.lonMin, customCoverage.lonMax),
            },
            strokeColor: '#34d399',
            strokeOpacity: 0.95,
            strokeWeight: 2.5,
            fillColor: '#10b981',
            fillOpacity: 0.16,
            clickable: false,
            zIndex: 9,
            map,
          })
        );
      } else if (customCoverage.scopeType === 'meridian_band') {
        const w = Math.min(customCoverage.meridianWestLon, customCoverage.meridianEastLon);
        const e = Math.max(customCoverage.meridianWestLon, customCoverage.meridianEastLon);
        shapesRef.current.push(buildSwathPolygon(w, e, '#10b981', '#34d399', 0.16, 9));
      }
    }

    // 3. Live Interactive Drawn Territory Sketching on the Map
    if (isDrawingTerritory && drawingPoints.length > 0) {
      if (drawingPoints.length >= 3) {
        shapesRef.current.push(
          new maps.Polygon({
            paths: drawingPoints,
            strokeColor: '#f43f5e',
            strokeOpacity: 0.95,
            strokeWeight: 3,
            fillColor: '#fb7185',
            fillOpacity: 0.25,
            clickable: false,
            zIndex: 11,
            map,
          })
        );
      } else if (drawingPoints.length === 2) {
        linesRef.current.push(
          new maps.Polyline({
            path: drawingPoints,
            strokeColor: '#f43f5e',
            strokeOpacity: 0.95,
            strokeWeight: 3,
            clickable: false,
            zIndex: 11,
            map,
          })
        );
      }

      drawingPoints.forEach((pt, idx) => {
        shapesRef.current.push(
          new maps.Circle({
            center: pt,
            radius: 18000,
            strokeColor: '#ffffff',
            strokeWeight: 2,
            fillColor: idx === 0 ? '#10b981' : '#f43f5e',
            fillOpacity: 1,
            clickable: false,
            zIndex: 12,
            map,
          })
        );
      });
    }

    return () => {
      shapesRef.current.forEach((p) => p.setMap(null));
      shapesRef.current = [];
      linesRef.current.forEach((l) => l.setMap(null));
      linesRef.current = [];
    };
  }, [
    map,
    visible,
    coverage.centralMeridianLng,
    coverage.westLimitLng,
    coverage.eastLimitLng,
    observerLng,
    customCoverage,
    drawingPoints,
    isDrawingTerritory,
  ]);

  return null;
};
