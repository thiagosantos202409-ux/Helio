import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import {
  SolarCalculationResult,
  SolarInputParameters,
  SolarUpdateOptions,
} from '../types/solar';
import {
  calculateSolarPosition,
  getHistoricalTimezoneOffset,
} from '../engine/solarEngine';
import {
  AlternativeLeapCalendarConfig,
  findScheduledLeapEventForUtcMs,
  parseDDMMYYYYToUtcLeapMs,
} from '../services/leapSecondService';

export interface LeapSecondDelayVerifierProps {
  solarParams: SolarInputParameters;
  solarResults: SolarCalculationResult;
  alternativeLeapCalendar: AlternativeLeapCalendarConfig;
  onChangeAlternativeLeapCalendar?: React.Dispatch<React.SetStateAction<AlternativeLeapCalendarConfig>>;
  onUpdateParams: (newParams: Partial<SolarInputParameters>, options?: SolarUpdateOptions) => void;
  onEnsurePlaying?: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

type StageId = 's58' | 's59' | 's60' | 's00' | 's01';

interface StageMeta {
  id: StageId;
  utcSecondLabel: string;
  shortTitle: string;
  roleLabel: string;
  civilDeltaFrom59Sec: number;
  solarDeltaFrom59Sec: number;
  expectedShiftMs: number;
  isLeap60: boolean;
}

const TRANSITION_STAGES: StageMeta[] = [
  {
    id: 's58',
    utcSecondLabel: '23:59:58',
    shortTitle: 'Pré-transição',
    roleLabel: 'Segundo civil normal anterior',
    civilDeltaFrom59Sec: -1,
    solarDeltaFrom59Sec: -1,
    expectedShiftMs: 0,
    isLeap60: false,
  },
  {
    id: 's59',
    utcSecondLabel: '23:59:59',
    shortTitle: 'Pré-bissexto',
    roleLabel: 'Último segundo antes do atraso +1s',
    civilDeltaFrom59Sec: 0,
    solarDeltaFrom59Sec: 0,
    expectedShiftMs: 0,
    isLeap60: false,
  },
  {
    id: 's60',
    utcSecondLabel: '23:59:60',
    shortTitle: 'Segundo Bissexto (+1s)',
    roleLabel: 'Atraso civil intercalar (Hora Solar segue +1s)',
    civilDeltaFrom59Sec: 0, // Civil wall clock stays on minute 23:59 with second :60
    solarDeltaFrom59Sec: 1,
    expectedShiftMs: 0,
    isLeap60: true,
  },
  {
    id: 's00',
    utcSecondLabel: '00:00:00',
    shortTitle: 'Virada de Dia',
    roleLabel: 'Primeiro segundo pós-bissexto (+2s solares vs 23:59:59)',
    civilDeltaFrom59Sec: 1,
    solarDeltaFrom59Sec: 2,
    expectedShiftMs: 1000,
    isLeap60: false,
  },
  {
    id: 's01',
    utcSecondLabel: '00:00:01',
    shortTitle: 'Sequência Contínua',
    roleLabel: 'Segundo seguinte mantendo sincronismo +1s',
    civilDeltaFrom59Sec: 2,
    solarDeltaFrom59Sec: 3,
    expectedShiftMs: 1000,
    isLeap60: false,
  },
];

interface FocusZoneDefinition {
  id: string;
  label: string;
  shortName: string;
  lat: number;
  lon: number;
  timeZoneId: string;
  fixedOffset?: number;
  isCurrent?: boolean;
  isCanonical?: boolean;
}

const REFERENCE_WORLD_ZONES: FocusZoneDefinition[] = [
  {
    id: 'utc0',
    label: 'UTC+0 · Meridiano de Referência (Greenwich)',
    shortName: 'UTC+0 (Ref.)',
    lat: 51.4769,
    lon: 0,
    timeZoneId: 'UTC',
    fixedOffset: 0,
  },
  {
    id: 'london',
    label: 'Reino Unido · Londres',
    shortName: 'Londres',
    lat: 51.5074,
    lon: -0.1276,
    timeZoneId: 'Europe/London',
  },
  {
    id: 'brasilia',
    label: 'Brasil · Brasília',
    shortName: 'Brasília',
    lat: -15.7939,
    lon: -47.8828,
    timeZoneId: 'America/Sao_Paulo',
  },
  {
    id: 'newyork',
    label: 'EUA · Nova York',
    shortName: 'Nova York',
    lat: 40.7128,
    lon: -74.006,
    timeZoneId: 'America/New_York',
  },
  {
    id: 'paris',
    label: 'França · Paris',
    shortName: 'Paris',
    lat: 48.8566,
    lon: 2.3522,
    timeZoneId: 'Europe/Paris',
  },
  {
    id: 'india',
    label: 'Índia · Nova Déli (IST)',
    shortName: 'Índia (IST)',
    lat: 28.6139,
    lon: 77.209,
    timeZoneId: 'Asia/Kolkata',
  },
  {
    id: 'tokyo',
    label: 'Japão · Tóquio',
    shortName: 'Tóquio',
    lat: 35.6762,
    lon: 139.6503,
    timeZoneId: 'Asia/Tokyo',
  },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function pad3(n: number): string {
  return String(Math.max(0, Math.min(999, Math.round(n)))).padStart(3, '0');
}

function formatOffsetLabel(offsetHours: number): string {
  const sign = offsetHours >= 0 ? '+' : '-';
  const abs = Math.abs(offsetHours);
  const hrs = Math.floor(abs);
  const mins = Math.round((abs - hrs) * 60);
  if (mins === 0) return `UTC${sign}${hrs}`;
  return `UTC${sign}${hrs}:${pad2(mins)}`;
}

function parseHmsToSec(hms: string): number {
  const m = hms.match(/^(\d{2}):(\d{2}):(\d{2})/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function diffSolarSeconds(fromHms: string, toHms: string): number {
  const a = parseHmsToSec(fromHms);
  const b = parseHmsToSec(toHms);
  let d = b - a;
  if (d < -43200) d += 86400;
  if (d > 43200) d -= 86400;
  return d;
}

function formatCivilWithOffset(
  utcBaseMs: number,
  offsetHours: number,
  isLeap60: boolean
): { dateStr: string; hms: string } {
  const localMs = utcBaseMs + offsetHours * 3600000;
  const d = new Date(localMs);
  const dateStr = `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  const hms = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${
    isLeap60 ? '60' : pad2(d.getUTCSeconds())
  }`;
  return { dateStr, hms };
}

export const LeapSecondDelayVerifier: React.FC<LeapSecondDelayVerifierProps> = ({
  solarParams,
  solarResults,
  alternativeLeapCalendar,
  onChangeAlternativeLeapCalendar,
  onUpdateParams,
  onEnsurePlaying,
  isPlaying,
  onTogglePlay,
}) => {
  const [dateSource, setDateSource] = useState<'sim_day' | 'hist_2016' | 'custom'>('hist_2016');
  const [customDateInput, setCustomDateInput] = useState<string>('31/12/2016');
  const [focusZoneId, setFocusZoneId] = useState<string>('current');
  const [selectedStageId, setSelectedStageId] = useState<StageId>('s60');
  const [subMs, setSubMs] = useState<number>(250);
  const [syncWithSim, setSyncWithSim] = useState<boolean>(false);
  const [matrixDetailMode, setMatrixDetailMode] = useState<'solar_civil' | 'delta_subsolar'>('solar_civil');

  const simUtcDateStr = useMemo(() => {
    const d = solarParams.referenceDate;
    return `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  }, [solarParams.referenceDate]);

  // Base 23:59:59.000 UTC timestamp for the inspected transition day
  const inspectedT59UtcMs = useMemo(() => {
    if (dateSource === 'hist_2016') {
      return Date.UTC(2016, 11, 31, 23, 59, 59, 0);
    }
    if (dateSource === 'custom') {
      const parsed = parseDDMMYYYYToUtcLeapMs(customDateInput);
      if (parsed !== null) return parsed;
    }
    const d = solarParams.referenceDate;
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 0);
  }, [dateSource, customDateInput, solarParams.referenceDate]);

  const scheduledEventOnInspectedDay = useMemo(
    () => findScheduledLeapEventForUtcMs(inspectedT59UtcMs, alternativeLeapCalendar),
    [inspectedT59UtcMs, alternativeLeapCalendar]
  );

  const customDateValid = useMemo(() => {
    if (dateSource !== 'custom') return true;
    return parseDDMMYYYYToUtcLeapMs(customDateInput) !== null;
  }, [dateSource, customDateInput]);

  const inspectedDateLabel = useMemo(() => {
    const d = new Date(inspectedT59UtcMs);
    return `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  }, [inspectedT59UtcMs]);

  // Canonical longitude for the chosen date where 23:59:59.000 UTC => 00:02:03.005 Local Solar Time
  const canonicalExampleInfo = useMemo(() => {
    const probe = calculateSolarPosition({
      ...solarParams,
      referenceDate: new Date(inspectedT59UtcMs),
      latitude: 0,
      longitude: 0,
      civilTimezoneOffset: 0,
      timezoneSystemMode: 'noaa_official',
      autoHistoricalTimezone: false,
      leapSecondDwellMs: 0,
      solarLeapShiftMs: 0,
    });
    const canonicalLon = Number(
      ((2 + 4.005 / 60 - probe.equationOfTimeMinutes) / 4).toFixed(5)
    );
    return {
      lon: canonicalLon,
      eot: probe.equationOfTimeMinutes,
    };
  }, [inspectedT59UtcMs, solarParams]);

  const currentZoneOffsetHours = useMemo(() => {
    if (solarParams.timezoneSystemMode === 'noaa_official' && solarParams.autoHistoricalTimezone && solarParams.timeZoneId) {
      return getHistoricalTimezoneOffset(solarParams.timeZoneId, new Date(inspectedT59UtcMs)).offsetHours;
    }
    return solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;
  }, [
    solarParams.timezoneSystemMode,
    solarParams.autoHistoricalTimezone,
    solarParams.timeZoneId,
    solarParams.civilTimezoneOffset,
    solarResults.historicalTimezoneInfo?.offsetHours,
    inspectedT59UtcMs,
  ]);

  const allFocusOptions: FocusZoneDefinition[] = useMemo(() => {
    const curOpt: FocusZoneDefinition = {
      id: 'current',
      label: `Localização Atual (${solarParams.latitude.toFixed(2)}°, ${solarParams.longitude.toFixed(2)}° · ${formatOffsetLabel(currentZoneOffsetHours)})`,
      shortName: 'Local Atual',
      lat: solarParams.latitude,
      lon: solarParams.longitude,
      timeZoneId: solarParams.timeZoneId || 'UTC',
      fixedOffset: currentZoneOffsetHours,
      isCurrent: true,
    };
    const canonOpt: FocusZoneDefinition = {
      id: 'canonical_000203',
      label: `Exemplo Canônico 00:02:03 Solar em 23:59:59 UTC (Lon ${canonicalExampleInfo.lon >= 0 ? '+' : ''}${canonicalExampleInfo.lon.toFixed(3)}° · UTC+0)`,
      shortName: 'Exemplo 00:02:03',
      lat: 0,
      lon: canonicalExampleInfo.lon,
      timeZoneId: 'UTC',
      fixedOffset: 0,
      isCanonical: true,
    };
    return [curOpt, canonOpt, ...REFERENCE_WORLD_ZONES];
  }, [solarParams.latitude, solarParams.longitude, solarParams.timeZoneId, currentZoneOffsetHours, canonicalExampleInfo.lon]);

  const activeFocusZone = useMemo(
    () => allFocusOptions.find((z) => z.id === focusZoneId) || allFocusOptions[0],
    [allFocusOptions, focusZoneId]
  );

  const resolveZoneOffsetForDate = (zone: FocusZoneDefinition, tMs: number): { offsetHours: number; abbrev: string } => {
    if (zone.fixedOffset !== undefined) {
      return { offsetHours: zone.fixedOffset, abbrev: formatOffsetLabel(zone.fixedOffset) };
    }
    const hist = getHistoricalTimezoneOffset(zone.timeZoneId, new Date(tMs));
    return { offsetHours: hist.offsetHours, abbrev: hist.timezoneAbbrev };
  };

  const evaluateZoneAtStage = (zone: FocusZoneDefinition, stage: StageMeta, msInsideSec: number) => {
    const resolvedOffset = resolveZoneOffsetForDate(zone, inspectedT59UtcMs);
    const refUtcMs =
      stage.id === 's60'
        ? inspectedT59UtcMs + 999
        : inspectedT59UtcMs + stage.civilDeltaFrom59Sec * 1000 + msInsideSec;
    const dwellMs = stage.id === 's60' ? Math.max(1, msInsideSec) : 0;
    const shiftMs = stage.expectedShiftMs;

    const evalParams: SolarInputParameters = zone.isCurrent
      ? {
          ...solarParams,
          referenceDate: new Date(refUtcMs),
          leapSecondDwellMs: dwellMs,
          solarLeapShiftMs: shiftMs,
        }
      : {
          ...solarParams,
          referenceDate: new Date(refUtcMs),
          latitude: zone.lat,
          longitude: zone.lon,
          civilTimezoneOffset: resolvedOffset.offsetHours,
          timezoneSystemMode: 'noaa_official',
          autoHistoricalTimezone: false,
          leapSecondDwellMs: dwellMs,
          solarLeapShiftMs: shiftMs,
        };

    const res = calculateSolarPosition(evalParams);
    const utcCivilBaseMs =
      stage.id === 's60'
        ? inspectedT59UtcMs + msInsideSec
        : inspectedT59UtcMs + stage.civilDeltaFrom59Sec * 1000 + msInsideSec;
    const utcCivil = formatCivilWithOffset(utcCivilBaseMs, 0, stage.isLeap60);
    const localCivil = formatCivilWithOffset(utcCivilBaseMs, resolvedOffset.offsetHours, stage.isLeap60);

    return {
      stage,
      res,
      offsetHours: resolvedOffset.offsetHours,
      offsetTag: formatOffsetLabel(resolvedOffset.offsetHours),
      abbrev: resolvedOffset.abbrev,
      utcCivilDate: utcCivil.dateStr,
      utcCivilHms: utcCivil.hms,
      localCivilDate: localCivil.dateStr,
      localCivilHms: localCivil.hms,
      shiftSec: Math.round(shiftMs / 1000),
      msInsideSec,
    };
  };

  // Evaluate all 5 stages for the focused zone
  const focusedStages = useMemo(() => {
    const list = TRANSITION_STAGES.map((st) => evaluateZoneAtStage(activeFocusZone, st, subMs));
    return list.map((item, idx) => {
      const prev = idx > 0 ? list[idx - 1] : null;
      const deltaSolarLstSec = prev ? diffSolarSeconds(prev.res.lstLocalFormatted, item.res.lstLocalFormatted) : 0;
      const deltaSolarTstSec = prev ? diffSolarSeconds(prev.res.tstUtcFormatted, item.res.tstUtcFormatted) : 0;
      const deltaSubsolarLonDeg = prev
        ? Number((((item.res.subsolarLongitude - prev.res.subsolarLongitude + 540) % 360) - 180).toFixed(5))
        : 0;
      return {
        ...item,
        deltaSolarLstSec,
        deltaSolarTstSec,
        deltaSubsolarLonDeg,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFocusZone, inspectedT59UtcMs, subMs, solarParams]);

  const coreTransitionThree = useMemo(
    () => focusedStages.filter((s) => s.stage.id === 's59' || s.stage.id === 's60' || s.stage.id === 's00'),
    [focusedStages]
  );

  const selectedStageEval = useMemo(
    () => focusedStages.find((s) => s.stage.id === selectedStageId) || focusedStages[2],
    [focusedStages, selectedStageId]
  );

  // Integrity verification checks across 23:59:59 -> 23:59:60 -> 00:00:00
  const integrityAudit = useMemo(() => {
    const s59 = coreTransitionThree[0];
    const s60 = coreTransitionThree[1];
    const s00 = coreTransitionThree[2];
    const step1Delta = diffSolarSeconds(s59.res.lstLocalFormatted, s60.res.lstLocalFormatted);
    const step2Delta = diffSolarSeconds(s60.res.lstLocalFormatted, s00.res.lstLocalFormatted);
    const totalDelta = diffSolarSeconds(s59.res.lstLocalFormatted, s00.res.lstLocalFormatted);
    const offsetConstant =
      s59.offsetHours === s60.offsetHours && s60.offsetHours === s00.offsetHours;
    return {
      step1Delta,
      step2Delta,
      totalDelta,
      offsetConstant,
      allPassed: step1Delta === 1 && step2Delta === 1 && totalDelta === 2 && offsetConstant,
    };
  }, [coreTransitionThree]);

  // Multi-timezone matrix for 23:59:59 -> 23:59:60 -> 00:00:00
  const multiZoneMatrix = useMemo(() => {
    const stage59 = TRANSITION_STAGES[1];
    const stage60 = TRANSITION_STAGES[2];
    const stage00 = TRANSITION_STAGES[3];
    return allFocusOptions.map((zone) => {
      const e59 = evaluateZoneAtStage(zone, stage59, subMs);
      const e60 = evaluateZoneAtStage(zone, stage60, subMs);
      const e00 = evaluateZoneAtStage(zone, stage00, subMs);
      const d1 = diffSolarSeconds(e59.res.lstLocalFormatted, e60.res.lstLocalFormatted);
      const d2 = diffSolarSeconds(e60.res.lstLocalFormatted, e00.res.lstLocalFormatted);
      return {
        zone,
        e59,
        e60,
        e00,
        d1,
        d2,
        isSynchronized: d1 === 1 && d2 === 1 && e59.offsetHours === e60.offsetHours && e60.offsetHours === e00.offsetHours,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allFocusOptions, inspectedT59UtcMs, subMs, solarParams]);

  const applyStageToLiveSimulation = (
    stageId: StageId,
    msVal: number,
    alsoApplyFocusCoords = false
  ) => {
    const st = TRANSITION_STAGES.find((x) => x.id === stageId) || TRANSITION_STAGES[2];
    const refUtcMs =
      st.id === 's60'
        ? inspectedT59UtcMs + 999
        : inspectedT59UtcMs + st.civilDeltaFrom59Sec * 1000 + msVal;
    const dwellMs = st.id === 's60' ? Math.max(1, msVal) : 0;

    // Ensure UTC 23:59:60 rule is active so live 3D simulation & clock show :60 accurately
    onChangeAlternativeLeapCalendar?.((prev) => ({
      ...prev,
      utc235960TestEnabled: true,
    }));

    const patch: Partial<SolarInputParameters> = {
      referenceDate: new Date(refUtcMs),
      leapSecondDwellMs: dwellMs,
      leapHourDwellMs: 0,
      solarLeapShiftMs: st.expectedShiftMs,
    };

    if (alsoApplyFocusCoords && !activeFocusZone.isCurrent) {
      patch.latitude = activeFocusZone.lat;
      patch.longitude = activeFocusZone.lon;
      if (activeFocusZone.fixedOffset !== undefined) {
        patch.timezoneSystemMode = 'noaa_official';
        patch.autoHistoricalTimezone = false;
        patch.civilTimezoneOffset = activeFocusZone.fixedOffset;
      } else {
        patch.timezoneSystemMode = 'noaa_official';
        patch.autoHistoricalTimezone = true;
        patch.timeZoneId = activeFocusZone.timeZoneId;
      }
    }

    onUpdateParams(patch);
  };

  const handleSelectStage = (stageId: StageId) => {
    setSelectedStageId(stageId);
    if (syncWithSim) {
      applyStageToLiveSimulation(stageId, subMs, false);
    }
  };

  const handleStepStage = (dir: -1 | 1) => {
    const idx = TRANSITION_STAGES.findIndex((s) => s.id === selectedStageId);
    const nextIdx = Math.max(0, Math.min(TRANSITION_STAGES.length - 1, idx + dir));
    const nextId = TRANSITION_STAGES[nextIdx].id;
    setSelectedStageId(nextId);
    if (syncWithSim) {
      applyStageToLiveSimulation(nextId, subMs, false);
    }
  };

  const handleSubMsChange = (val: number) => {
    setSubMs(val);
    if (syncWithSim) {
      applyStageToLiveSimulation(selectedStageId, val, false);
    }
  };

  const handleRunLiveCountdownFrom55 = () => {
    onChangeAlternativeLeapCalendar?.((prev) => ({
      ...prev,
      utc235960TestEnabled: true,
    }));
    const patch: Partial<SolarInputParameters> = {
      referenceDate: new Date(inspectedT59UtcMs - 4000),
      gameTimeSpeed: 1,
      leapSecondDwellMs: 0,
      leapHourDwellMs: 0,
      solarLeapShiftMs: 0,
    };
    if (!activeFocusZone.isCurrent) {
      patch.latitude = activeFocusZone.lat;
      patch.longitude = activeFocusZone.lon;
      if (activeFocusZone.fixedOffset !== undefined) {
        patch.timezoneSystemMode = 'noaa_official';
        patch.autoHistoricalTimezone = false;
        patch.civilTimezoneOffset = activeFocusZone.fixedOffset;
      } else {
        patch.timezoneSystemMode = 'noaa_official';
        patch.autoHistoricalTimezone = true;
        patch.timeZoneId = activeFocusZone.timeZoneId;
      }
    }
    onUpdateParams(patch);
    onEnsurePlaying?.();
  };

  return (
    <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-400">
            <Sliders className="w-4 h-4 shrink-0" />
            <span>Verificador Interativo de Impacto do Segundo Bissexto de Atraso (+1s)</span>
          </div>
          <h3 className="text-base font-bold text-white">
            Auditoria das Transições 23:59:59 → 23:59:60 → 00:00:00 e Sincronismo Solar nos Fusos
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Inspecione passo a passo como o atraso civil de +1s (<span className="font-mono text-amber-300">23:59:60 UTC</span>) ocorre no mesmo instante físico em todos os fusos horários sem alterar deslocamentos UTC, enquanto a Hora Solar Contínua (<span className="font-mono text-emerald-300">LST / TST</span>) avança exatamente <span className="font-mono text-white">+1s/s</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
            <span>{isPlaying ? 'Pausar Simulação' : 'Retomar Simulação'}</span>
          </button>

          <button
            type="button"
            onClick={handleRunLiveCountdownFrom55}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Simular ao Vivo (23:59:55 → :60 → 00:00:00)</span>
          </button>
        </div>
      </div>

      {/* Control Strip: Reference Date, Focus Timezone, Sub-second ms Scrubber, Stepper */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Date Selector */}
        <div className="lg:col-span-5 p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-300 font-semibold">
            <span>Data UTC da Transição</span>
            <span className="font-mono text-cyan-300 tabular-nums">{inspectedDateLabel}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-900 rounded-lg border border-slate-800">
            {[
              { id: 'hist_2016' as const, label: '31/12/2016 (Hist. #27)' },
              { id: 'sim_day' as const, label: `Dia Sim (${simUtcDateStr})` },
              { id: 'custom' as const, label: 'Manual' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateSource(opt.id)}
                className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  dateSource === opt.id
                    ? 'bg-slate-800 text-white border border-cyan-500/60'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="text-[11px] font-mono">
            {scheduledEventOnInspectedDay ? (
              <span className="text-emerald-300">
                ● Segundo bissexto real/teste ativo: {scheduledEventOnInspectedDay.label}
              </span>
            ) : (
              <span className="text-slate-400">
                ○ Sem segundo bissexto nesta data (não aplica automaticamente; auditoria hipotética)
              </span>
            )}
          </div>
          {dateSource === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customDateInput}
                onChange={(e) => setCustomDateInput(e.target.value)}
                placeholder="DD/MM/AAAA"
                className={`flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border text-xs font-mono text-white focus:outline-none ${
                  customDateValid ? 'border-slate-700 focus:border-cyan-400' : 'border-rose-500'
                }`}
              />
              {!customDateValid && (
                <span className="text-[11px] text-rose-400 font-mono">Use DD/MM/AAAA</span>
              )}
            </div>
          )}
        </div>

        {/* Focus Timezone / Meridian Selector */}
        <div className="lg:col-span-4 p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-300 font-semibold">
            <span>Fuso / Meridiano em Foco</span>
            <span className="font-mono text-amber-300 tabular-nums">
              Lon {activeFocusZone.lon >= 0 ? '+' : ''}{activeFocusZone.lon.toFixed(2)}°
            </span>
          </div>
          <select
            value={focusZoneId}
            onChange={(e) => setFocusZoneId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-400 cursor-pointer"
          >
            {allFocusOptions.map((z) => (
              <option key={z.id} value={z.id}>
                {z.label}
              </option>
            ))}
          </select>
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Offset: <strong className="font-mono text-slate-200">{selectedStageEval.offsetTag}</strong> · EoT:{' '}
              <strong className="font-mono text-slate-200">{selectedStageEval.res.equationOfTimeMinutes.toFixed(2)} min</strong>
            </span>
            {!activeFocusZone.isCurrent && (
              <button
                type="button"
                onClick={() => applyStageToLiveSimulation(selectedStageId, subMs, true)}
                className="text-cyan-300 hover:text-cyan-200 underline font-semibold cursor-pointer whitespace-nowrap"
              >
                Aplicar local no 3D
              </button>
            )}
          </div>
        </div>

        {/* Millisecond Scrubber & Stepper */}
        <div className="lg:col-span-3 p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-300 font-semibold">
            <span>Fração Sub-segundo</span>
            <span className="font-mono text-emerald-300 tabular-nums">.{pad3(subMs)} s</span>
          </div>
          <input
            type="range"
            min={0}
            max={999}
            step={1}
            value={subMs}
            onChange={(e) => handleSubMsChange(Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => handleStepStage(-1)}
              disabled={selectedStageId === 's58'}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-mono text-slate-200 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>-1s</span>
            </button>
            <button
              type="button"
              onClick={() => handleStepStage(1)}
              disabled={selectedStageId === 's01'}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-mono text-slate-200 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>+1s</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSyncWithSim((prev) => !prev)}
              className={`flex-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer whitespace-nowrap truncate transition-colors ${
                syncWithSim
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
              title="Quando ativo, navegar entre as etapas posiciona imediatamente o simulador 3D neste instante"
            >
              {syncWithSim ? 'Sync 3D: ON' : 'Sync 3D: OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Dual-Track Timeline (Civil Delay vs Continuous Solar Clock) */}
      <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            Linha do Tempo Comparativa (Clique em qualquer segundo para auditar)
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-400">
            <span>Relógio Civil: pausa dia em :60</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-300">Hora Solar: +1s contínuo em cada etapa</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {focusedStages.map((item) => {
            const isActive = item.stage.id === selectedStageId;
            const isLeap = item.stage.isLeap60;
            return (
              <button
                key={item.stage.id}
                type="button"
                onClick={() => handleSelectStage(item.stage.id)}
                className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer space-y-1.5 ${
                  isActive
                    ? isLeap
                      ? 'bg-amber-950/50 border-amber-400'
                      : 'bg-cyan-950/40 border-cyan-400'
                    : isLeap
                      ? 'bg-slate-900/90 border-amber-500/40 hover:border-amber-400'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                  <span className={isLeap ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                    {item.stage.shortTitle}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {item.shiftSec > 0 ? `+${item.shiftSec}s` : isLeap ? ':60' : '0s'}
                  </span>
                </div>
                <div className="font-mono tabular-nums text-xs font-bold text-white">
                  UTC {item.utcCivilHms}
                </div>
                <div className="font-mono tabular-nums text-[11px] text-emerald-300 font-semibold">
                  Solar {item.res.lstLocalFormatted}
                </div>
                {item.stage.id !== 's58' && (
                  <div className="font-mono tabular-nums text-[10px] text-slate-400">
                    Δ Solar: {item.deltaSolarLstSec >= 0 ? '+' : ''}{item.deltaSolarLstSec}s
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Core Transition Cards: 23:59:59 -> 23:59:60 -> 00:00:00 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {coreTransitionThree.map((item, idx) => {
          const isSelected = item.stage.id === selectedStageId;
          const isLeap = item.stage.isLeap60;
          return (
            <div
              key={item.stage.id}
              onClick={() => handleSelectStage(item.stage.id)}
              className={`p-4 rounded-lg border space-y-3 cursor-pointer transition-colors ${
                isSelected
                  ? isLeap
                    ? 'bg-amber-950/30 border-amber-400'
                    : 'bg-slate-950 border-cyan-400'
                  : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-slate-400">
                    0{idx + 1}. {item.stage.shortTitle}
                  </div>
                  <div className={`text-xl font-mono font-bold tabular-nums mt-0.5 ${isLeap ? 'text-amber-300' : 'text-white'}`}>
                    {item.utcCivilHms}
                    <span className="text-xs font-normal text-slate-400 ml-1">.{pad3(item.msInsideSec)} UTC</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedStageId(item.stage.id);
                    applyStageToLiveSimulation(item.stage.id, subMs, !activeFocusZone.isCurrent);
                  }}
                  className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Ir no 3D
                </button>
              </div>

              <p className="text-[11px] text-slate-400 leading-snug">{item.stage.roleLabel}</p>

              <div className="pt-2 border-t border-slate-800 space-y-2 font-mono tabular-nums text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Civil ({activeFocusZone.shortName}):</span>
                  <span className="text-slate-100 font-semibold">
                    {item.localCivilHms} <span className="text-[10px] text-slate-400">({item.localCivilDate.slice(0, 5)})</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-emerald-300 font-semibold">Hora Solar Local (LST):</span>
                  <span className="text-emerald-300 font-bold text-sm">{item.res.lstLocalFormatted}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Tempo Solar UTC (TST):</span>
                  <span className="text-amber-200 font-semibold">{item.res.tstUtcFormatted}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Desvio Solar vs Civil:</span>
                  <span className={isLeap || item.shiftSec > 0 ? 'text-cyan-300 font-bold' : 'text-slate-300'}>
                    {isLeap ? '+1s (ativo em :60)' : item.shiftSec > 0 ? `+${item.shiftSec}s (acumulado)` : '0s (alinhado)'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Longitude Subsolar:</span>
                  <span className="text-slate-200">{item.res.subsolarLongitude.toFixed(4)}°</span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-400">Δ vs Etapa Anterior:</span>
                  <span className="text-emerald-400 font-bold">
                    +{item.deltaSolarLstSec}s Solar · {item.deltaSubsolarLonDeg.toFixed(4)}°
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Automated Mathematical Integrity Bar */}
      <div
        className={`p-3.5 rounded-lg border flex flex-wrap items-center justify-between gap-3 text-xs ${
          integrityAudit.allPassed
            ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-100'
            : 'bg-amber-950/25 border-amber-500/40 text-amber-100'
        }`}
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 className={`w-4 h-4 shrink-0 ${integrityAudit.allPassed ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span className="font-semibold">
            {integrityAudit.allPassed
              ? 'Sincronismo Contínuo Verificado: a Hora Solar avança +1s exato em 23:59:60 e +1s exato em 00:00:00.'
              : 'Transição verificada com variação sub-segundo próxima à fronteira de minuto.'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[11px]">
          <span>59→60: +{integrityAudit.step1Delta}s</span>
          <span aria-hidden="true">·</span>
          <span>60→00: +{integrityAudit.step2Delta}s</span>
          <span aria-hidden="true">·</span>
          <span>59→00 Total: +{integrityAudit.totalDelta}s</span>
          <span aria-hidden="true">·</span>
          <span>Deslocamento UTC: {integrityAudit.offsetConstant ? 'Inalterado (0h)' : 'Alterado'}</span>
        </div>
      </div>

      {/* Multi-Timezone Simultaneous Synchronization Matrix */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
            <h4 className="text-sm font-bold text-white">
              Matriz de Sincronismo Simultâneo nos Fusos Horários ({inspectedDateLabel})
            </h4>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setMatrixDetailMode('solar_civil')}
              className={`px-3 py-1 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap transition-colors ${
                matrixDetailMode === 'solar_civil'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Civil + Hora Solar (LST)
            </button>
            <button
              type="button"
              onClick={() => setMatrixDetailMode('delta_subsolar')}
              className={`px-3 py-1 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap transition-colors ${
                matrixDetailMode === 'delta_subsolar'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Δ Solar & Ângulo Horário
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
          <table className="w-full text-left text-xs font-mono tabular-nums border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] text-slate-400">
                <th className="py-2.5 px-3 font-semibold">Fuso / Localidade</th>
                <th className="py-2.5 px-3 font-semibold">Offset UTC</th>
                <th className="py-2.5 px-3 font-semibold">23:59:59 UTC (Pré)</th>
                <th className="py-2.5 px-3 font-semibold text-amber-300">23:59:60 UTC (+1s Atraso)</th>
                <th className="py-2.5 px-3 font-semibold text-cyan-300">00:00:00 UTC (Virada)</th>
                <th className="py-2.5 px-3 font-semibold">Sincronismo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {multiZoneMatrix.map(({ zone, e59, e60, e00, d1, d2, isSynchronized }) => {
                const isFocused = zone.id === activeFocusZone.id;
                return (
                  <tr
                    key={zone.id}
                    onClick={() => setFocusZoneId(zone.id)}
                    className={`cursor-pointer transition-colors ${
                      isFocused
                        ? 'bg-cyan-950/35'
                        : 'hover:bg-slate-900/70'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-sans">
                      <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                        <span>{zone.shortName}</span>
                        {zone.isCurrent && (
                          <span className="text-[10px] font-mono text-cyan-300">· Ativo</span>
                        )}
                        {zone.isCanonical && (
                          <span className="text-[10px] font-mono text-amber-300">· 00:02:03</span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        Lon {zone.lon >= 0 ? '+' : ''}{zone.lon.toFixed(2)}°
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">
                      <div>{e59.offsetTag}</div>
                      <div className="text-[10px] text-slate-500">{e59.abbrev}</div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="text-slate-200">{e59.localCivilHms} <span className="text-[10px] text-slate-500">{e59.localCivilDate.slice(0, 5)}</span></div>
                      <div className="text-emerald-300 font-bold">
                        {matrixDetailMode === 'solar_civil'
                          ? `LST ${e59.res.lstLocalFormatted}`
                          : `HA ${e59.res.hourAngleDeg.toFixed(3)}°`}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap bg-amber-950/15">
                      <div className="text-amber-300 font-bold">{e60.localCivilHms} <span className="text-[10px] text-amber-400/70">{e60.localCivilDate.slice(0, 5)}</span></div>
                      <div className="text-emerald-300 font-bold">
                        {matrixDetailMode === 'solar_civil'
                          ? `LST ${e60.res.lstLocalFormatted}`
                          : `HA ${e60.res.hourAngleDeg.toFixed(3)}° (+${d1}s)`}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="text-cyan-200 font-bold">{e00.localCivilHms} <span className="text-[10px] text-slate-500">{e00.localCivilDate.slice(0, 5)}</span></div>
                      <div className="text-emerald-300 font-bold">
                        {matrixDetailMode === 'solar_civil'
                          ? `LST ${e00.res.lstLocalFormatted}`
                          : `HA ${e00.res.hourAngleDeg.toFixed(3)}° (+${d2}s)`}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={isSynchronized ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                        {isSynchronized ? `● OK (+${d1}s / +${d2}s)` : `▲ Δ ${d1}s / ${d2}s`}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            Clique em qualquer fuso na tabela para focar o auditor detalhado acima ou simular no globo 3D.
          </span>
          <button
            type="button"
            onClick={() => {
              setDateSource('sim_day');
              setFocusZoneId('current');
              setSelectedStageId('s60');
              setSubMs(250);
              setSyncWithSim(false);
            }}
            className="text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Restaurar Verificador</span>
          </button>
        </div>
      </div>
    </div>
  );
};
