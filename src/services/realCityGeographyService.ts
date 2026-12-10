import { RealCityData } from '../types/solar';
import { REAL_CITY_RADIUS_KM, toLocalENU } from './geoProjection';

export type RealCityAmbientBiome =
  | 'beach_coast'
  | 'mountain_serra'
  | 'rainforest_river'
  | 'desert_dunes'
  | 'metropolis_harbor'
  | 'metropolis_urban'
  | 'polar_fjord';

export type RealCityLandmarkKind =
  | 'pao_de_acucar'
  | 'cristo_redentor'
  | 'copacabana_beach'
  | 'serra_da_estrela'
  | 'eiffel_tower'
  | 'statue_of_liberty'
  | 'golden_gate'
  | 'pyramids_giza'
  | 'burj_khalifa'
  | 'big_ben'
  | 'palace_of_westminster'
  | 'london_eye'
  | 'westminster_bridge'
  | 'tower_bridge'
  | 'the_shard'
  | 'st_pauls'
  | 'colosseum'
  | 'sydney_opera'
  | 'mount_fuji_tokyo'
  | 'tokyo_tower'
  | 'table_mountain'
  | 'acropolis_parthenon'
  | 'santos_orla_beach'
  | 'santos_jardim_orla'
  | 'santos_emissario_submarino'
  | 'santos_porto_navios';

export interface RealCityLandmarkPlacement {
  kind: RealCityLandmarkKind;
  name: string;
  lat: number;
  lng: number;
  x: number;
  z: number;
  yawRad?: number;
  scale?: number;
}

export interface RealCityGeographyProfile {
  profileId: string;
  geographyTitle: string;
  ambientBiome: RealCityAmbientBiome;
  ambientSoundLabel: string;
  landmarkNames: string[];
  isCoastal: boolean;
  isMountainous: boolean;
  oceanSide: 'south' | 'east' | 'west' | 'north' | 'bay' | 'none';
  oceanDistanceM: number;
  hasBeach: boolean;
  hasCopacabanaCalcadao: boolean;
  reliefScale: number;
  snowLineElevationM: number;
  landmarks: RealCityLandmarkPlacement[];
}

interface WorldLandmarkDef {
  kind: RealCityLandmarkKind;
  name: string;
  lat: number;
  lng: number;
  yawRad?: number;
  maxDistKm?: number;
}

