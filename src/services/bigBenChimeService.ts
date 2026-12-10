import { CivilClockTransitionProtocolState } from '../engine/solarEngine';
import { BigBenNewYearConfigMode } from '../types/solar';
export {
  HISTORICAL_27_LEAP_SECONDS,
  getLeapSecondPauseState,
  type HistoricalLeapSecondEntry,
} from './leapSecondService';

export type BigBenBellId = 0 | 1 | 2 | 3 | 4; // 0..3 = Quarter Bells (G#4, F#4, E4, B3), 4 = Great Bell (Big Ben)

export interface BigBenStrikeEvent {
  bellId: BigBenBellId;
  kind: 'quarter' | 'hour';
  strikeIndex: number;
  totalStrikes: number;
  quarterIndex?: 1 | 2 | 3 | 4;
  durationSec?: number;
}

export type BigBenRenovationBellsMode =
  | 'normal'
  | 'disconnected'
  | 'big_ben_only_exception'
  | 'funeral_96_per_min';

export type BigBenHandsRenovationMode =
  | 'live'
  | 'parked_00_00'
  | 'frozen_post_exception'
  | 'restarting_3h_2h30'
  | 'phase_covering_50m'
  | 'dst_adjusting_5_2'
  | 'dst_waiting_2_0';

export interface BigBenRenovationState {
  renovationActive: boolean;
  scaffoldingProgress: number; // 0 = no scaffolding, 1 = full 96m coverage
  /** Per-face dial visibility through square+circle front scaffolding: [South(+Z), North(-Z), East(+X), West(-X)] */
  dialScaffoldOpen: [boolean, boolean, boolean, boolean];
  /** True when hidden dials are uncovered specifically because of a historical chime exception window (-48h..+48h) */
  dialWindowsOpenForException: boolean;
  /** True when at least one face (or whole tower outside scaffolding) allows lighting */
  towerLightsAllowed: boolean;
  /** Per-face lighting permission [South, North, East, West]: exposed faces remain lit, covered faces stay 100% OFF */
  faceLightsAllowed: [boolean, boolean, boolean, boolean];
  handsMode: BigBenHandsRenovationMode;
  handsFrozen: boolean;
  /** When handsFrozen=true: 0 means fixed at 00:00; >0 means frozen at that civil ms timestamp */
  handsFrozenCivilMs: number | null;
  handsStatusLabel: string;
  /** Per-face hands mode, freeze state & civil ms [South, North, East, West] */
  faceHandsMode: [
    BigBenHandsRenovationMode,
    BigBenHandsRenovationMode,
    BigBenHandsRenovationMode,
    BigBenHandsRenovationMode,
  ];
  faceHandsFrozen: [boolean, boolean, boolean, boolean];
  faceHandsCivilMs: [number | null, number | null, number | null, number | null];
  /** True during the 50 minutes before a historical renovation phase transition */
  phaseTransitionCoveringActive: boolean;
  /** 0..1 animation factor for front-of-dial scaffolding panels covering exposed faces (-50m..-40m -> 0..1; -40m..0s -> 1) */
  phaseTransitionCoverFactor: number;
  /** Which faces are dynamically covered during the -50m pre-phase transition */
  phaseTransitionAffectedFaces: [boolean, boolean, boolean, boolean];
  phaseTransitionLabel: string | null;
  /** True when 2017–2022 DST renovation procedure (-5m..0s on visible dials) is active */
  dstTransitionRenovationActive: boolean;
  /** 0..1 animation factor for temporary DST front-of-dial scaffolding panel (0: visible dials stay unoccluded like normal operation) */
  dstPanelCoverFactor: number;
  /** Which faces have temporary DST scaffolding panel (empty: visible dials remain uncovered) */
  dstAffectedFaces: [boolean, boolean, boolean, boolean];
  /** True when face shows restored Prussian Blue & Gold vs 1930s black paint */
  facePrussianBlue: [boolean, boolean, boolean, boolean];
  bellsMode: BigBenRenovationBellsMode;
  exceptionHours: number[];
  exceptionStrikesCount: number;
  exceptionLabel: string | null;
  phaseLabel: string;
  workersActive: boolean;
  covidPause: boolean;
  /** True from Jan 2018 until Jan 2022 when the 1859 mechanism was removed for workshop overhaul */
  mechanismDismantled: boolean;
  /** True during Oct 2017 .. Dec 2021 when temporary electric drive motor keeps exposed dial(s) running */
  electricTempMotorActive: boolean;
  /** True mid-2018 .. H2 2020 showing weathered/damaged roof & stonework inspection before restoration */
  damageInspectionActive: boolean;
  /** True H2 2020+ after 3,433 cast-iron roof tiles & 4 St. George Cross shields were restored */
  stGeorgeShieldsRestored: boolean;
  /** True mid-2021+ after 28 warm LED dial lamps + Ayrton LED were fitted */
  ledLightsActive: boolean;
  /** True late-2021+ after modern elevator was installed in ventilation shaft */
  elevatorInstalled: boolean;
  /** True on 18/09/2022 ~20h00 electrical failure */
  electricalFault18Sep2022: boolean;
}

export interface BigBenRenovationStagePreset {
  id: string;
  label: string;
  shortLabel: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  utcCivilMs: number;
}

export const BIG_BEN_RENOVATION_SLIDER_MIN_MS = Date.UTC(2017, 7, 1, 12, 0, 0); // 2017-08-01
export const BIG_BEN_RENOVATION_SLIDER_MAX_MS = Date.UTC(2022, 10, 30, 12, 0, 0); // 2022-11-30

export const BIG_BEN_RENOVATION_STAGE_PRESETS: BigBenRenovationStagePreset[] = [
  { id: 'start_2017_08_21', label: '21/08/2017 12h00:50: 4 Lados Pretos Expostos (Base Andaimes)', shortLabel: '2017-08-21: 4 Lados', year: 2017, month: 8, day: 21, hour: 12, minute: 0, second: 55, utcCivilMs: Date.UTC(2017, 7, 21, 12, 0, 55) },
  { id: 'phase_minus_50m', label: '30/09/2017 23h12: -50m Mudança de Fase (Cobertura Dinâmica)', shortLabel: '2017-09-30: -50m Fase', year: 2017, month: 9, day: 30, hour: 23, minute: 12, second: 0, utcCivilMs: Date.UTC(2017, 8, 30, 23, 12, 0) },
  { id: 'alt_south_2017_10', label: 'Out/2017: 1ª Alternância (Só Sul Preto Ativo)', shortLabel: '2017-10: Só Sul', year: 2017, month: 10, day: 15, hour: 12, minute: 0, second: 0, utcCivilMs: Date.UTC(2017, 9, 15, 12, 0, 0) },
  { id: 'ex_minus_48h', label: '09/11/2017 11h05: -48h Exceção (Remoção Andaimes)', shortLabel: '2017-11-09: -48h Exceção', year: 2017, month: 11, day: 9, hour: 11, minute: 5, second: 0, utcCivilMs: Date.UTC(2017, 10, 9, 11, 5, 0) },
  { id: 'ex_minus_3h', label: '11/11/2017 08h05: -3h Reajuste Manual Exceção', shortLabel: '2017-11-11: -3h Ajuste', year: 2017, month: 11, day: 11, hour: 8, minute: 5, second: 0, utcCivilMs: Date.UTC(2017, 10, 11, 8, 5, 0) },
  { id: 'ex_armistice_2017', label: '11/11/2017 11h00: Exceção Armistício 11×', shortLabel: '2017-11-11: Exceção', year: 2017, month: 11, day: 11, hour: 10, minute: 59, second: 52, utcCivilMs: Date.UTC(2017, 10, 11, 10, 59, 52) },
  { id: 'alt_east_2018', label: '2018–03/2019: 2ª Alternância (Só Leste Preto)', shortLabel: '2018: Só Leste', year: 2018, month: 6, day: 15, hour: 12, minute: 0, second: 0, utcCivilMs: Date.UTC(2018, 5, 15, 12, 0, 0) },
  { id: 'reveal_north_2019_03', label: '20/03/2019–09/2019: Só Norte (Azul da Prússia)', shortLabel: '2019-03: Só Norte Azul', year: 2019, month: 4, day: 15, hour: 12, minute: 0, second: 0, utcCivilMs: Date.UTC(2019, 3, 15, 12, 0, 0) },
  { id: 'full_encap_2019_09', label: '09/2019–09/2021: 0 Lados (100% Encapsulado)', shortLabel: '2019-09: 0 Lados', year: 2020, month: 4, day: 15, hour: 12, minute: 0, second: 0, utcCivilMs: Date.UTC(2020, 3, 15, 12, 0, 0) },
  { id: 'east_perm_2021_09', label: '01/09/2021: Leste Definitivo Azul da Prússia', shortLabel: '2021-09: Leste Azul', year: 2021, month: 9, day: 15, hour: 12, minute: 0, second: 0, utcCivilMs: Date.UTC(2021, 8, 15, 12, 0, 0) },
  { id: 'gradual_ns_2021_12', label: '22/11–20/12/2021: Leste, Norte e Sul (Só Oeste Coberto)', shortLabel: '2021-12: 3 Lados', year: 2021, month: 12, day: 10, hour: 12, minute: 0, second: 0, utcCivilMs: Date.UTC(2021, 11, 10, 12, 0, 0) },
  { id: 'all_open_2021_12', label: '20/12/2021+: 4 Lados Azul da Prússia Visíveis', shortLabel: '2021-12-20: 4 Lados', year: 2022, month: 3, day: 20, hour: 12, minute: 0, second: 0, utcCivilMs: Date.UTC(2022, 2, 20, 12, 0, 0) },
  { id: 'funeral_2022_09', label: '19/09/2022: Funeral Rainha (96× · 1/min)', shortLabel: '2022-09-19: Funeral', year: 2022, month: 9, day: 19, hour: 12, minute: 14, second: 52, utcCivilMs: Date.UTC(2022, 8, 19, 12, 14, 52) },
  { id: 'return_2022_11', label: '13/11/2022 11h00: Retorno Definitivo das Badaladas', shortLabel: '2022-11-13: Retorno', year: 2022, month: 11, day: 13, hour: 10, minute: 59, second: 25, utcCivilMs: Date.UTC(2022, 10, 13, 10, 59, 25) },
];

export type Telao4MountMode =
  | 'not_installed'
  | 'mobile_installing'
  | 'mobile_wheels_right'
  | 'stored'
  | 'wall_reinstalling_center'
  | 'wall_fixed_center';

export type Telao4ResolutionTier = 'hd_720p' | 'fhd_1080p' | 'uhd_4k' | 'uhd_8k';

export type Telao4UpgradePhase =
  | 'none'
  | 'hd_to_fhd_field'
  | 'hd_to_fhd_official'
  | 'fhd_to_4k_super_amoled'
  | 'reinstall_8k_2021';

export interface Telao4RelogiosState {
  visibleInRoom: boolean;
  storedInWarehouse: boolean;
  poweredOn: boolean;
  mountMode: Telao4MountMode;
  installProgress: number; // 0..1 during 26/12/2010 03:00 -> 29/12/2010 02:00
  reinstallProgress: number; // 0..1 during 31/10/2021 05:00 -> 17:00
  resolutionTier: Telao4ResolutionTier;
  panelTechLabel: string;
  upgradePhase: Telao4UpgradePhase;
  upgradeProgress: number; // 0..1
  /** Per-camera [South, North, East, West] FHD upgrade state during Feb 2012 migration */
  cameraUpgradedMask: [boolean, boolean, boolean, boolean];
  /** True from 31/10/2021 05:00+: Telão Dos 4 Relógios sits centered on West wall, Telão 100" shifts right */
  isSwappedToCenter: boolean;
  statusLabel: string;
}

export interface BigBenMechanicalState {
  internalClockMs: number;
  internalClockFormatted: string;
  internalHour12: number;
  secOfHour: number;
  internalSystemActive: boolean;
  internalMaintenanceOff: boolean;
  quarterTrainActive: boolean;
  hourTrainActive: boolean;
  goingTrainActive: boolean;
  quarterIndex: 1 | 2 | 3 | 4 | null;
  hourStrikeNumber: number;
  hourStrikeTotal: number;
  nextFullHourFormatted: string;
  nextFullHourStrikes: number;
  activeStatusLabel: string;
  newYearSpecialActive: boolean;
  q4LeadSeconds: 24 | 33;
  /** 0 = near bell rim, 1 = fully drawn back; 0..3 = Quarter Bells 1..4, 4 = Big Ben Main Hammer */
  hammerPulls: [number, number, number, number, number];
  /** Instant impact pulse 0..1 */
  bellVibrations: [number, number, number, number, number];
  /** Pendulum angle in radians (4s full period, 2s per beat) */
  pendulumAngleRad: number;
  /** Newly crossed strike events since last evaluation tick */
  newlyTriggered: BigBenStrikeEvent[];
  renovation: BigBenRenovationState;
  telao4: Telao4RelogiosState;
}

interface ScheduledNote {
  offsetSec: number; // relative to window start
  durationSec: number; // 1.0s normal note, 2.0s long note + breath at end of phrase
  bellId: BigBenBellId;
  strikeIndex: number;
  totalStrikes: number;
}

// Traditional 5 Westminster Quarters 4-note motifs (0=G#4, 1=F#4, 2=E4, 3=B3):
const MOTIF_A: BigBenBellId[] = [0, 1, 2, 3]; // G#4 - F#4 - E4 - B3
const MOTIF_B: BigBenBellId[] = [2, 0, 1, 3]; // E4 - G#4 - F#4 - B3 (Estrofe 2)
const MOTIF_C: BigBenBellId[] = [2, 1, 0, 2]; // E4 - F#4 - G#4 - E4 (Estrofe 3)
const MOTIF_D: BigBenBellId[] = [0, 2, 1, 3]; // G#4 - E4 - F#4 - B3 (Estrofe 4)
const MOTIF_E: BigBenBellId[] = [3, 1, 0, 2]; // B3 - F#4 - G#4 - E4 (Estrofe 5)

function buildQuarterSchedule(
  motifs: BigBenBellId[][],
  phraseSec = 5.0,
  noteStepSec = 1.0
): ScheduledNote[] {
  const list: ScheduledNote[] = [];
  const total = motifs.length * 4;
  motifs.forEach((motif, mIdx) => {
    const base = mIdx * phraseSec;
    motif.forEach((bellId, nIdx) => {
      const durationSec = nIdx === 3 ? Math.max(noteStepSec, phraseSec - 3 * noteStepSec) : noteStepSec;
      list.push({
        offsetSec: base + nIdx * noteStepSec,
        durationSec,
        bellId,
        strikeIndex: mIdx * 4 + nIdx + 1,
        totalStrikes: total,
      });
    });
  });
  return list;
}

// Padrão de 5.000 ms por estrofe (0ms, 1000ms, 2000ms, 3000ms com nota longa de 2000ms no 4º tempo):
const Q1_NOTES = buildQuarterSchedule([MOTIF_A], 5.0, 1.0); // XX:15:00.000 -> +5.000 ms
const Q2_NOTES = buildQuarterSchedule([MOTIF_B, MOTIF_C], 5.0, 1.0); // XX:30:00.000 -> +10.000 ms
const Q3_NOTES = buildQuarterSchedule([MOTIF_D, MOTIF_E, MOTIF_A], 5.0, 1.0); // XX:45:00.000 -> +15.000 ms
// Padrão: começa faltando 24s (XX:59:36.000 -> XX:59:56.000), 4s antes da 1ª badalada em XX:00:00.000
const Q4_NOTES_STANDARD = buildQuarterSchedule([MOTIF_B, MOTIF_C, MOTIF_D, MOTIF_E], 5.0, 1.0);
// Configuração Especial de Ano Novo (23/12 00:32 até 04/01 11:23): começa faltando 33s (XX:59:27.000 -> XX:59:47.000)
const Q4_NOTES_NEW_YEAR = buildQuarterSchedule([MOTIF_B, MOTIF_C, MOTIF_D, MOTIF_E], 5.0, 1.0);

const Q1_START = 15 * 60; // 900s
const Q2_START = 30 * 60; // 1800s
const Q3_START = 45 * 60; // 2700s
const Q4_START_STANDARD = 59 * 60 + 36; // 3576s (XX:59:36.000 -> 24s antes da hora cheia)
const Q4_END_STANDARD = 59 * 60 + 56; // 3596s (XX:59:56.000)
const Q4_START_NEW_YEAR = 59 * 60 + 27; // 3567s (XX:59:27.000 -> 33s antes da hora cheia)
const Q4_END_NEW_YEAR = 59 * 60 + 47; // 3587s (XX:59:47.000)

// Key historical UTC-civil milestone timestamps for 2017–2022 Elizabeth Tower renovation
const T_LAST_STRIKE_END = Date.UTC(2017, 7, 21, 12, 0, 50); // 21/08/2017 12:00:50 after last 12:00 strike
const T_SCAFFOLD_START = Date.UTC(2017, 7, 21, 12, 5, 0); // 21/08/2017 12:05:00 lower shaft scaffolding starts
const T_SCAFFOLD_BASE_END = Date.UTC(2017, 7, 22, 0, 4, 0); // 22/08/2017 00:04:00 shaft base scaffolded (4 dials open)
const T_ALT_SOUTH_START = Date.UTC(2017, 9, 1, 0, 0, 0); // Oct 2017: upper scaffold covers N, E, W; South stays open (black)
const T_XMAS_2017_START = Date.UTC(2017, 11, 23, 0, 32, 0); // 23/12/2017 00:32
const T_XMAS_2017_END = Date.UTC(2018, 0, 4, 11, 23, 0); // 04/01/2018 11:23
const T_ALT_EAST_START = Date.UTC(2018, 0, 4, 12, 0, 0); // Jan 2018 (pós-Virada 04/01): South covered; East stays open (black)
const T_MECH_DISMANTLE_START = Date.UTC(2018, 0, 4, 12, 0, 0); // Jan 2018: 1859 mechanism dismantled after 04/01 11:23
const T_DAMAGE_INSPECT_START = Date.UTC(2018, 5, 1, 0, 0, 0); // Mid 2018 cracks/rust inspection
const T_NORTH_REVEAL_START = Date.UTC(2019, 2, 20, 0, 0, 0); // 20/03/2019: North face revealed (Prussian Blue); S, E, W covered
const T_FULL_ENCAP_START = Date.UTC(2019, 8, 1, 0, 0, 0); // Sep 2019: North covered again -> 0 faces exposed (100% encapsulated)
const T_COVID_PAUSE_START = Date.UTC(2020, 2, 23, 0, 0, 0); // Mar 2020 UK lockdown
const T_COVID_PAUSE_END = Date.UTC(2020, 4, 18, 0, 0, 0); // May 2020 work resumes
const T_SHIELDS_ROOF_RESTORED = Date.UTC(2020, 7, 1, 0, 0, 0); // H2 2020 cast-iron roof & St. George shields
const T_LED_FITTED = Date.UTC(2021, 6, 1, 0, 0, 0); // Mid 2021 LED dial & Ayrton lights
const T_EAST_PERM_START = Date.UTC(2021, 8, 1, 0, 0, 0); // 01/09/2021: East permanently uncovered (Prussian Blue)
const T_ELEVATOR_INSTALLED = Date.UTC(2021, 10, 1, 0, 0, 0); // Late 2021 elevator in ventilation shaft
const T_GRADUAL_NS_START = Date.UTC(2021, 10, 22, 0, 0, 0); // 22/11/2021: Gradual North & South uncover
const T_GRADUAL_SOUTH_MID = Date.UTC(2021, 11, 6, 0, 0, 0); // 06/12/2021: East, North & South open; West still covered
const T_ALL_OPEN_START = Date.UTC(2021, 11, 20, 0, 0, 0); // 20/12/2021: West uncovered -> all 4 Prussian Blue dials open permanently
const T_MECH_REINSTALLED = Date.UTC(2022, 0, 1, 12, 0, 0); // Jan 2022 1859 mechanism reinstalled
const T_SCAFFOLD_CLEAR = Date.UTC(2022, 2, 15, 0, 0, 0); // March 2022 scaffolding completely cleared from tower
const T_PERMANENT_RETURN = Date.UTC(2022, 10, 13, 10, 59, 36); // 13/11/2022 10:59:36 -> official permanent bell return at 11:00