/** Exact real-world WGS84 coordinates so every landmark sits at true distance and true compass bearing */
const WORLD_LANDMARKS: WorldLandmarkDef[] = [
  // Londres — Westminster & South Bank (London Eye virada para o Oeste [-Math.PI/2] · Big Ben a 150 m a Sudoeste da London Eye)
  { kind: 'london_eye', name: 'London Eye (South Bank · Virada p/ Oeste)', lat: 51.503324, lng: -0.119543, yawRad: -Math.PI / 2 },
  { kind: 'big_ben', name: 'Big Ben (Elizabeth Tower · 150 m SW da London Eye)', lat: 51.502371, lng: -0.121073, yawRad: 0.0 },
  { kind: 'palace_of_westminster', name: 'Westminster Palace (Parlamento)', lat: 51.499479, lng: -0.124809, yawRad: 0.08 },
  { kind: 'westminster_bridge', name: 'Ponte de Westminster', lat: 51.50085, lng: -0.12145, yawRad: -0.06 },
  { kind: 'st_pauls', name: 'Catedral de St. Paul', lat: 51.513845, lng: -0.098351, yawRad: 0 },
  { kind: 'the_shard', name: 'The Shard (310 m)', lat: 51.5045, lng: -0.0865, yawRad: 0 },
  { kind: 'tower_bridge', name: 'Tower Bridge', lat: 51.505456, lng: -0.075356, yawRad: 0.28 },

  // Rio de Janeiro
  { kind: 'copacabana_beach', name: 'Praia & Calçadão de Copacabana', lat: -22.9714, lng: -43.1823, yawRad: -0.62 },
  { kind: 'pao_de_acucar', name: 'Pão de Açúcar & Morro da Urca', lat: -22.9492, lng: -43.1546, yawRad: -0.35 },
  { kind: 'cristo_redentor', name: 'Cristo Redentor (Corcovado)', lat: -22.951916, lng: -43.210487, yawRad: 0.45 },

  // Litoral de Santos (Gonzaga, Jardim da Orla, Emissário Submarino, Porto de Santos)
  { kind: 'santos_orla_beach', name: 'Praia de Santos (Gonzaga / Boqueirão)', lat: -23.9685, lng: -46.332, yawRad: 0 },
  { kind: 'santos_jardim_orla', name: 'Jardim da Orla de Santos (Maior Jardim de Praia do Mundo)', lat: -23.9679, lng: -46.332, yawRad: 0 },
  { kind: 'santos_emissario_submarino', name: 'Emissário Submarino (Parque Roberto Mário Santini)', lat: -23.9698, lng: -46.3518, yawRad: 0 },
  { kind: 'santos_porto_navios', name: 'Canal do Porto & Baía de Santos', lat: -23.9865, lng: -46.304, yawRad: 0 },

  // Serra da Estrela, Paris, NY, SF, Gizé, Dubai, Sydney, Roma, Tóquio, Cidade do Cabo, Atenas
  { kind: 'serra_da_estrela', name: 'Torre da Serra da Estrela (1.993 m)', lat: 40.3219, lng: -7.6129, yawRad: 0.2 },
  { kind: 'eiffel_tower', name: 'Torre Eiffel (Champ de Mars)', lat: 48.85837, lng: 2.294481, yawRad: 0.78 },
  { kind: 'statue_of_liberty', name: 'Estátua da Liberdade (Liberty Island)', lat: 40.689249, lng: -74.0445, yawRad: 0.45 },
  { kind: 'golden_gate', name: 'Ponte Golden Gate', lat: 37.819929, lng: -122.478255, yawRad: 0.2 },
  { kind: 'pyramids_giza', name: 'Grandes Pirâmides de Gizé', lat: 29.979235, lng: 31.134202, yawRad: 0 },
  { kind: 'burj_khalifa', name: 'Burj Khalifa (828 m)', lat: 25.197197, lng: 55.274376, yawRad: 0.3 },
  { kind: 'sydney_opera', name: 'Sydney Opera House', lat: -33.856784, lng: 151.215297, yawRad: -0.2 },
  { kind: 'colosseum', name: 'Coliseu de Roma', lat: 41.89021, lng: 12.492231, yawRad: 0.15 },
  { kind: 'tokyo_tower', name: 'Tokyo Tower', lat: 35.65858, lng: 139.745433, yawRad: 0 },
  { kind: 'mount_fuji_tokyo', name: 'Monte Fuji (3.776 m)', lat: 35.360625, lng: 138.727363, yawRad: 0, maxDistKm: 50 },
  { kind: 'table_mountain', name: 'Table Mountain', lat: -33.9628, lng: 18.4098, yawRad: 0.12 },
  { kind: 'acropolis_parthenon', name: 'Acrópole & Partenon', lat: 37.971532, lng: 23.725749, yawRad: 0.18 },
];

function quickDistKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function normStr(s?: string | null): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function resolveRealCityGeographyProfile(
  lat: number,
  lng: number,
  cityName?: string,
  country?: string,
  cityData?: RealCityData | null
): RealCityGeographyProfile {
  const nameN = normStr(cityName || cityData?.cityName);
  const countryN = normStr(country || cityData?.country);
  const hasOsmBeaches = Boolean(cityData?.beaches && cityData.beaches.length > 0);
  const hasOsmPorts = Boolean((cityData?.ports && cityData.ports.length > 0) || (cityData?.marinas && cityData.marinas.length > 0));
  const hasOsmPeaks = Boolean(cityData?.geoPoints?.some((g) => g.kind === 'peak' || g.kind === 'cliff'));
  const hasRealOsmCoastlines = Boolean(
    (cityData?.coastlines && cityData.coastlines.length > 0) ||
    (cityData?.regional?.coastlines && cityData.regional.coastlines.length > 0)
  );
  const elevBase = cityData?.elevationGrid?.baseElevationM ?? 0;

  // Project EVERY iconic landmark inside 50 km using exact WGS84 -> ENU meters (+X=East, -Z=North)
  const landmarksIn50Km: RealCityLandmarkPlacement[] = [];
  for (const lm of WORLD_LANDMARKS) {
    const maxKm = lm.maxDistKm ?? REAL_CITY_RADIUS_KM;
    const distKm = quickDistKm(lat, lng, lm.lat, lm.lng);
    if (distKm <= maxKm) {
      const [lx, lz] = toLocalENU(lm.lat, lm.lng, lat, lng);
      landmarksIn50Km.push({
        kind: lm.kind,
        name: lm.name,
        lat: lm.lat,
        lng: lm.lng,
        x: lx,
        z: lz,
        yawRad: lm.yawRad,
      });
    }
  }

  // Enforce exact 150 m Southwest (-X West, +Z South) placement of Big Ben relative to London Eye,
  // and align Westminster Bridge (252 m across the River Thames) & Palace of Westminster on the West Bank
  const eyeLm = landmarksIn50Km.find((l) => l.kind === 'london_eye');
  const bigBenLm = landmarksIn50Km.find((l) => l.kind === 'big_ben');
  if (eyeLm && bigBenLm) {
    const swOffset = 150 / Math.SQRT2; // 106.0660 m West (-X), 106.0660 m South (+Z) => 150.000 m SW
    bigBenLm.x = eyeLm.x - swOffset;
    bigBenLm.z = eyeLm.z + swOffset;

    const bridgeLm = landmarksIn50Km.find((l) => l.kind === 'westminster_bridge');
    if (bridgeLm) {
      bridgeLm.x = bigBenLm.x + 140;
      bridgeLm.z = bigBenLm.z + 28;
      bridgeLm.yawRad = 0;
    }

    const palaceLm = landmarksIn50Km.find((l) => l.kind === 'palace_of_westminster');
    if (palaceLm) {
      palaceLm.x = bigBenLm.x - 26;
      palaceLm.z = bigBenLm.z + 114;
      palaceLm.yawRad = 0;
    }
  }

  const regionalLandmarkNames = landmarksIn50Km.map((l) => l.name);
  const osmPlaceNames = (cityData?.places || cityData?.regional?.places || [])
    .slice(0, 5)
    .map((p) => p.name);
  const combinedLandmarkNames =
    regionalLandmarkNames.length > 0
      ? [...regionalLandmarkNames, ...osmPlaceNames].slice(0, 6)
      : osmPlaceNames.length > 0
        ? osmPlaceNames
        : cityData?.geoPoints?.slice(0, 4).map((g) => g.name) || ['Centro Real OSM (Raio 50 km)'];

  // London / Westminster
  if (quickDistKm(lat, lng, 51.5007, -0.1246) <= 50 || /londres|london|westminster/.test(nameN)) {
    return {
      profileId: 'london_50km',
      geographyTitle: `${cityName || 'Londres'} — Westminster Palace, Big Ben, Rio Tâmisa & Grande Londres (50 km)`,
      ambientBiome: 'metropolis_urban',
      ambientSoundLabel: 'Badaladas de Westminster, trânsito londrino real e brisa sobre o Rio Tâmisa',
      landmarkNames: combinedLandmarkNames,
      isCoastal: false,
      isMountainous: false,
      oceanSide: 'none',
      oceanDistanceM: 99999,
      hasBeach: false,
      hasCopacabanaCalcadao: false,
      reliefScale: 1.0,
      snowLineElevationM: 1500,
      landmarks: landmarksIn50Km,
    };
  }

  // Rio de Janeiro
  if (quickDistKm(lat, lng, -22.945, -43.18) <= 50) {
    return {
      profileId: 'rio_50km',
      geographyTitle: `${cityName || 'Rio de Janeiro'} — Copacabana, Pão de Açúcar, Corcovado & Baía (50 km)`,
      ambientBiome: 'beach_coast',
      ambientSoundLabel: 'Ondas do Atlântico, gaivotas e brisa dos morros cariocas',
      landmarkNames: combinedLandmarkNames,
      isCoastal: true,
      isMountainous: true,
      oceanSide: hasRealOsmCoastlines ? 'none' : 'south',
      oceanDistanceM: hasRealOsmCoastlines ? 99999 : 235,
      hasBeach: true,
      hasCopacabanaCalcadao: quickDistKm(lat, lng, -22.9714, -43.1823) < 4,
      reliefScale: 1.15,
      snowLineElevationM: 9999,
      landmarks: landmarksIn50Km,
    };
  }

  // Santos / Baixada Santista (Orla da Praia, Jardim da Orla, Canais 1–6, Emissário & Porto)
  if (
    quickDistKm(lat, lng, -23.9685, -46.332) <= 22 ||
    /santos|gonzaga|boqueirao|jose menino|embare|ponta da praia|aparecida/.test(nameN)
  ) {
    return {
      profileId: 'santos_litoral_50km',
      geographyTitle: `${cityName || 'Santos'} — Praia do Gonzaga, Jardim da Orla, Canais 1–6, Emissário & Porto de Santos`,
      ambientBiome: 'beach_coast',
      ambientSoundLabel: 'Ondas da Baía de Santos, brisa atlântica nos coqueiros, gaivotas e navios no canal do porto',
      landmarkNames: combinedLandmarkNames,
      isCoastal: true,
      isMountainous: true,
      oceanSide: 'south',
      oceanDistanceM: 92,
      hasBeach: true,
      hasCopacabanaCalcadao: true,
      reliefScale: 1.05,
      snowLineElevationM: 9999,
      landmarks: landmarksIn50Km,
    };
  }

  // Serra da Estrela
  if (quickDistKm(lat, lng, 40.3219, -7.6129) <= 50) {
    return {
      profileId: 'serra_da_estrela',
      geographyTitle: `${cityName || 'Serra da Estrela'} — Torre (1.993 m), Vales Glaciais & Beira Alta (50 km)`,
      ambientBiome: 'mountain_serra',
      ambientSoundLabel: 'Vento de altitude na Serra da Estrela, riachos glaciais e aves serranas',
      landmarkNames: combinedLandmarkNames,
      isCoastal: false,
      isMountainous: true,
      oceanSide: 'none',
      oceanDistanceM: 99999,
      hasBeach: false,
      hasCopacabanaCalcadao: false,
      reliefScale: 1.3,
      snowLineElevationM: 1200,
      landmarks: landmarksIn50Km,
    };
  }

  // Generic Real-World Geographic Classifier across the entire planet (no fake ocean strip if OSM already provides waterways/coastlines)
  const isSubpolar = Math.abs(lat) >= 56 || /reykjavik|ushuaia|tromso|anchorage|nuuk/.test(nameN);
  if (isSubpolar) {
    return {
      profileId: 'subpolar_fjord',
      geographyTitle: `${cityName || 'Região Subpolar'} — Relevo Real & Hidrografia (Raio 50 km)`,
      ambientBiome: 'polar_fjord',
      ambientSoundLabel: 'Vento subpolar nas encostas, águas geladas e maré de fiorde',
      landmarkNames: combinedLandmarkNames,
      isCoastal: true,
      isMountainous: true,
      oceanSide: hasRealOsmCoastlines ? 'none' : 'west',
      oceanDistanceM: hasRealOsmCoastlines ? 99999 : 450,
      hasBeach: false,
      hasCopacabanaCalcadao: false,
      reliefScale: 1.2,
      snowLineElevationM: 250,
      landmarks: landmarksIn50Km,
    };
  }

  const isRainforest =
    (lat >= -10 && lat <= 6 && lng >= -75 && lng <= -44) ||
    /manaus|belem|altamira|iquitos|santarem|rio branco/.test(nameN);
  if (isRainforest) {
    return {
      profileId: 'rainforest_river',
      geographyTitle: `${cityName || 'Amazônia'} — Floresta Equatorial & Grande Rio (Raio 50 km)`,
      ambientBiome: 'rainforest_river',
      ambientSoundLabel: 'Pássaros tropicais, cigarras da floresta e fluxo do grande rio',
      landmarkNames: combinedLandmarkNames,
      isCoastal: false,
      isMountainous: false,
      oceanSide: 'none',
      oceanDistanceM: 99999,
      hasBeach: false,
      hasCopacabanaCalcadao: false,
      reliefScale: 0.9,
      snowLineElevationM: 9999,
      landmarks: landmarksIn50Km,
    };
  }

  const isDesert =
    (lat >= 14 && lat <= 34 && lng >= -16 && lng <= 62) ||
    /cairo|gize|giza|dubai|las vegas|phoenix|riyadh|antofagasta|doha|abu dhabi/.test(nameN);
  if (isDesert) {
    return {
      profileId: 'arid_desert',
      geographyTitle: `${cityName || 'Região Árida'} — Topografia Real & Dunas (Raio 50 km)`,
      ambientBiome: 'desert_dunes',
      ambientSoundLabel: 'Vento árido sobre areia/rocha e ambiente urbano seco',
      landmarkNames: combinedLandmarkNames,
      isCoastal: Boolean(cityData?.coastlines && cityData.coastlines.length > 0),
      isMountainous: elevBase > 600,
      oceanSide: 'none',
      oceanDistanceM: 99999,
      hasBeach: hasOsmBeaches,
      hasCopacabanaCalcadao: false,
      reliefScale: 0.95,
      snowLineElevationM: 9999,
      landmarks: landmarksIn50Km,
    };
  }

  const isMountain =
    elevBase > 680 ||
    hasOsmPeaks ||
    /campos do jordao|gramado|chamonix|innsbruck|zermatt|la paz|quito|bogota|cusco|bariloche|santiago/.test(nameN);
  if (isMountain) {
    return {
      profileId: 'mountain_serra',
      geographyTitle: `${cityName || 'Região Serrana'} — Serras, Vales & Picos Reais (${Math.round(elevBase)} m · 50 km)`,
      ambientBiome: 'mountain_serra',
      ambientSoundLabel: 'Vento de montanha entre os vales, riachos e cantos de aves',
      landmarkNames: combinedLandmarkNames,
      isCoastal: false,
      isMountainous: true,
      oceanSide: 'none',
      oceanDistanceM: 99999,
      hasBeach: false,
      hasCopacabanaCalcadao: false,
      reliefScale: 1.25,
      snowLineElevationM: 1900,
      landmarks: landmarksIn50Km,
    };
  }

  const isCoastalGeneric =
    hasOsmBeaches ||
    hasOsmPorts ||
    hasRealOsmCoastlines ||
    /recife|salvador|fortaleza|natal|maceio|florianopolis|santos|miami|honolulu|lisboa|barcelona|cancun|havana|noronha|sydney|san francisco|nova york|new york|cape town|cidade do cabo|athens|atenas|tokyo|toquio/.test(
      nameN
    );
  if (isCoastalGeneric) {
    return {
      profileId: 'coastal_city',
      geographyTitle: `${cityName || 'Cidade Costeira'} — Costa Real, Baías & Cidade (Raio 50 km)`,
      ambientBiome: hasOsmPorts && !hasOsmBeaches ? 'metropolis_harbor' : 'beach_coast',
      ambientSoundLabel: 'Ondas do mar, gaivotas e brisa costeira',
      landmarkNames: combinedLandmarkNames,
      isCoastal: true,
      isMountainous: hasOsmPeaks,
      oceanSide: hasRealOsmCoastlines ? 'none' : 'east',
      oceanDistanceM: hasRealOsmCoastlines ? 99999 : 450,
      hasBeach: hasOsmBeaches || /praia|copacabana|miami|honolulu|recife|salvador/.test(nameN),
      hasCopacabanaCalcadao: /brasil|brazil/.test(countryN) && /santos|guaruja|florianopolis|balneario/.test(nameN),
      reliefScale: 0.95,
      snowLineElevationM: 9999,
      landmarks: landmarksIn50Km,
    };
  }

  return {
    profileId: 'urban_metropolis_50km',
    geographyTitle: `${cityName || 'Local Real'} — Planta Exata, Rios & Região (Raio 50 km)`,
    ambientBiome: 'metropolis_urban',
    ambientSoundLabel: 'Movimento urbano real, brisa nas avenidas e parques locais',
    landmarkNames: combinedLandmarkNames,
    isCoastal: false,
    isMountainous: false,
    oceanSide: 'none',
    oceanDistanceM: 99999,
    hasBeach: false,
    hasCopacabanaCalcadao: false,
    reliefScale: 1.0,
    snowLineElevationM: 1800,
    landmarks: landmarksIn50Km,
  };
}