const HOURS_48_MS = 48 * 3_600_000;
const HOURS_3_MS = 3 * 3_600_000;
const HOURS_2_5_MS = 2.5 * 3_600_000;
const MIN_50_MS = 50 * 60_000;
const MIN_30_MS = 30 * 60_000;

const RENOVATION_PHASE_TRANSITIONS: Array<{ ms: number; label: string }> = [
  { ms: T_ALT_SOUTH_START, label: '1ª Alternância (Só Sul Preto)' },
  { ms: T_ALT_EAST_START, label: '2ª Alternância (Só Leste Preto)' },
  { ms: T_NORTH_REVEAL_START, label: 'Revelação Norte (Azul da Prússia)' },
  { ms: T_FULL_ENCAP_START, label: 'Encapsulamento Total (0 Lados)' },
  { ms: T_EAST_PERM_START, label: 'Abertura Leste Definitivo' },
  { ms: T_GRADUAL_NS_START, label: 'Abertura Gradual Norte' },
  { ms: T_GRADUAL_SOUTH_MID, label: 'Abertura Gradual Sul' },
  { ms: T_ALL_OPEN_START, label: 'Abertura Oeste (4 Lados Azul da Prússia)' },
];

interface RenovationExceptionInterval {
  startMs: number;
  endMs: number;
  isMultiDay: boolean;
}

const ALL_24_HOURS = Array.from({ length: 24 }, (_, i) => i);

const T_NY_2018_2019_START = Date.UTC(2018, 11, 23, 0, 32, 0);
const T_NY_2018_2019_END = Date.UTC(2019, 0, 4, 11, 23, 0);
const T_NY_2019_2020_START = Date.UTC(2019, 11, 23, 0, 32, 0);
const T_NY_2019_2020_END = Date.UTC(2020, 0, 4, 11, 23, 0);
const T_NY_2020_2021_START = Date.UTC(2020, 11, 23, 0, 32, 0);
const T_NY_2020_2021_END = Date.UTC(2021, 0, 4, 11, 23, 0);
const T_NY_2021_2022_START = Date.UTC(2021, 11, 23, 0, 32, 0);
const T_NY_2021_2022_END = Date.UTC(2022, 0, 4, 11, 23, 0);

const RENOVATION_EXCEPTION_INTERVALS: RenovationExceptionInterval[] = [
  { startMs: Date.UTC(2017, 10, 11, 11, 0, 0), endMs: Date.UTC(2017, 10, 12, 12, 0, 0), isMultiDay: false },
  { startMs: T_XMAS_2017_START, endMs: T_XMAS_2017_END, isMultiDay: true },
  { startMs: Date.UTC(2018, 10, 11, 11, 0, 0), endMs: Date.UTC(2018, 10, 11, 12, 0, 0), isMultiDay: false },
  { startMs: T_NY_2018_2019_START, endMs: T_NY_2018_2019_END, isMultiDay: true },
  { startMs: Date.UTC(2019, 10, 10, 11, 0, 0), endMs: Date.UTC(2019, 10, 11, 12, 0, 0), isMultiDay: false },
  { startMs: T_NY_2019_2020_START, endMs: T_NY_2019_2020_END, isMultiDay: true },
  { startMs: Date.UTC(2020, 10, 8, 11, 0, 0), endMs: Date.UTC(2020, 10, 11, 12, 0, 0), isMultiDay: false },
  { startMs: T_NY_2020_2021_START, endMs: T_NY_2020_2021_END, isMultiDay: true },
  { startMs: Date.UTC(2021, 10, 11, 11, 0, 0), endMs: Date.UTC(2021, 10, 14, 12, 0, 0), isMultiDay: false },
  { startMs: T_NY_2021_2022_START, endMs: T_NY_2021_2022_END, isMultiDay: true },
];

/**
 * Evaluates the exact 2017–2022 historical Elizabeth Tower / Big Ben renovation state
 * from a civil-local Date (UTC getters store local civil date/time in this engine),
 * including per-face exposure, per-face lighting, -3h..-2h30m / -30m exception hand rules,
 * and visible-dial DST rule (-5m..-2m equal to non-renovation; -2m..0s fixed on 1st second of new time; runs together at 0s).
 */
export function evaluateBigBenRenovationState(
  localCivilDate: Date,
  protocol?: CivilClockTransitionProtocolState
): BigBenRenovationState {
  const ms = localCivilDate.getTime();
  const y = localCivilDate.getUTCFullYear();
  const m = localCivilDate.getUTCMonth() + 1; // 1..12
  const d = localCivilDate.getUTCDate(); // 1..31
  const h = localCivilDate.getUTCHours();
  const min = localCivilDate.getUTCMinutes();

  // Pre-renovation (< 21/08/2017 12:00:50)
  if (ms < T_LAST_STRIKE_END) {
    const isLastMorning = y === 2017 && m === 8 && d === 21 && h < 12;
    const isLastStrikeMoment = y === 2017 && m === 8 && d === 21 && h === 12 && min === 0;
    const lightsAllowed = !(protocol?.lightsOff ?? false);
    return {
      renovationActive: false,
      scaffoldingProgress: 0,
      dialScaffoldOpen: [true, true, true, true],
      dialWindowsOpenForException: false,
      towerLightsAllowed: lightsAllowed,
      faceLightsAllowed: [lightsAllowed, lightsAllowed, lightsAllowed, lightsAllowed],
      handsMode: 'live',
      handsFrozen: false,
      handsFrozenCivilMs: null,
      handsStatusLabel: 'Ponteiros em Marcha Normal',
      faceHandsMode: ['live', 'live', 'live', 'live'],
      faceHandsFrozen: [false, false, false, false],
      faceHandsCivilMs: [null, null, null, null],
      phaseTransitionCoveringActive: false,
      phaseTransitionCoverFactor: 0,
      phaseTransitionAffectedFaces: [false, false, false, false],
      phaseTransitionLabel: null,
      dstTransitionRenovationActive: false,
      dstPanelCoverFactor: 0,
      dstAffectedFaces: [false, false, false, false],
      facePrussianBlue: [false, false, false, false],
      bellsMode: 'normal',
      exceptionHours: [],
      exceptionStrikesCount: 0,
      exceptionLabel: isLastStrikeMoment
        ? '🔔 Última Badalada Antes da Reforma (21/08/2017 12h00)'
        : isLastMorning
          ? '⏳ Último Dia Antes do Silenciamento (21/08/2017 12h00)'
          : null,
      phaseLabel: 'Serviço Regular (Mostradores Pretos 1930s)',
      workersActive: false,
      covidPause: false,
      mechanismDismantled: false,
      electricTempMotorActive: false,
      damageInspectionActive: false,
      stGeorgeShieldsRestored: false,
      ledLightsActive: false,
      elevatorInstalled: false,
      electricalFault18Sep2022: false,
    };
  }

  // Post-renovation permanent return (>= 13/11/2022 10:59:36)
  if (ms >= T_PERMANENT_RETURN) {
    const lightsAllowed = !(protocol?.lightsOff ?? false);
    return {
      renovationActive: false,
      scaffoldingProgress: 0,
      dialScaffoldOpen: [true, true, true, true],
      dialWindowsOpenForException: false,
      towerLightsAllowed: lightsAllowed,
      faceLightsAllowed: [lightsAllowed, lightsAllowed, lightsAllowed, lightsAllowed],
      handsMode: 'live',
      handsFrozen: false,
      handsFrozenCivilMs: null,
      handsStatusLabel: 'Ponteiros em Marcha Normal',
      faceHandsMode: ['live', 'live', 'live', 'live'],
      faceHandsFrozen: [false, false, false, false],
      faceHandsCivilMs: [null, null, null, null],
      phaseTransitionCoveringActive: false,
      phaseTransitionCoverFactor: 0,
      phaseTransitionAffectedFaces: [false, false, false, false],
      phaseTransitionLabel: null,
      dstTransitionRenovationActive: false,
      dstPanelCoverFactor: 0,
      dstAffectedFaces: [false, false, false, false],
      facePrussianBlue: [true, true, true, true],
      bellsMode: 'normal',
      exceptionHours: [],
      exceptionStrikesCount: 0,
      exceptionLabel:
        y === 2022 && m === 11 && d === 13 && h === 11
          ? '🎉 Retorno Definitivo e Permanente (13/11/2022 11h00)'
          : null,
      phaseLabel: 'Reforma Concluída — Azul da Prússia & Ouro (Nov 2022+)',
      workersActive: false,
      covidPause: false,
      mechanismDismantled: false,
      electricTempMotorActive: false,
      damageInspectionActive: false,
      stGeorgeShieldsRestored: true,
      ledLightsActive: true,
      elevatorInstalled: true,
      electricalFault18Sep2022: false,
    };
  }

  // Active Renovation Period: 21/08/2017 12:00:50 -> 13/11/2022 10:59:36
  // 1. Scaffolding vertical progression matching base-until-Oct-2017 and gradual removal Nov 2021..Mar 2022
  let scaffoldingProgress = 0;
  if (ms < T_SCAFFOLD_START) {
    scaffoldingProgress = 0;
  } else if (ms < T_SCAFFOLD_BASE_END) {
    scaffoldingProgress =
      0.58 * ((ms - T_SCAFFOLD_START) / (T_SCAFFOLD_BASE_END - T_SCAFFOLD_START));
  } else if (ms < T_ALT_SOUTH_START) {
    scaffoldingProgress = 0.58; // Base shaft tiers only — all 4 clock dials visible until Oct 2017
  } else if (ms < T_ALT_SOUTH_START + 12 * 3_600_000) {
    const u = (ms - T_ALT_SOUTH_START) / (12 * 3_600_000);
    scaffoldingProgress = 0.58 + 0.42 * u;
  } else if (ms < T_EAST_PERM_START) {
    scaffoldingProgress = 1.0;
  } else if (ms < T_GRADUAL_NS_START) {
    const u = (ms - T_EAST_PERM_START) / (T_GRADUAL_NS_START - T_EAST_PERM_START);
    scaffoldingProgress = 1.0 - 0.14 * u; // 1.0 -> 0.86
  } else if (ms < T_ALL_OPEN_START) {
    const u = (ms - T_GRADUAL_NS_START) / (T_ALL_OPEN_START - T_GRADUAL_NS_START);
    scaffoldingProgress = 0.86 - 0.24 * u; // 0.86 -> 0.62
  } else if (ms < T_SCAFFOLD_CLEAR) {
    const u = (ms - T_ALL_OPEN_START) / (T_SCAFFOLD_CLEAR - T_ALL_OPEN_START);
    scaffoldingProgress = 0.58 * (1 - u); // 0.58 -> 0 (dials already open permanently)
  } else {
    scaffoldingProgress = 0;
  }

  const covidPause = ms >= T_COVID_PAUSE_START && ms < T_COVID_PAUSE_END;
  const workersActive = ms >= T_SCAFFOLD_START && ms < T_SCAFFOLD_CLEAR && !covidPause;
  const mechanismDismantled = ms >= T_MECH_DISMANTLE_START && ms < T_MECH_REINSTALLED;
  const electricTempMotorActive = ms >= T_ALT_SOUTH_START && ms < T_MECH_REINSTALLED;
  const damageInspectionActive = ms >= T_DAMAGE_INSPECT_START && ms < T_SHIELDS_ROOF_RESTORED;
  const stGeorgeShieldsRestored = ms >= T_SHIELDS_ROOF_RESTORED;
  const ledLightsActive = ms >= T_LED_FITTED;
  const elevatorInstalled = ms >= T_ELEVATOR_INSTALLED;

  // 2. Exact Per-Face Base Exposure Schedule & Color Reveal Table [South(0), North(1), East(2), West(3)]
  let baseExposed: [boolean, boolean, boolean, boolean];
  let facePrussianBlue: [boolean, boolean, boolean, boolean];
  let phaseLabel: string;

  if (ms < T_ALT_SOUTH_START) {
    // 21/08/2017 12:00:50 .. Out/2017: 4 lados (N, S, L, O) visíveis (pretos)
    baseExposed = [true, true, true, true];
    facePrussianBlue = [false, false, false, false];
    phaseLabel = '21/08–Out 2017: 4 Lados Pretos Visíveis (Andaimes na Base)';
  } else if (ms < T_ALT_EAST_START) {
    // Out/2017 .. Jan/2018 (1ª fase alternância): Apenas Lado Sul (Ponte Westminster) aberto, preto
    baseExposed = [true, false, false, false];
    facePrussianBlue = [false, false, false, false];
    phaseLabel = 'Out 2017–2018 (1ª Alternância): Apenas Lado Sul Aberto (Preto)';
  } else if (ms < T_NORTH_REVEAL_START) {
    // 2018 .. 20/03/2019 (2ª fase alternância): Apenas Lado Leste (Rio Tâmisa) aberto, ainda preto
    baseExposed = [false, false, true, false];
    facePrussianBlue = [false, false, false, false];
    phaseLabel = '2018–20/03/2019 (2ª Alternância): Apenas Lado Leste Aberto (Preto)';
  } else if (ms < T_FULL_ENCAP_START) {
    // 20/03/2019 .. Set/2019: Apenas Lado Norte revelado em Azul da Prússia
    baseExposed = [false, true, false, false];
    facePrussianBlue = [false, true, false, false];
    phaseLabel = '20/03–Set 2019: Apenas Lado Norte Revelado (Azul da Prússia)';
  } else if (ms < T_EAST_PERM_START) {
    // Set/2019 .. 01/09/2021: 0 lados (todos os 4 encapsulados)
    baseExposed = [false, false, false, false];
    facePrussianBlue = [false, true, false, false];
    phaseLabel = covidPause
      ? '2020: Pausa Lockdown Covid-19 (4 Lados Encapsulados)'
      : 'Set 2019–01/09/2021: 0 Lados Expostos (100% Encapsulados)';
  } else if (ms < T_GRADUAL_NS_START) {
    // 01/09/2021 .. 22/11/2021: Apenas Lado Leste definitivamente descoberto (Azul da Prússia)
    baseExposed = [false, false, true, false];
    facePrussianBlue = [true, true, true, false];
    phaseLabel = '01/09–22/11/2021: Lado Leste Aberto Definitivamente (Azul da Prússia)';
  } else if (ms < T_ALL_OPEN_START) {
    // 22/11/2021 .. 20/12/2021: Remoção gradual descobrindo Norte e Sul, restando apenas Oeste coberto
    const showSouth = ms >= T_GRADUAL_SOUTH_MID;
    baseExposed = [showSouth, true, true, false];
    facePrussianBlue = [true, true, true, false];
    phaseLabel = showSouth
      ? '06/12–20/12/2021: Leste, Norte e Sul Abertos (Só Oeste Coberto)'
      : '22/11–06/12/2021: Leste e Norte Abertos (Sul e Oeste Cobertos)';
  } else {
    // 20/12/2021 .. 13/11/2022 10:59:36: Todos os 4 lados Azul da Prússia visíveis permanentemente
    baseExposed = [true, true, true, true];
    facePrussianBlue = [true, true, true, true];
    phaseLabel =
      ms < T_SCAFFOLD_CLEAR
        ? '20/12/2021–03/2022: 4 Lados Azul da Prússia Visíveis (Retirada Andaimes)'
        : 'Primavera–13/11/2022: 4 Lados Restaurados Visíveis (Testes Pré-Retorno)';
  }

  // 3. Historical Bell/Chime Exceptions (unchanged bell schedule)
  let bellsMode: BigBenRenovationBellsMode = 'disconnected';
  let exceptionHours: number[] = [];
  let exceptionStrikesCount = 0;
  let exceptionLabel: string | null = null;
  let dialWindowsOpenForException = false;
  let electricalFault18Sep2022 = false;

  const isDay = (yy: number, mm: number, dd: number) => y === yy && m === mm && d === dd;
  const inNyeMidnightWindow = (nyeYear: number) =>
    (y === nyeYear && m === 12 && d === 31 && h >= 18) ||
    (y === nyeYear + 1 && m === 1 && d === 1 && h <= 2);

  if (ms >= T_XMAS_2017_START && ms <= T_XMAS_2017_END) {
    bellsMode = 'normal';
    dialWindowsOpenForException = true;
    exceptionLabel =
      '🎄 Virada 2017/2018 (23/12 00:32–04/01 11:23 · Big Ben + Westminster Chimes)';
  } else if (isDay(2017, 11, 11)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 11/11/2017 Dia do Armistício — 11h00 (11× Só Big Ben)';
  } else if (isDay(2017, 11, 12)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 12/11/2017 Domingo da Lembrança — 11h00 (11× Só Big Ben)';
  } else if (isDay(2018, 11, 11)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 11/11/2018 Centenário Armistício — 11h00 (11× Só Big Ben)';
  } else if (ms >= T_NY_2018_2019_START && ms <= T_NY_2018_2019_END) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = ALL_24_HOURS;
    exceptionStrikesCount = 0;
    dialWindowsOpenForException = true;
    exceptionLabel =
      '🎆 Virada 2018/2019 (23/12 00:32–04/01 11:23 · Só Big Ben Funcionando)';
  } else if (isDay(2019, 11, 10)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 10/11/2019 Domingo da Lembrança — 11h00 (11× Só Big Ben)';
  } else if (isDay(2019, 11, 11)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 11/11/2019 Dia do Armistício — 11h00 (11× Só Big Ben)';
  } else if (ms >= T_NY_2019_2020_START && ms <= T_NY_2019_2020_END) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = ALL_24_HOURS;
    exceptionStrikesCount = 0;
    dialWindowsOpenForException = true;
    exceptionLabel =
      '🎆 Virada 2019/2020 (23/12 00:32–04/01 11:23 · Só Big Ben Funcionando)';
  } else if (isDay(2020, 11, 8)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 08/11/2020 Domingo da Lembrança — 11h00 (11× Só Big Ben)';
  } else if (isDay(2020, 11, 11)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 11/11/2020 Dia do Armistício — 11h00 (11× Só Big Ben)';
  } else if (ms >= T_NY_2020_2021_START && ms <= T_NY_2020_2021_END) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = ALL_24_HOURS;
    exceptionStrikesCount = 0;
    dialWindowsOpenForException = true;
    exceptionLabel =
      '🎆 Virada 2020/2021 (23/12 00:32–04/01 11:23 · Só Big Ben Funcionando)';
  } else if (isDay(2021, 11, 11)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 11/11/2021 Dia do Armistício — 11h00 (11× Só Big Ben)';
  } else if (isDay(2021, 11, 14)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    dialWindowsOpenForException = true;
    exceptionLabel = '🌺 14/11/2021 Domingo da Lembrança — 11h00 (11× Só Big Ben)';
  } else if (ms >= T_NY_2021_2022_START && ms <= T_NY_2021_2022_END) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = ALL_24_HOURS;
    exceptionStrikesCount = 0;
    dialWindowsOpenForException = true;
    exceptionLabel =
      '🎆 Virada 2021/2022 (23/12 00:32–04/01 11:23 · Só Big Ben Funcionando)';
  } else if (y === 2022 && m === 9 && d === 18 && h >= 19 && h <= 20) {
    bellsMode = 'disconnected';
    electricalFault18Sep2022 = true;
    exceptionLabel = '⚡ 18/09/2022 20h00 — Falha Elétrica (Sino Não Tocou)';
  } else if (
    y === 2022 &&
    m === 9 &&
    d === 19 &&
    ((h === 12 && min >= 14) || (h === 13 && min <= 51))
  ) {
    bellsMode = 'funeral_96_per_min';
    exceptionStrikesCount = 96;
    exceptionLabel = '👑 19/09/2022 Funeral Rainha Elizabeth II — 96 Badaladas (1/min · 12h15–13h50)';
  } else if (isDay(2022, 11, 11)) {
    bellsMode = 'big_ben_only_exception';
    exceptionHours = [11];
    exceptionStrikesCount = 11;
    exceptionLabel = '🔔 11/11/2022 Pré-estreia Reconexão Oficial — 11h00 (11× Só Big Ben)';
  }

  // 4. Evaluate Historical Exception Overlay (-48h..+48h scaffolding, -3h..-2h30m hand readjustment, -30m stop)
  let in48hDialExceptionWindow = false;
  let inCoveredLightingExceptionWindow = false;
  let coveredFacesMode: BigBenHandsRenovationMode = 'parked_00_00';
  let coveredFacesFrozen = true;
  let coveredFacesCivilMs: number | null = 0;

  for (let i = 0; i < RENOVATION_EXCEPTION_INTERVALS.length; i++) {
    const ex = RENOVATION_EXCEPTION_INTERVALS[i];
    if (ms >= ex.startMs - HOURS_48_MS && ms <= ex.endMs + HOURS_48_MS) {
      in48hDialExceptionWindow = true;
      const stopAtMs = ex.isMultiDay ? ex.endMs : ex.endMs - MIN_30_MS;
      const restartStartMs = ex.startMs - HOURS_3_MS;
      const restartEndMs = ex.startMs - HOURS_2_5_MS;

      if (ms >= restartStartMs && ms < restartEndMs) {
        // -3h to -2h30m before exception: technicians readjust hands from 00:00 to target live dial time
        const u = (ms - restartStartMs) / (restartEndMs - restartStartMs);
        const targetClockIn12h = ((restartEndMs % (12 * 3_600_000)) + 12 * 3_600_000) % (12 * 3_600_000);
        coveredFacesMode = 'restarting_3h_2h30';
        coveredFacesFrozen = true;
        coveredFacesCivilMs = Math.round(u * targetClockIn12h);
      } else if (ms >= restartEndMs && ms <= stopAtMs) {
        // -2h30m before exception start until 30 min before exception end: LIVE!
        coveredFacesMode = 'live';
        coveredFacesFrozen = false;
        coveredFacesCivilMs = null;
      } else if (ms > stopAtMs) {
        // Last 30 min of exception until +48h re-cover: frozen immobile at stopAtMs
        coveredFacesMode = 'frozen_post_exception';
        coveredFacesFrozen = true;
        coveredFacesCivilMs = stopAtMs;
      } else {
        // -48h .. -3h: dial open, hands still fixed at 00:00
        coveredFacesMode = 'parked_00_00';
        coveredFacesFrozen = true;
        coveredFacesCivilMs = 0;
      }

      if (ms >= ex.startMs - HOURS_2_5_MS && ms <= ex.endMs) {
        inCoveredLightingExceptionWindow = true;
      }
      break;
    }
  }
  if (dialWindowsOpenForException) {
    inCoveredLightingExceptionWindow = true;
    in48hDialExceptionWindow = true;
  }

  // Per-face state: exposed faces keep running & stay lit; covered faces stay dark & 00:00 (unless in exception window)
  const dialScaffoldOpen: [boolean, boolean, boolean, boolean] = [...baseExposed] as [
    boolean,
    boolean,
    boolean,
    boolean,
  ];
  const faceLightsAllowed: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  const faceHandsMode: [
    BigBenHandsRenovationMode,
    BigBenHandsRenovationMode,
    BigBenHandsRenovationMode,
    BigBenHandsRenovationMode,
  ] = ['live', 'live', 'live', 'live'];
  const faceHandsFrozen: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  const faceHandsCivilMs: [number | null, number | null, number | null, number | null] = [
    null,
    null,
    null,
    null,
  ];

  for (let i = 0; i < 4; i++) {
    if (baseExposed[i]) {
      dialScaffoldOpen[i] = true;
      faceLightsAllowed[i] = true;
      faceHandsMode[i] = 'live';
      faceHandsFrozen[i] = false;
      faceHandsCivilMs[i] = null;
    } else if (in48hDialExceptionWindow) {
      dialScaffoldOpen[i] = true;
      faceLightsAllowed[i] = inCoveredLightingExceptionWindow;
      faceHandsMode[i] = coveredFacesMode;
      faceHandsFrozen[i] = coveredFacesFrozen;
      faceHandsCivilMs[i] = coveredFacesCivilMs;
    } else {
      dialScaffoldOpen[i] = false;
      faceLightsAllowed[i] = false;
      faceHandsMode[i] = 'parked_00_00';
      faceHandsFrozen[i] = true;
      faceHandsCivilMs[i] = 0;
    }
  }

  // 5. Dynamic Phase-Change Scaffolding Cover (-50m before historical phase transitions)
  let phaseTransitionCoveringActive = false;
  let phaseTransitionCoverFactor = 0;
  const phaseTransitionAffectedFaces: [boolean, boolean, boolean, boolean] = [
    false,
    false,
    false,
    false,
  ];
  let phaseTransitionLabel: string | null = null;

  for (let pi = 0; pi < RENOVATION_PHASE_TRANSITIONS.length; pi++) {
    const pt = RENOVATION_PHASE_TRANSITIONS[pi];
    if (ms >= pt.ms - MIN_50_MS && ms < pt.ms) {
      const secToPhase = (pt.ms - ms) / 1000; // 3000 -> 0
      const coverFactor = Math.max(0.06, Math.min(1, (3000 - secToPhase) / 600)); // 0.06 -> 1 over -50m..-40m
      const freezeMs = pt.ms - MIN_50_MS;
      for (let i = 0; i < 4; i++) {
        if (dialScaffoldOpen[i]) {
          phaseTransitionCoveringActive = true;
          phaseTransitionAffectedFaces[i] = true;
          dialScaffoldOpen[i] = false;
          faceLightsAllowed[i] = false;
          faceHandsMode[i] = 'phase_covering_50m';
          faceHandsFrozen[i] = true;
          faceHandsCivilMs[i] = freezeMs;
        }
      }
      if (phaseTransitionCoveringActive) {
        phaseTransitionCoverFactor = coverFactor;
        const minsLeft = Math.ceil(secToPhase / 60);
        phaseTransitionLabel = `🛠️ -${minsLeft}m Pré-Mudança de Fase (${pt.label}): Andaimes cobrindo mostradores`;
      }
      break;
    }
  }

  // 6. DST / Timezone Change Procedure during 2017–2022 Renovation:
  // Visible dials behave identically to non-renovation (-5m..-2m lights OFF & smooth hand adjustment),
  // EXCEPT at -2m..0s they freeze fixed at the first second (XX:XX:00) of the new schedule,
  // and at exact 0s (start of new schedule) they turn lights back ON and run together with civil time.
  let dstTransitionRenovationActive = false;
  const dstPanelCoverFactor = 0;
  const dstAffectedFaces: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  let dstLabelOverride: string | null = null;

  if (
    !phaseTransitionCoveringActive &&
    protocol &&
    protocol.deltaMinutes !== 0 &&
    protocol.secondsToTransition > 0 &&
    protocol.secondsToTransition <= 300
  ) {
    const secTo = protocol.secondsToTransition;
    const anyLiveExposedFace = dialScaffoldOpen.some((open, idx) => open && !faceHandsFrozen[idx]);
    if (anyLiveExposedFace) {
      dstTransitionRenovationActive = true;
      const newFirstSecCivilMs =
        Math.round((ms + secTo * 1000 + protocol.deltaMinutes * 60_000) / 1000) * 1000;
      const dNew = new Date(newFirstSecCivilMs);
      const newTimeStr = `${String(dNew.getUTCHours()).padStart(2, '0')}:${String(dNew.getUTCMinutes()).padStart(2, '0')}:${String(dNew.getUTCSeconds()).padStart(2, '0')}`;

      for (let i = 0; i < 4; i++) {
        if (!dialScaffoldOpen[i] || faceHandsFrozen[i]) continue;

        if (secTo > 120) {
          // -5m to -2m: identical to non-renovation (lights OFF, hands smoothly adjusting)
          faceLightsAllowed[i] = false;
          faceHandsMode[i] = 'dst_adjusting_5_2';
          faceHandsFrozen[i] = false;
          faceHandsCivilMs[i] = null;
          dstLabelOverride = `🌑 Mudança de Horário (-5m a -2m · Visíveis): Igual sem reforma · Luzes apagadas e reajustando`;
        } else {
          // -2m to 0s: frozen fixed on the first second of the new schedule; resumes together at 0s
          faceLightsAllowed[i] = false;
          faceHandsMode[i] = 'dst_waiting_2_0';
          faceHandsFrozen[i] = true;
          faceHandsCivilMs[i] = newFirstSecCivilMs;
          dstLabelOverride = `⏸️ Mudança de Horário (-2m a 0s · Reforma): Fixo em ${newTimeStr} (1º seg. novo horário) · Roda junto em 0s`;
        }
      }
    }
  }

  // Strict guarantee: ONLY uncovered/exposed faces can keep running or stay lit
  for (let i = 0; i < 4; i++) {
    if (!dialScaffoldOpen[i]) {
      faceLightsAllowed[i] = false;
      faceHandsFrozen[i] = true;
      if (faceHandsCivilMs[i] === null) {
        faceHandsCivilMs[i] = 0;
      }
    }
  }

  // Summary / Clock-room aggregate status (runs live whenever at least one face is live)
  const anyFaceLive = faceHandsFrozen.some((f) => !f);
  const towerLightsAllowed =
    !phaseTransitionCoveringActive &&
    !dstTransitionRenovationActive &&
    (faceLightsAllowed.some(Boolean) || scaffoldingProgress <= 0.005);
  const handsFrozen = !anyFaceLive;
  const firstPriorityFace =
    faceHandsFrozen.findIndex((f) => !f) !== -1
      ? faceHandsFrozen.findIndex((f) => !f)
      : faceHandsMode.findIndex((mode) => mode !== 'parked_00_00') !== -1
        ? faceHandsMode.findIndex((mode) => mode !== 'parked_00_00')
        : 0;
  const handsMode = faceHandsMode[firstPriorityFace];
  const handsFrozenCivilMs = faceHandsCivilMs[firstPriorityFace];

  let handsStatusLabel: string;
  if (phaseTransitionCoveringActive && phaseTransitionLabel) {
    handsStatusLabel = phaseTransitionLabel;
  } else if (dstLabelOverride) {
    handsStatusLabel = dstLabelOverride;
  } else if (anyFaceLive) {
    const exposedNames = ['Sul', 'Norte', 'Leste', 'Oeste']
      .filter((_, idx) => !faceHandsFrozen[idx])
      .join(', ');
    handsStatusLabel =
      coveredFacesMode === 'restarting_3h_2h30'
        ? `⚙️ Expostas (${exposedNames}) em Marcha · Cobertas em Reajuste (-3h a -2h30)`
        : `🕒 Em Marcha (${exposedNames})`;
  } else if (handsMode === 'restarting_3h_2h30') {
    handsStatusLabel = '🔧 -3h a -2h30 Pré-Exceção: Reajuste Manual dos Ponteiros';
  } else if (handsMode === 'frozen_post_exception') {
    handsStatusLabel = '⏸️ -30m Fim Exceção até +48h: Ponteiros 100% Imóveis';
  } else if (in48hDialExceptionWindow) {
    handsStatusLabel = '⏸️ Mostradores Abertos (-48h): Ponteiros Fixos em 00:00 (Ajuste -3h)';
  } else {
    handsStatusLabel = '🔒 4 Lados Encapsulados: Luzes 100% OFF & Ponteiros Fixos em 00:00';
  }

  if (in48hDialExceptionWindow && !exceptionLabel && scaffoldingProgress >= 0.62) {
    exceptionLabel =
      coveredFacesMode === 'restarting_3h_2h30'
        ? '🔧 -3h a -2h30 Pré-Exceção: Reajustando Ponteiros para Início em -2h30'
        : coveredFacesMode === 'frozen_post_exception'
          ? '⏸️ -30m Antes do Fim até +48h: Ponteiros Parados (Andaimes Retornam +48h)'
          : '🛠️ Janela -48h/+48h: Andaimes dos Mostradores Retirados';
  } else if (dstLabelOverride && !exceptionLabel) {
    exceptionLabel = dstLabelOverride;
  }

  return {
    renovationActive: true,
    scaffoldingProgress,
    dialScaffoldOpen,
    dialWindowsOpenForException: in48hDialExceptionWindow,
    towerLightsAllowed,
    faceLightsAllowed,
    handsMode,
    handsFrozen,
    handsFrozenCivilMs,
    handsStatusLabel,
    faceHandsMode,
    faceHandsFrozen,
    faceHandsCivilMs,
    phaseTransitionCoveringActive,
    phaseTransitionCoverFactor,
    phaseTransitionAffectedFaces,
    phaseTransitionLabel,
    dstTransitionRenovationActive,
    dstPanelCoverFactor,
    dstAffectedFaces,
    facePrussianBlue,
    bellsMode,
    exceptionHours,
    exceptionStrikesCount,
    exceptionLabel,
    phaseLabel,
    workersActive,
    covidPause,
    mechanismDismantled,
    electricTempMotorActive,
    damageInspectionActive,
    stGeorgeShieldsRestored,
    ledLightsActive,
    elevatorInstalled,
    electricalFault18Sep2022,
  };
}

// Telão Dos 4 Relógios (4 m × 2,25 m · 16:9) exact civil-local milestones
const T4_INSTALL_START = Date.UTC(2010, 11, 26, 3, 0, 0); // 26/12/2010 03:00:00 (1ª peça: rodas)
const T4_INSTALL_END = Date.UTC(2010, 11, 29, 2, 0, 0); // 29/12/2010 02:00:00 (liga na tomada do chão)
const T4_FHD_FIELD_START = Date.UTC(2012, 1, 9, 0, 0, 0); // 09/02/2012 00:00:00 (técnicos nas câmeras HD -> FHD)
const T4_FHD_OFFICIAL_START = Date.UTC(2012, 1, 13, 6, 0, 0); // 13/02/2012 06:00:00 (atualização oficial início)
const T4_FHD_OFFICIAL_END = Date.UTC(2012, 1, 13, 19, 0, 0); // 13/02/2012 19:00:00 (atualização oficial fim)
const T4_4K_START = Date.UTC(2014, 0, 9, 3, 0, 0); // 09/01/2014 03:00:00 (upgrade Super AMOLED 4K)
const T4_4K_END = Date.UTC(2014, 0, 12, 23, 0, 0); // 12/01/2014 23:00:00 (Super AMOLED 4K ativo)
const T4_REMOVED_START = Date.UTC(2017, 7, 21, 17, 0, 0); // 21/08/2017 17:00:00 (desligado, levado por elevador e guardado)
const T4_REINSTALL_START = Date.UTC(2021, 9, 31, 5, 0, 0); // 31/10/2021 05:00:00 (reinstalação fixa na parede no meio)
const T4_REINSTALL_END = Date.UTC(2021, 9, 31, 17, 0, 0); // 31/10/2021 17:00:00 (troca concluída + Dynamic AMOLED 2X 8K)

export function evaluateTelao4RelogiosState(localCivilDate: Date): Telao4RelogiosState {
  const ms = localCivilDate.getTime();
  const clamp = (v: number) => Math.max(0, Math.min(1, v));

  if (ms < T4_INSTALL_START) {
    return {
      visibleInRoom: false,
      storedInWarehouse: false,
      poweredOn: false,
      mountMode: 'not_installed',
      installProgress: 0,
      reinstallProgress: 0,
      resolutionTier: 'hd_720p',
      panelTechLabel: 'Não instalado (Pré-26/12/2010)',
      upgradePhase: 'none',
      upgradeProgress: 0,
      cameraUpgradedMask: [false, false, false, false],
      isSwappedToCenter: false,
      statusLabel: '⏳ Pré-instalação (chega em 26/12/2010 03:00)',
    };
  }

  if (ms < T4_INSTALL_END) {
    const p = clamp((ms - T4_INSTALL_START) / (T4_INSTALL_END - T4_INSTALL_START));
    const stageText =
      p < 0.25
        ? 'Rodas giratórias & base móvel instaladas'
        : p < 0.52
          ? 'Estrutura vertical móvel em montagem'
          : p < 0.80
            ? 'Painel AMOLED HD (4 m × 2,25 m) montado no suporte'
            : 'Ligando cabo na tomada improvisada do chão';
    return {
      visibleInRoom: true,
      storedInWarehouse: false,
      poweredOn: false,
      mountMode: 'mobile_installing',
      installProgress: p,
      reinstallProgress: 0,
      resolutionTier: 'hd_720p',
      panelTechLabel: 'AMOLED (HD 720p)',
      upgradePhase: 'none',
      upgradeProgress: 0,
      cameraUpgradedMask: [false, false, false, false],
      isSwappedToCenter: false,
      statusLabel: `🛠️ Instalação Móvel (${Math.round(p * 100)}%): ${stageText}`,
    };
  }

  if (ms < T4_REMOVED_START) {
    let resolutionTier: Telao4ResolutionTier = 'hd_720p';
    let panelTechLabel = 'AMOLED · HD 720p';
    let upgradePhase: Telao4RelogiosState['upgradePhase'] = 'none';
    let upgradeProgress = 0;
    let cameraUpgradedMask: [boolean, boolean, boolean, boolean] = [false, false, false, false];
    let statusLabel = '📺 Móvel c/ Rodas (Direita · Tomada Chão) · AMOLED HD';

    if (ms >= T4_FHD_FIELD_START && ms < T4_FHD_OFFICIAL_START) {
      const p = clamp((ms - T4_FHD_FIELD_START) / (T4_FHD_OFFICIAL_START - T4_FHD_FIELD_START));
      upgradePhase = 'hd_to_fhd_field';
      upgradeProgress = p;
      cameraUpgradedMask = [p >= 0.2, p >= 0.45, p >= 0.7, p >= 0.9];
      resolutionTier = 'hd_720p';
      panelTechLabel = 'AMOLED · HD → Full HD (Câmeras em campo)';
      statusLabel = `🔧 Técnicos nas 4 Câmeras: HD → Full HD (${Math.round(p * 100)}%)`;
    } else if (ms >= T4_FHD_OFFICIAL_START && ms < T4_FHD_OFFICIAL_END) {
      const p = clamp((ms - T4_FHD_OFFICIAL_START) / (T4_FHD_OFFICIAL_END - T4_FHD_OFFICIAL_START));
      upgradePhase = 'hd_to_fhd_official';
      upgradeProgress = p;
      cameraUpgradedMask = [true, true, true, true];
      resolutionTier = 'fhd_1080p';
      panelTechLabel = 'AMOLED · Atualização Oficial Full HD';
      statusLabel = `📡 Atualização Oficial Full HD (13/02 06h–19h · ${Math.round(p * 100)}%)`;
    } else if (ms >= T4_FHD_OFFICIAL_END && ms < T4_4K_START) {
      cameraUpgradedMask = [true, true, true, true];
      resolutionTier = 'fhd_1080p';
      panelTechLabel = 'AMOLED · Full HD 1080p';
      statusLabel = '📺 Móvel c/ Rodas (Direita · Tomada Chão) · AMOLED Full HD';
    } else if (ms >= T4_4K_START && ms < T4_4K_END) {
      const p = clamp((ms - T4_4K_START) / (T4_4K_END - T4_4K_START));
      upgradePhase = 'fhd_to_4k_super_amoled';
      upgradeProgress = p;
      cameraUpgradedMask = [true, true, true, true];
      resolutionTier = p >= 0.5 ? 'uhd_4k' : 'fhd_1080p';
      panelTechLabel = 'Upgrade → Super AMOLED 4K (Alta Densidade)';
      statusLabel = `⚡ Atualização Super AMOLED 4K (${Math.round(p * 100)}%)`;
    } else if (ms >= T4_4K_END) {
      cameraUpgradedMask = [true, true, true, true];
      resolutionTier = 'uhd_4k';
      panelTechLabel = 'Super AMOLED · 4K UHD (Alta Densidade)';
      statusLabel = '📺 Móvel c/ Rodas (Direita · Tomada Chão) · Super AMOLED 4K';
    }

    return {
      visibleInRoom: true,
      storedInWarehouse: false,
      poweredOn: true,
      mountMode: 'mobile_wheels_right',
      installProgress: 1,
      reinstallProgress: 0,
      resolutionTier,
      panelTechLabel,
      upgradePhase,
      upgradeProgress,
      cameraUpgradedMask,
      isSwappedToCenter: false,
      statusLabel,
    };
  }

  if (ms < T4_REINSTALL_START) {
    return {
      visibleInRoom: false,
      storedInWarehouse: true,
      poweredOn: false,
      mountMode: 'stored',
      installProgress: 1,
      reinstallProgress: 0,
      resolutionTier: 'uhd_4k',
      panelTechLabel: 'Desligado e Guardado (Reforma 2017–2021)',
      upgradePhase: 'none',
      upgradeProgress: 0,
      cameraUpgradedMask: [true, true, true, true],
      isSwappedToCenter: false,
      statusLabel: '📦 Desligado, levado por elevador e guardado (Reforma até 31/10/2021 05h)',
    };
  }

  if (ms < T4_REINSTALL_END) {
    const p = clamp((ms - T4_REINSTALL_START) / (T4_REINSTALL_END - T4_REINSTALL_START));
    return {
      visibleInRoom: true,
      storedInWarehouse: false,
      poweredOn: p >= 0.78,
      mountMode: 'wall_reinstalling_center',
      installProgress: 1,
      reinstallProgress: p,
      resolutionTier: 'uhd_8k',
      panelTechLabel: 'Dynamic AMOLED 2X · 8K (Adaptativo)',
      upgradePhase: 'reinstall_8k_2021',
      upgradeProgress: p,
      cameraUpgradedMask: [true, true, true, true],
      isSwappedToCenter: true,
      statusLabel: `🔩 Reinstalação Fixa no Centro + Troca com Telão 100″ (${Math.round(p * 100)}%)`,
    };
  }

  return {
    visibleInRoom: true,
    storedInWarehouse: false,
    poweredOn: true,
    mountMode: 'wall_fixed_center',
    installProgress: 1,
    reinstallProgress: 1,
    resolutionTier: 'uhd_8k',
    panelTechLabel: 'Dynamic AMOLED 2X · 8K (Adaptativo)',
    upgradePhase: 'none',
    upgradeProgress: 1,
    cameraUpgradedMask: [true, true, true, true],
    isSwappedToCenter: true,
    statusLabel: '🖥️ Fixo no Centro (Troca c/ 100″) · Dynamic AMOLED 2X 8K (Adaptativo)',
  };
}

/**
 * Configuração Especial de Ano Novo (válida para TODAS as viradas de ano):
 * Começa em 23/12 às 00:32 e fecha em 04/01 às 11:23.
 */
export function isBigBenNewYearSpecialWindow(internalClockMs: number): boolean {
  const d = new Date(internalClockMs);
  const m = d.getUTCMonth(); // 0 = Jan, 11 = Dez
  const day = d.getUTCDate();
  const secOfDay =
    d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds() + d.getUTCMilliseconds() / 1000;

  if (m === 11) {
    return day > 23 || (day === 23 && secOfDay >= 32 * 60);
  }
  if (m === 0) {
    return day < 4 || (day === 4 && secOfDay <= 11 * 3600 + 23 * 60);
  }
  return false;
}

/** Compute hammer deflection (0 = rim contact, 1 = drawn back) from deltaSecSinceStrike (negative = approaching, >=0 = post-strike) */
function evaluateHammerCurve(dt: number): number {
  if (dt < -0.95 || dt > 0.7) return 0.08; // poised slightly off bell rim
  if (dt < -0.09) {
    // Smooth draw-back over 0.86s before strike
    const u = (dt + 0.95) / 0.86;
    return 0.08 + 0.92 * (u * u * (3 - 2 * u));
  }
  if (dt < 0) {
    // Rapid forward snap onto bell lip
    const u = (dt + 0.09) / 0.09;
    return 1.0 - u;
  }
  if (dt < 0.28) {
    // Natural crisp rebound off vibrating bronze
    const u = dt / 0.28;
    return Math.sin(u * Math.PI) * 0.24;
  }
  return 0.08 * Math.min(1, (dt - 0.28) / 0.42);
}

export class BigBenChimeTracker {
  private lastInternalHourBucket = -1;
  private lastSecOfHour = -1;
  private lastTickPerfMs = 0;
  private bellStrikeAtPerfMs: [number, number, number, number, number] = [-1e9, -1e9, -1e9, -1e9, -1e9];
  private activePulls: [number, number, number, number, number] = [0.08, 0.08, 0.08, 0.08, 0.08];
  private vibrations: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  private scratchDate = new Date();

  public resetCursor() {
    this.lastInternalHourBucket = -1;
    this.lastSecOfHour = -1;
  }

  public triggerManualStrike(
    bellId: BigBenBellId,
    nowPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
  ) {
    this.bellStrikeAtPerfMs[bellId] = nowPerfMs;
    this.vibrations[bellId] = 1.0;
  }

  public evaluate(
    localCivilDate: Date,
    protocol: CivilClockTransitionProtocolState,
    nowPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now(),
    advanceCursor = true,
    newYearConfigMode: BigBenNewYearConfigMode = 'auto'
  ): BigBenMechanicalState {
    const dtPerf =
      advanceCursor && this.lastTickPerfMs > 0
        ? Math.min(0.2, Math.max(0, (nowPerfMs - this.lastTickPerfMs) / 1000))
        : 0.016;
    if (advanceCursor) {
      this.lastTickPerfMs = nowPerfMs;
    }

    const internalClockMs = localCivilDate.getTime() + protocol.internalAppliedShiftMinutes * 60_000;
    this.scratchDate.setTime(internalClockMs);

    const renovation = evaluateBigBenRenovationState(localCivilDate, protocol);
    const telao4 = evaluateTelao4RelogiosState(localCivilDate);

    const newYearSpecialActive =
      newYearConfigMode === 'forcar_ano_novo'
        ? true
        : newYearConfigMode === 'desativado'
          ? false
          : isBigBenNewYearSpecialWindow(internalClockMs);
    const q4LeadSeconds: 24 | 33 = newYearSpecialActive ? 33 : 24;
    const q4Start = newYearSpecialActive ? Q4_START_NEW_YEAR : Q4_START_STANDARD;
    const q4End = newYearSpecialActive ? Q4_END_NEW_YEAR : Q4_END_STANDARD;
    const q4Notes = newYearSpecialActive ? Q4_NOTES_NEW_YEAR : Q4_NOTES_STANDARD;

    const hh24 = this.scratchDate.getUTCHours();
    const hh12 = hh24 % 12 || 12;
    const mm = this.scratchDate.getUTCMinutes();
    const ss = this.scratchDate.getUTCSeconds() + this.scratchDate.getUTCMilliseconds() / 1000;
    const secOfHour = mm * 60 + ss;
    const hourBucket = Math.floor(internalClockMs / 3_600_000);

    const hhStr = String(hh24).padStart(2, '0');
    const mmStr = String(mm).padStart(2, '0');
    const ssStr = String(Math.floor(ss)).padStart(2, '0');
    const internalClockFormatted = `${hhStr}:${mmStr}:${ssStr}`;

    const newlyTriggered: BigBenStrikeEvent[] = [];
    const hammerPulls: [number, number, number, number, number] = [0.08, 0.08, 0.08, 0.08, 0.08];

    // Exponential decay on bell resonance vibrations
    if (advanceCursor) {
      for (let i = 0; i < 5; i++) {
        const rate = i === 4 ? 0.42 : 0.85;
        this.vibrations[i] = Math.max(0, this.vibrations[i] * Math.exp(-rate * dtPerf));
      }
    }

    const bellsDisconnected = renovation.bellsMode === 'disconnected';
    const active = protocol.internalSystemActive && !bellsDisconnected;
    let quarterTrainActive = false;
    let hourTrainActive = false;
    let quarterIndex: 1 | 2 | 3 | 4 | null = null;
    let hourStrikeNumber = 0;
    let hourStrikeTotal = hh12;

    let activeStatusLabel = !protocol.internalSystemActive
      ? protocol.internalStatusLabel
      : renovation.bellsMode === 'disconnected'
        ? renovation.electricalFault18Sep2022
          ? '⚡ Falha Elétrica 18/09/2022 20h00 (Sem Badaladas)'
          : `🚧 Reforma 2017–2022: Sinos Silenciados`
        : renovation.bellsMode === 'big_ben_only_exception'
          ? renovation.exceptionLabel ?? '🔔 Exceção Reforma: Só Big Ben'
          : renovation.bellsMode === 'funeral_96_per_min'
            ? renovation.exceptionLabel ?? '👑 Funeral Rainha Elizabeth II (96× · 1/min)'
            : newYearSpecialActive
              ? '🎄 Config. Ano Novo (-33s · 23/12 00:32–04/01 11:23)'
              : '⚙️ Em Marcha Normal (Hora Cheia -24s)';

    // Track continuous small forward progression within same or consecutive hour
    const prevBucket = this.lastInternalHourBucket;
    const prevSec = this.lastSecOfHour;
    const isForwardStep =
      prevBucket !== -1 &&
      ((hourBucket === prevBucket && secOfHour > prevSec && secOfHour - prevSec <= 45) ||
        (hourBucket === prevBucket + 1 && prevSec > 3550 && secOfHour < 45));

    if (active && renovation.bellsMode === 'normal') {
      // 1. Check Quarter Chimes (Q1 :15, Q2 :30, Q3 :45, Q4 :59:36 Padrão ou :59:27 Ano Novo)
      const quarterWindows: Array<{ q: 1 | 2 | 3 | 4; start: number; end: number; notes: ScheduledNote[] }> = [
        { q: 1, start: Q1_START, end: Q1_START + 5.0, notes: Q1_NOTES },
        { q: 2, start: Q2_START, end: Q2_START + 10.0, notes: Q2_NOTES },
        { q: 3, start: Q3_START, end: Q3_START + 15.0, notes: Q3_NOTES },
        { q: 4, start: q4Start, end: q4End, notes: q4Notes },
      ];

      for (const qw of quarterWindows) {
        if (secOfHour >= qw.start - 1.2 && secOfHour <= qw.end + 1.2) {
          if (secOfHour >= qw.start && secOfHour <= qw.end) {
            quarterTrainActive = true;
            quarterIndex = qw.q;
            activeStatusLabel =
              qw.q === 4
                ? newYearSpecialActive
                  ? '🎄 Westminster Ano Novo (-33s · 59:27–59:47)'
                  : '🎼 Westminster Hora Cheia (-24s · 59:36–59:56)'
                : qw.q === 1
                  ? '🔔 Westminster 1/4 (:15:00–:15:05 · 1 estrofe)'
                  : qw.q === 2
                    ? '🔔 Westminster 2/4 (:30:00–:30:10 · 2 estrofes)'
                    : '🔔 Westminster 3/4 (:45:00–:45:15 · 3 estrofes)';
          }

          for (const note of qw.notes) {
            const targetSec = qw.start + note.offsetSec;
            const dt = secOfHour - targetSec;
            const curve = evaluateHammerCurve(dt);
            if (curve > hammerPulls[note.bellId]) {
              hammerPulls[note.bellId] = curve;
            }

            if (advanceCursor && isForwardStep) {
              const adjustedPrev = hourBucket === prevBucket ? prevSec : prevSec - 3600;
              if (adjustedPrev < targetSec && secOfHour >= targetSec) {
                this.bellStrikeAtPerfMs[note.bellId] = nowPerfMs;
                this.vibrations[note.bellId] = 1.0;
                newlyTriggered.push({
                  bellId: note.bellId,
                  kind: 'quarter',
                  strikeIndex: note.strikeIndex,
                  totalStrikes: note.totalStrikes,
                  quarterIndex: qw.q,
                  durationSec: note.durationSec,
                });
              }
            }
          }
        }
      }

      // 2. Check Big Ben Hour Strikes (XX:00:00 every 4.0s for hh12 times)
      const totalDurationSec = (hh12 - 1) * 4.0;
      if (secOfHour <= totalDurationSec + 3.5 || secOfHour >= 3598.8) {
        for (let k = 0; k < hh12; k++) {
          const strikeSec = k * 4.0;
          const dt = secOfHour >= 3598.8 && k === 0 ? secOfHour - 3600 : secOfHour - strikeSec;
          const curve = evaluateHammerCurve(dt);
          if (curve > hammerPulls[4]) {
            hammerPulls[4] = curve;
          }

          if (secOfHour >= strikeSec - 0.1 && secOfHour <= totalDurationSec + 2.5) {
            hourTrainActive = true;
            if (secOfHour >= strikeSec) {
              hourStrikeNumber = k + 1;
            }
          }

          if (advanceCursor && isForwardStep) {
            const crossed =
              hourBucket === prevBucket
                ? prevSec < strikeSec && secOfHour >= strikeSec
                : prevSec - 3600 < strikeSec && secOfHour >= strikeSec;
            if (crossed) {
              this.bellStrikeAtPerfMs[4] = nowPerfMs;
              this.vibrations[4] = 1.0;
              newlyTriggered.push({
                bellId: 4,
                kind: 'hour',
                strikeIndex: k + 1,
                totalStrikes: hh12,
              });
            }
          }
        }

        if (hourTrainActive && hourStrikeNumber > 0) {
          activeStatusLabel = `🛎️ Big Ben Badalada ${hourStrikeNumber}/${hh12} (a cada 4s)`;
        }
      }
    } else if (active && renovation.bellsMode === 'big_ben_only_exception') {
      // Historical renovation exception: Big Ben ONLY (no Westminster Chimes), specific hours & strike counts
      const nextHh24 = (hh24 + 1) % 24;
      const strikeCurrHour = renovation.exceptionHours.includes(hh24);
      const strikeNextHour = renovation.exceptionHours.includes(nextHh24);
      const targetStrikes = renovation.exceptionStrikesCount || hh12;
      hourStrikeTotal = targetStrikes;
      const totalDurationSec = (targetStrikes - 1) * 4.0;

      if (
        (strikeCurrHour && secOfHour <= totalDurationSec + 3.5) ||
        (strikeNextHour && secOfHour >= 3598.8)
      ) {
        for (let k = 0; k < targetStrikes; k++) {
          const strikeSec = k * 4.0;
          if (k === 0 && strikeNextHour && secOfHour >= 3598.8) {
            const dtPre = secOfHour - 3600;
            const curvePre = evaluateHammerCurve(dtPre);
            if (curvePre > hammerPulls[4]) hammerPulls[4] = curvePre;
          }
          if (!strikeCurrHour) continue;

          const dt = secOfHour - strikeSec;
          const curve = evaluateHammerCurve(dt);
          if (curve > hammerPulls[4]) hammerPulls[4] = curve;

          if (secOfHour >= strikeSec - 0.1 && secOfHour <= totalDurationSec + 2.5) {
            hourTrainActive = true;
            if (secOfHour >= strikeSec) {
              hourStrikeNumber = k + 1;
            }
          }

          if (advanceCursor && isForwardStep) {
            const crossed =
              hourBucket === prevBucket
                ? prevSec < strikeSec && secOfHour >= strikeSec
                : prevSec - 3600 < strikeSec && secOfHour >= strikeSec;
            if (crossed) {
              this.bellStrikeAtPerfMs[4] = nowPerfMs;
              this.vibrations[4] = 1.0;
              newlyTriggered.push({
                bellId: 4,
                kind: 'hour',
                strikeIndex: k + 1,
                totalStrikes: targetStrikes,
              });
            }
          }
        }
        if (hourTrainActive && hourStrikeNumber > 0) {
          activeStatusLabel = `🛎️ Exceção Big Ben ${hourStrikeNumber}/${targetStrikes} (Sem Westminster)`;
        }
      }
    } else if (active && renovation.bellsMode === 'funeral_96_per_min') {
      // Queen Elizabeth II State Funeral (19/09/2022 12:15..13:50 inclusive): 96 strikes, 1 strike/minute at :00s
      hourStrikeTotal = 96;
      const absMinOfDay = hh24 * 60 + mm;
      const startMin = 12 * 60 + 15; // 735
      const endMin = 13 * 60 + 50; // 830
      const minuteIdx = absMinOfDay - startMin; // 0..95 inside window, -1 at 12:14

      if (minuteIdx >= -1 && minuteIdx <= 95) {
        // Draw back right before next minute (:59s) if next minute is in 0..95
        if (minuteIdx + 1 >= 0 && minuteIdx + 1 <= 95 && ss >= 58.9) {
          const curvePre = evaluateHammerCurve(ss - 60);
          if (curvePre > hammerPulls[4]) hammerPulls[4] = curvePre;
        }
        if (minuteIdx >= 0 && minuteIdx <= 95) {
          hourTrainActive = true;
          hourStrikeNumber = minuteIdx + 1;
          if (ss <= 1.2) {
            const curvePost = evaluateHammerCurve(ss);
            if (curvePost > hammerPulls[4]) hammerPulls[4] = curvePost;
          }
          if (advanceCursor && isForwardStep) {
            const strikeSec = mm * 60;
            const crossed =
              hourBucket === prevBucket
                ? prevSec < strikeSec && secOfHour >= strikeSec
                : prevSec - 3600 < strikeSec && secOfHour >= strikeSec;
            if (crossed) {
              this.bellStrikeAtPerfMs[4] = nowPerfMs;
              this.vibrations[4] = 1.0;
              newlyTriggered.push({
                bellId: 4,
                kind: 'hour',
                strikeIndex: minuteIdx + 1,
                totalStrikes: 96,
              });
            }
          }
          activeStatusLabel = `👑 Funeral Rainha Elizabeth II — Badalada ${hourStrikeNumber}/96 (1/min)`;
        }
      }
      void endMin;
    }

    // Apply recent manual/triggered strike recoil if stronger than timeline curve
    for (let i = 0; i < 5; i++) {
      const elapsedSinceStrike = (nowPerfMs - this.bellStrikeAtPerfMs[i]) / 1000;
      if (elapsedSinceStrike >= 0 && elapsedSinceStrike < 0.35) {
        const rebound = Math.sin((elapsedSinceStrike / 0.35) * Math.PI) * 0.28;
        if (rebound > hammerPulls[i]) hammerPulls[i] = rebound;
      }
      if (advanceCursor) {
        this.activePulls[i] += (hammerPulls[i] - this.activePulls[i]) * Math.min(1, dtPerf * 24);
      }
    }

    if (advanceCursor) {
      this.lastInternalHourBucket = hourBucket;
      this.lastSecOfHour = secOfHour;
    }

    // Upcoming full-hour strike always evaluated in the active/adapted (new) civil schedule
    let nextHourRefMs = internalClockMs;
    if (
      protocol.secondsToTransition > 0 &&
      protocol.secondsToTransition < 3600 &&
      protocol.deltaMinutes !== 0 &&
      protocol.internalAdaptationProgress < 1
    ) {
      const remMsToNextFullHour = (3600 - secOfHour) * 1000;
      if (remMsToNextFullHour >= protocol.secondsToTransition * 1000) {
        nextHourRefMs =
          localCivilDate.getTime() +
          protocol.deltaMinutes * 60_000 +
          protocol.secondsToTransition * 1000;
      }
    }
    const nextHourBucketMs =
      secOfHour < 0.05 && hourTrainActive
        ? Math.floor(nextHourRefMs / 3_600_000) * 3_600_000
        : (Math.floor(nextHourRefMs / 3_600_000) + 1) * 3_600_000;
    this.scratchDate.setTime(nextHourBucketMs);
    const nextHh24 = this.scratchDate.getUTCHours();
    const nextFullHourStrikes =
      renovation.bellsMode === 'big_ben_only_exception' && renovation.exceptionStrikesCount > 0
        ? renovation.exceptionStrikesCount
        : nextHh24 % 12 || 12;
    const nextFullHourFormatted =
      renovation.bellsMode === 'disconnected'
        ? 'Silenciado'
        : `${String(nextHh24).padStart(2, '0')}:00`;

    // 4-second full pendulum period (2s left-to-right beat, 2s right-to-left beat)
    const pendulumAngleRad =
      renovation.mechanismDismantled || renovation.handsFrozen
        ? 0
        : 0.056 * Math.sin((internalClockMs / 1000) * (Math.PI * 0.5));

    return {
      internalClockMs,
      internalClockFormatted,
      internalHour12: hh12,
      secOfHour,
      internalSystemActive: active,
      internalMaintenanceOff: protocol.internalMaintenanceOff,
      quarterTrainActive,
      hourTrainActive,
      goingTrainActive: !renovation.mechanismDismantled && !renovation.handsFrozen,
      quarterIndex,
      hourStrikeNumber,
      hourStrikeTotal,
      nextFullHourFormatted,
      nextFullHourStrikes,
      activeStatusLabel,
      newYearSpecialActive,
      q4LeadSeconds,
      hammerPulls: [
        this.activePulls[0],
        this.activePulls[1],
        this.activePulls[2],
        this.activePulls[3],
        this.activePulls[4],
      ],
      bellVibrations: [
        this.vibrations[0],
        this.vibrations[1],
        this.vibrations[2],
        this.vibrations[3],
        this.vibrations[4],
      ],
      pendulumAngleRad,
      newlyTriggered,
      renovation,
      telao4,
    };
  }
}
