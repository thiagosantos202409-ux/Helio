import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Plus,
  Trash2,
  Edit3,
  Check,
  Clock,
  Calendar,
  ArrowUp,
  ArrowDown,
  Save,
  Sparkles,
  BookOpen,
  MapPin,
  Search,
  Globe,
  Navigation,
  Download,
  PenTool,
  RotateCcw,
} from 'lucide-react';
import {
  CustomOwnTimezoneProfile,
  CustomTzAbbrevMode,
  CustomTzCoverageScope,
  CustomTzCoverageScopeType,
  CustomTzPolygonPoint,
  CustomTzSeasonalEndpointRule,
  CustomTzTableEntry,
  CustomTzTimeBasis,
  CustomTzWeekdayOccurrence,
} from '../types/solar';
import {
  CUSTOM_TZ_TEMPLATE_PRESETS,
  MONTH_NAMES_PT,
  OCCURRENCE_LABELS_PT,
  WEEKDAY_NAMES_PT,
  computePolygonCentroid,
  convertCoverageToPolygonPoints,
  createDefaultCoverageScope,
  createNewCustomProfileForLocation,
  deleteCustomProfileFromLibrary,
  doesCoverageMatchPoint,
  findNextCustomTimezoneTransition,
  formatCoverageSummary,
  formatCustomSeasonalEndpointLabel,
  formatCustomValidityLabel,
  formatSecondsShortUtc,
  formatSecondsToUtcHms,
  interpretWrittenCoverageText,
  loadSavedCustomProfilesList,
  loadStoredCustomTimezoneProfile,
  normalizeProfileCoverage,
  pad2,
  parseUtcHmsToSeconds,
  resolveCustomOwnProfileForLocation,
  resolveCustomOwnTimezoneOffset,
  saveCustomProfileToLibrary,
  saveCustomTimezoneProfile,
} from '../services/customTimezoneService';

export interface CustomTimezoneEditorPanelProps {
  initialProfile?: CustomOwnTimezoneProfile;
  referenceDate: Date;
  latitude?: number;
  longitude?: number;
  currentPlaceName?: string;
  currentOffsetHours?: number;
  currentAbbrev?: string;
  onApplyProfile: (
    profile: CustomOwnTimezoneProfile,
    jumpToDate?: Date,
    jumpCoords?: { lat: number; lon: number }
  ) => void;
  onOpenMapToDrawTerritory?: (profile: CustomOwnTimezoneProfile) => void;
  onClose?: () => void;
  compact?: boolean;
}

const DEFAULT_START_ENDPOINT: CustomTzSeasonalEndpointRule = {
  mode: 'weekday',
  month: 10,
  occurrence: 1,
  weekday: 0,
  dayOfMonth: 1,
  timeStr: '00:00:00',
  timeBasis: 'local',
};

const DEFAULT_END_ENDPOINT: CustomTzSeasonalEndpointRule = {
  mode: 'weekday',
  month: 3,
  occurrence: 'last',
  weekday: 0,
  dayOfMonth: 28,
  timeStr: '00:00:00',
  timeBasis: 'local',
};

function EndpointRuleEditor({
  title,
  labelPrefix = 'Resumo',
  colorClass,
  value,
  onChange,
}: {
  title: string;
  labelPrefix?: string;
  colorClass: string;
  value: CustomTzSeasonalEndpointRule;
  onChange: (next: CustomTzSeasonalEndpointRule) => void;
}) {
  return (
    <div className={`p-2.5 rounded-xl bg-slate-950/90 border ${colorClass} space-y-2`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-white font-mono">{title}</span>
        <div className="flex items-center gap-1 text-[10px] font-mono">
          <button
            type="button"
            onClick={() => onChange({ ...value, mode: 'weekday' })}
            className={`px-2 py-0.5 rounded border cursor-pointer ${
              value.mode === 'weekday'
                ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-700'
            }`}
          >
            Dia da Semana
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...value, mode: 'fixed_day' })}
            className={`px-2 py-0.5 rounded border cursor-pointer ${
              value.mode === 'fixed_day'
                ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-700'
            }`}
          >
            Dia Fixo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
        {value.mode === 'weekday' ? (
          <>
            <div>
              <label className="block text-[9px] text-slate-400 mb-0.5">Ordem</label>
              <select
                value={String(value.occurrence)}
                onChange={(e) => {
                  const raw = e.target.value;
                  const occ: CustomTzWeekdayOccurrence =
                    raw === 'last' ? 'last' : (Number(raw) as 1 | 2 | 3 | 4);
                  onChange({ ...value, occurrence: occ });
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-100 text-xs focus:border-amber-400 outline-none"
              >
                {OCCURRENCE_LABELS_PT.map((o) => (
                  <option key={String(o.value)} value={String(o.value)}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[9px] text-slate-400 mb-0.5">Dia da Semana</label>
              <select
                value={value.weekday}
                onChange={(e) => onChange({ ...value, weekday: Number(e.target.value) })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-100 text-xs focus:border-amber-400 outline-none"
              >
                {WEEKDAY_NAMES_PT.map((d, idx) => (
                  <option key={d} value={idx}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <div className="sm:col-span-2">
            <label className="block text-[9px] text-slate-400 mb-0.5">Dia Fixo do Mês (1–31)</label>
            <input
              type="number"
              min={1}
              max={31}
              value={value.dayOfMonth}
              onChange={(e) =>
                onChange({
                  ...value,
                  dayOfMonth: Math.max(1, Math.min(31, parseInt(e.target.value, 10) || 1)),
                })
              }
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-100 text-xs focus:border-amber-400 outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-[9px] text-slate-400 mb-0.5">Mês</label>
          <select
            value={value.month}
            onChange={(e) => onChange({ ...value, month: Number(e.target.value) })}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-100 text-xs focus:border-amber-400 outline-none"
          >
            {MONTH_NAMES_PT.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
        <div>
          <label className="block text-[9px] text-slate-400 mb-0.5">Às (HH:MM ou HH:MM:SS)</label>
          <input
            type="text"
            value={value.timeStr}
            onChange={(e) => onChange({ ...value, timeStr: e.target.value })}
            placeholder="00:00:00"
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-amber-300 font-bold text-xs focus:border-amber-400 outline-none"
          />
        </div>
        <div>
          <label className="block text-[9px] text-slate-400 mb-0.5">Referência do Horário</label>
          <div className="grid grid-cols-2 gap-1">
            {(['local', 'utc'] as CustomTzTimeBasis[]).map((basis) => (
              <button
                key={basis}
                type="button"
                onClick={() => onChange({ ...value, timeBasis: basis })}
                className={`py-1 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                  value.timeBasis === basis
                    ? basis === 'utc'
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                {basis === 'local' ? 'Local' : 'UTC'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="text-[10px] font-mono text-slate-400 bg-slate-900/70 px-2 py-1 rounded border border-slate-800">
        {labelPrefix}: <strong className="text-amber-200">{formatCustomSeasonalEndpointLabel(value)}</strong>
      </div>

      {/* Exceção por Feriado / Evento (Sim/Não + Variável, Fixo ou Desvio) */}
      <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-amber-300 font-bold font-mono flex items-center gap-1">
            🎪 Exceção por Feriado ou Evento (Carnaval, Páscoa, 01/05)?
          </span>
          <div className="flex items-center gap-1 text-[10px] font-mono">
            <button
              type="button"
              onClick={() => onChange({
                ...value,
                exception: { enabled: false, label: 'Domingo de Carnaval', mode: 'variable_holiday', dayOffset: 0, fixedDateStr: '01/05', variableHolidayKey: 'domingo_carnaval' }
              })}
              className={`px-2 py-0.5 rounded border cursor-pointer ${
                !value.exception?.enabled
                  ? 'bg-rose-500 text-slate-950 font-bold border-rose-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              Não
            </button>
            <button
              type="button"
              onClick={() => onChange({
                ...value,
                exception: {
                  enabled: true,
                  label: value.exception?.label || 'Domingo de Carnaval',
                  mode: value.exception?.mode || 'variable_holiday',
                  dayOffset: value.exception?.dayOffset ?? 0,
                  fixedDateStr: value.exception?.fixedDateStr || '01/05',
                  variableHolidayKey: value.exception?.variableHolidayKey || 'domingo_carnaval'
                }
              })}
              className={`px-2 py-0.5 rounded border cursor-pointer ${
                value.exception?.enabled
                  ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              Sim
            </button>
          </div>
        </div>

        {value.exception?.enabled && (
          <div className="space-y-2 p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-mono">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="text-[9px] text-slate-400">Tipo Base:</span>
              <button
                type="button"
                onClick={() => onChange({
                  ...value,
                  exception: { ...value.exception!, mode: 'variable_holiday', variableHolidayKey: 'domingo_carnaval', label: 'Domingo de Carnaval' }
                })}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                  value.exception.mode === 'variable_holiday'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-950 text-slate-300 border-slate-700'
                }`}
              >
                Feriado Móvel (Carnaval/Páscoa)
              </button>
              <button
                type="button"
                onClick={() => onChange({
                  ...value,
                  exception: { ...value.exception!, mode: 'fixed_date', fixedDateStr: '01/05', label: 'Dia do Trabalho' }
                })}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                  value.exception.mode === 'fixed_date' || value.exception.mode === 'offset'
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-950 text-slate-300 border-slate-700'
                }`}
              >
                Data Fixa / Específica (Ex: 01/05)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-3">
                <label className="block text-[9px] text-slate-400 mb-0.5">Descrição do Feriado / Evento</label>
                <input
                  type="text"
                  value={value.exception.label}
                  onChange={(e) => onChange({
                    ...value,
                    exception: { ...value.exception!, label: e.target.value }
                  })}
                  placeholder="Ex: Domingo de Carnaval, Páscoa, 01/05 com desvio..."
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white text-xs focus:border-amber-400 outline-none"
                />
              </div>

              {value.exception.mode === 'variable_holiday' ? (
                <div className="sm:col-span-2">
                  <label className="block text-[9px] text-slate-400 mb-0.5">Feriado Móvel Base</label>
                  <select
                    value={value.exception.variableHolidayKey || 'domingo_carnaval'}
                    onChange={(e) => {
                      const k = e.target.value;
                      const names: Record<string, string> = {
                        domingo_carnaval: 'Domingo de Carnaval',
                        terca_carnaval: 'Terça-feira de Carnaval',
                        sexta_feira_santa: 'Sexta-feira Santa',
                        pascoa: 'Páscoa',
                        corpus_christi: 'Corpus Christi',
                      };
                      onChange({
                        ...value,
                        exception: { ...value.exception!, variableHolidayKey: k, label: names[k] || 'Feriado Variável' }
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-emerald-300 font-bold text-xs outline-none focus:border-emerald-400"
                  >
                    <option value="domingo_carnaval">Domingo de Carnaval</option>
                    <option value="terca_carnaval">Terça-feira de Carnaval</option>
                    <option value="sexta_feira_santa">Sexta-feira Santa</option>
                    <option value="pascoa">Páscoa (Domingo)</option>
                    <option value="corpus_christi">Corpus Christi</option>
                  </select>
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <label className="block text-[9px] text-slate-400 mb-0.5">Data Fixa Base (DD/MM)</label>
                  <input
                    type="text"
                    value={value.exception.fixedDateStr}
                    onChange={(e) => onChange({
                      ...value,
                      exception: { ...value.exception!, mode: 'fixed_date', fixedDateStr: e.target.value }
                    })}
                    placeholder="01/05 ou 25/12"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sky-300 font-bold text-xs text-center focus:border-sky-400 outline-none"
                  />
                </div>
              )}

              {/* Desvio em Dias JUNTOS no mesmo local */}
              <div>
                <label className="block text-[9px] text-amber-300 mb-0.5">Desvio de Dias (+/- XXD)</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step={1}
                    value={value.exception.dayOffset ?? 0}
                    onChange={(e) => onChange({
                      ...value,
                      exception: { ...value.exception!, dayOffset: parseInt(e.target.value, 10) || 0 }
                    })}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-bold text-xs text-center focus:border-amber-400 outline-none"
                  />
                  <span className="text-[10px] text-slate-400">dias</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 text-[9px]">
              {[-3, -2, -1, 0, 1, 2, 3, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChange({
                    ...value,
                    exception: { ...value.exception!, dayOffset: d }
                  })}
                  className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                    (value.exception?.dayOffset ?? 0) === d
                      ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {d === 0 ? 'Sem Desvio (0D)' : d > 0 ? `+${d}D` : `${d}D`}
                </button>
              ))}
            </div>

            {value.exception.mode === 'fixed_date' && (
              <div className="space-y-1">
                <div className="text-[9px] text-slate-400">Atalhos de Feriados Fixos:</div>
                <div className="flex flex-wrap gap-1 text-[9px]">
                  {[
                    { label: '01/01 (Ano Novo)', date: '01/01', name: 'Ano Novo' },
                    { label: '01/05 (Dia do Trabalho)', date: '01/05', name: 'Dia do Trabalho' },
                    { label: '07/09 (Independência)', date: '07/09', name: 'Independência' },
                    { label: '25/12 (Natal)', date: '25/12', name: 'Natal' },
                  ].map((preset) => (
                    <button
                      key={preset.date}
                      type="button"
                      onClick={() => onChange({
                        ...value,
                        exception: { ...value.exception!, fixedDateStr: preset.date, label: preset.name }
                      })}
                      className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                        value.exception?.fixedDateStr === preset.date
                          ? 'bg-sky-500 text-slate-950 font-bold border-sky-400'
                          : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="text-[10px] text-emerald-300 bg-emerald-950/40 p-1.5 rounded border border-emerald-500/30">
              Aplicação Conjunta: Base ({value.exception.mode === 'variable_holiday' ? value.exception.label || 'Feriado Móvel' : value.exception.fixedDateStr || '01/05'}) 
              {((value.exception.dayOffset ?? 0) !== 0) && (
                <span> com desvio de <strong className="text-amber-300">{(value.exception.dayOffset ?? 0) > 0 ? `+${value.exception.dayOffset} dia(s)` : `${value.exception.dayOffset} dia(s)`}</strong></span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export const CustomTimezoneEditorPanel: React.FC<CustomTimezoneEditorPanelProps> = ({
  initialProfile,
  referenceDate,
  latitude = -23.5505,
  longitude = -46.6333,
  currentPlaceName = 'Local Atual',
  currentOffsetHours = -3,
  currentAbbrev = 'BRT',
  onApplyProfile,
  onOpenMapToDrawTerritory,
  onClose,
  compact = false,
}) => {
  const resolveInitialDraft = (): CustomOwnTimezoneProfile => {
    const locMatch = resolveCustomOwnProfileForLocation(latitude, longitude, initialProfile);
    if (locMatch.matchedProfile) {
      return normalizeProfileCoverage(locMatch.matchedProfile, latitude, longitude, currentPlaceName);
    }
    return normalizeProfileCoverage(
      initialProfile || loadStoredCustomTimezoneProfile(),
      latitude,
      longitude,
      currentPlaceName
    );
  };

  const [draft, setDraft] = useState<CustomOwnTimezoneProfile>(resolveInitialDraft);
  const [initialOffsetInput, setInitialOffsetInput] = useState<string>(() => resolveInitialDraft().initialOffsetHms);
  const [savedLibrary, setSavedLibrary] = useState<CustomOwnTimezoneProfile[]>(() =>
    loadSavedCustomProfilesList()
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [writtenExplain, setWrittenExplain] = useState<string | null>(null);

  // Rule Form State (Add or Edit row in table)
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryKind, setEntryKind] = useState<'seasonal' | 'offset_change'>('seasonal');
  const [entryLabel, setEntryLabel] = useState<string>('');

  // Seasonal fields
  const [startRule, setStartRule] = useState<CustomTzSeasonalEndpointRule>(DEFAULT_START_ENDPOINT);
  const [endRule, setEndRule] = useState<CustomTzSeasonalEndpointRule>(DEFAULT_END_ENDPOINT);
  const [deltaMinutesInput, setDeltaMinutesInput] = useState<string>('60');

  // Mudança de Horário fields
  const [changeDateStr, setChangeDateStr] = useState<string>('01/01/2027');
  const [changeTimeStr, setChangeTimeStr] = useState<string>('00:00:00');
  const [changeTimeBasis, setChangeTimeBasis] = useState<CustomTzTimeBasis>('local');
  const [changeNewOffsetInput, setChangeNewOffsetInput] = useState<string>('-03:00:00');

  // Shared Vigência & Sigla fields
  const [validityStart, setValidityStart] = useState<string>('');
  const [validityEnd, setValidityEnd] = useState<string>('');
  const [isPermanent, setIsPermanent] = useState<boolean>(true);
  const [abbrevMode, setAbbrevMode] = useState<CustomTzAbbrevMode>('custom');
  const [abbrevText, setAbbrevText] = useState<string>('BRST');

  useEffect(() => {
    const locMatch = resolveCustomOwnProfileForLocation(latitude, longitude, initialProfile);
    const chosen = locMatch.matchedProfile
      ? normalizeProfileCoverage(locMatch.matchedProfile, latitude, longitude, currentPlaceName)
      : initialProfile
        ? normalizeProfileCoverage(initialProfile, latitude, longitude, currentPlaceName)
        : null;
    if (chosen) {
      setDraft(chosen);
      setInitialOffsetInput(chosen.initialOffsetHms);
    }
  }, [initialProfile, latitude, longitude, currentPlaceName]);

  const draftCoverage: CustomTzCoverageScope = useMemo(
    () =>
      draft.coverage ||
      createDefaultCoverageScope({
        scopeType: 'global',
        writtenText: 'Global (Mundo Todo)',
        locationName: currentPlaceName,
        centerLat: latitude,
        centerLon: longitude,
      }),
    [draft.coverage, currentPlaceName, latitude, longitude]
  );

  const isDraftMatchingCurrentCoords = useMemo(
    () => doesCoverageMatchPoint(draftCoverage, latitude, longitude).matches,
    [draftCoverage, latitude, longitude]
  );

  const locationMatchInfo = useMemo(
    () => resolveCustomOwnProfileForLocation(latitude, longitude, draft, savedLibrary),
    [latitude, longitude, draft, savedLibrary]
  );

  const parsedInitialOffset = useMemo(
    () => parseUtcHmsToSeconds(initialOffsetInput),
    [initialOffsetInput]
  );

  const parsedChangeOffset = useMemo(
    () => parseUtcHmsToSeconds(changeNewOffsetInput),
    [changeNewOffsetInput]
  );

  // Evaluate draft directly (without letting another profile override preview while user is editing it)
  const liveResolved = useMemo(
    () => resolveCustomOwnTimezoneOffset(draft, referenceDate),
    [draft, referenceDate]
  );

  const nextTransition = useMemo(
    () => findNextCustomTimezoneTransition(draft, referenceDate),
    [draft, referenceDate]
  );

  const liveCivilDate = useMemo(
    () => new Date(referenceDate.getTime() + liveResolved.offsetSeconds * 1000),
    [referenceDate, liveResolved.offsetSeconds]
  );

  const flashMsg = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((curr) => (curr === msg ? null : curr));
    }, 3800);
  };

  const updateCoverage = (patch: Partial<CustomTzCoverageScope>) => {
    setDraft((prev) => {
      const base =
        prev.coverage ||
        createDefaultCoverageScope({
          centerLat: latitude,
          centerLon: longitude,
          locationName: currentPlaceName,
        });
      return {
        ...prev,
        coverage: { ...base, ...patch },
        updatedAt: Date.now(),
      };
    });
  };

  const handleInterpretWrittenText = (overrideText?: string) => {
    const textToParse = (overrideText ?? draftCoverage.writtenText).trim();
    const res = interpretWrittenCoverageText(textToParse, latitude, longitude, currentPlaceName);
    setDraft((prev) => ({
      ...prev,
      coverage: res.scope,
      updatedAt: Date.now(),
    }));
    setWrittenExplain(res.explanation);
    flashMsg(res.explanation);
  };

  const handleCreateNewForCurrentLocation = (copyActiveTimezoneHere: boolean) => {
    const cleanPlace = currentPlaceName || `Lat ${latitude.toFixed(2)}, Lon ${longitude.toFixed(2)}`;
    const fresh = createNewCustomProfileForLocation({
      lat: latitude,
      lon: longitude,
      placeName: cleanPlace,
      baseOffsetHours: copyActiveTimezoneHere ? currentOffsetHours : 0,
      baseAbbrev: copyActiveTimezoneHere ? currentAbbrev : 'LOCAL',
      writtenCoverageText: cleanPlace,
      radiusKm: 150,
    });
    setDraft(fresh);
    setInitialOffsetInput(fresh.initialOffsetHms);
    setEditingEntryId(null);
    setWrittenExplain(
      copyActiveTimezoneHere
        ? `📥 Fuso atual daqui (${currentAbbrev} · UTC${currentOffsetHours >= 0 ? '+' : ''}${currentOffsetHours}) importado para "${cleanPlace}". Edite a sigla, abrangência escrita ou regras abaixo!`
        : `➕ Novo Fuso Próprio criado para "${cleanPlace}". Configure o offset, abrangência escrita e salve!`
    );
    flashMsg(
      copyActiveTimezoneHere
        ? `📥 Fuso que está aqui (${currentAbbrev}) carregado para edição!`
        : `➕ Novo Fuso em branco criado para ${cleanPlace}!`
    );
  };

  const resetEntryForm = (nextKind: 'seasonal' | 'offset_change' = entryKind) => {
    setEditingEntryId(null);
    setEntryKind(nextKind);
    setEntryLabel('');
    setStartRule(DEFAULT_START_ENDPOINT);
    setEndRule(DEFAULT_END_ENDPOINT);
    setDeltaMinutesInput('60');
    setChangeDateStr('01/01/2027');
    setChangeTimeStr('00:00:00');
    setChangeTimeBasis('local');
    setChangeNewOffsetInput(draft.initialOffsetHms || '-03:00:00');
    setValidityStart('');
    setValidityEnd('');
    setIsPermanent(true);
    setAbbrevMode('custom');
    setAbbrevText(nextKind === 'seasonal' ? 'BRST' : draft.initialAbbrev || 'BRT');
  };

  const handleLoadEntryIntoForm = (entry: CustomTzTableEntry) => {
    setEditingEntryId(entry.id);
    setEntryKind(entry.kind);
    setEntryLabel(entry.label || '');
    setValidityStart(entry.validity.start);
    setValidityEnd(entry.validity.end);
    setIsPermanent(entry.validity.isPermanent || !entry.validity.end.trim());
    setAbbrevMode(entry.abbrevMode);
    setAbbrevText(entry.abbrev);

    if (entry.kind === 'seasonal') {
      setStartRule(entry.startRule);
      setEndRule(entry.endRule);
      setDeltaMinutesInput(String(entry.deltaMinutes));
    } else {
      setChangeDateStr(entry.effectiveDateStr);
      setChangeTimeStr(entry.effectiveTimeStr);
      setChangeTimeBasis(entry.timeBasis);
      setChangeNewOffsetInput(entry.newOffsetHms);
    }
  };

  const handleSaveEntryToTable = () => {
    const cleanEnd = isPermanent ? '' : validityEnd.trim();
    const effectivePerm = isPermanent || cleanEnd === '';
    const validity = {
      start: validityStart.trim(),
      end: cleanEnd,
      isPermanent: effectivePerm,
    };

    const existingEntry = editingEntryId
      ? draft.entries.find((e) => e.id === editingEntryId)
      : undefined;

    let newEntry: CustomTzTableEntry;

    if (entryKind === 'seasonal') {
      const parsedDelta = parseFloat(deltaMinutesInput);
      const deltaMinutes = Number.isFinite(parsedDelta) ? parsedDelta : 60;
      newEntry = {
        id: editingEntryId || `seasonal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'seasonal',
        enabled: existingEntry ? existingEntry.enabled : true,
        label: entryLabel.trim() || undefined,
        startRule: { ...startRule },
        endRule: { ...endRule },
        deltaMinutes,
        validity,
        abbrevMode,
        abbrev: abbrevMode === 'custom' ? abbrevText.trim() : '',
      };
    } else {
      const offParsed = parseUtcHmsToSeconds(changeNewOffsetInput);
      if (!offParsed.valid) {
        flashMsg('⚠️ Formato inválido no novo UTC (use ±HH:MM:SS, ex: -03:00:00 ou +05:30:00).');
        return;
      }
      newEntry = {
        id: editingEntryId || `change_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'offset_change',
        enabled: existingEntry ? existingEntry.enabled : true,
        label: entryLabel.trim() || undefined,
        effectiveDateStr: changeDateStr.trim() || '01/01/2027',
        effectiveTimeStr: changeTimeStr.trim() || '00:00:00',
        timeBasis: changeTimeBasis,
        newOffsetHms: offParsed.formattedHms,
        newOffsetSeconds: offParsed.seconds,
        validity,
        abbrevMode,
        abbrev: abbrevMode === 'custom' ? abbrevText.trim() : '',
      };
    }

    setDraft((prev) => ({
      ...prev,
      entries: editingEntryId
        ? prev.entries.map((e) => (e.id === editingEntryId ? newEntry : e))
        : [...prev.entries, newEntry],
      updatedAt: Date.now(),
    }));

    flashMsg(editingEntryId ? '✅ Regra atualizada na tabela!' : '✅ Nova regra adicionada à tabela!');
    resetEntryForm(entryKind);
  };

  const handleMoveEntry = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.entries.length) return prev;
      const next = [...prev.entries];
      const [removed] = next.splice(idx, 1);
      next.splice(target, 0, removed);
      return { ...prev, entries: next, updatedAt: Date.now() };
    });
  };

  const handleDeleteEntry = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
      updatedAt: Date.now(),
    }));
    if (editingEntryId === id) {
      resetEntryForm();
    }
  };

  const handleToggleEntry = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => (e.id === id ? { ...e, enabled: !e.enabled } : e)),
      updatedAt: Date.now(),
    }));
  };

  const buildCleanDraft = (): CustomOwnTimezoneProfile => ({
    ...draft,
    name: draft.name.trim() || 'Meu Fuso Horário Próprio',
    initialAbbrev: draft.initialAbbrev.trim() || 'PROPRIO',
    coverage: draftCoverage,
    updatedAt: Date.now(),
  });

  const handleSaveOneByOneOnly = () => {
    const cleanProfile = buildCleanDraft();
    const updatedList = saveCustomProfileToLibrary(cleanProfile);
    setSavedLibrary(updatedList);
    setDraft(cleanProfile);
    flashMsg(`💾 "${cleanProfile.name}" salvo individualmente na sua lista (${updatedList.length} salvo${updatedList.length === 1 ? '' : 's'})!`);
  };

  const handleSaveAndApply = (jumpCoords?: { lat: number; lon: number }) => {
    const cleanProfile = buildCleanDraft();
    saveCustomTimezoneProfile(cleanProfile);
    setSavedLibrary(loadSavedCustomProfilesList());
    setDraft(cleanProfile);
    onApplyProfile(cleanProfile, undefined, jumpCoords);
    flashMsg(`✅ Fuso Próprio "${cleanProfile.name}" salvo na lista e aplicado!`);
  };

  return (
    <div className="space-y-4 font-mono">
      {/* 0. Barra Superior: O Fuso que Tá Aqui + Salvos Um por Um */}
      <div className="p-3 rounded-xl bg-slate-950 border border-sky-500/40 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                Local Atual do Simulador:{' '}
                <strong className="text-white">{currentPlaceName}</strong>{' '}
                <span className="text-slate-400">
                  ({latitude.toFixed(2)}°, {longitude.toFixed(2)}°)
                </span>
              </span>
            </div>
            <div className="text-[10px] text-slate-300">
              {locationMatchInfo.matchedProfile ? (
                <span className="text-emerald-300">
                  ✅ Fuso Próprio vigente aqui:{' '}
                  <strong>{locationMatchInfo.matchedProfile.name}</strong> (
                  {formatCoverageSummary(locationMatchInfo.matchedProfile.coverage)})
                </span>
              ) : (
                <span className="text-amber-300">
                  ⚠️ Nenhum Fuso Próprio salvo cobre este local ainda — usando{' '}
                  <strong>
                    {currentAbbrev} (UTC{currentOffsetHours >= 0 ? '+' : ''}
                    {currentOffsetHours})
                  </strong>
                  . Crie ou importe abaixo!
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCreateNewForCurrentLocation(true)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-500/50 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              title="Pega o fuso horário que está rodando neste local agora para você escrever e editar"
            >
              <Download className="w-3.5 h-3.5" />
              Editar/Copiar o Fuso que Tá Aqui ({currentAbbrev})
            </button>
            <button
              type="button"
              onClick={() => handleCreateNewForCurrentLocation(false)}
              className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-500/50 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              title="Cria um novo Fuso Próprio separado para este local, mantendo todos os outros salvos"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Fuso p/ Este Local
            </button>
          </div>
        </div>

        {/* Lista de Fusos Próprios Salvos Um por Um (Por Local) */}
        <div className="pt-2 border-t border-slate-800 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <span className="font-bold text-amber-300 flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              Fusos Próprios Salvos por Local — Um por Um ({savedLibrary.length}):
            </span>
            <span className="text-slate-400">
              Cada local salvo fica independente na lista abaixo
            </span>
          </div>

          {savedLibrary.length === 0 ? (
            <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 text-[10px] text-slate-400">
              Nenhum Fuso Próprio salvo individualmente ainda. Escreva a abrangência abaixo e clique em{' '}
              <strong className="text-sky-300">“Salvar na Lista (Um por Um)”</strong> ou{' '}
              <strong className="text-amber-300">“Aplicar Fuso Horário Próprio”</strong>!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {savedLibrary.map((item) => {
                const isEditing = item.id === draft.id;
                const matchHere = doesCoverageMatchPoint(item.coverage, latitude, longitude).matches;
                const isWinnerHere = locationMatchInfo.matchedProfile?.id === item.id;
                const canJumpToPlace =
                  item.coverage && item.coverage.scopeType !== 'global';

                return (
                  <div
                    key={item.id}
                    className={`p-2 rounded-lg border text-[10px] flex items-center justify-between gap-2 transition-colors ${
                      isEditing
                        ? 'bg-amber-500/15 border-amber-400/70'
                        : isWinnerHere
                          ? 'bg-emerald-500/10 border-emerald-500/50'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 font-extrabold">
                          {item.initialAbbrev}
                        </span>
                        <strong className="text-white truncate max-w-[160px]">{item.name}</strong>
                        <span className="text-sky-300 font-bold">{item.initialOffsetHms}</span>
                        {isWinnerHere && (
                          <span className="px-1 py-0.2 rounded bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-[9px] font-bold">
                            ✅ ATIVO AQUI
                          </span>
                        )}
                        {!isWinnerHere && matchHere && (
                          <span className="px-1 py-0.2 rounded bg-sky-500/20 text-sky-300 text-[9px]">
                            cobre aqui
                          </span>
                        )}
                      </div>
                      <div className="text-[9.5px] text-slate-400 truncate">
                        📍 {formatCoverageSummary(item.coverage)} · {item.entries.length} regra(s)
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const normItem = normalizeProfileCoverage(
                            item,
                            latitude,
                            longitude,
                            currentPlaceName
                          );
                          setDraft(normItem);
                          setInitialOffsetInput(normItem.initialOffsetHms);
                          setEditingEntryId(null);
                          flashMsg(`✏️ Editando "${normItem.name}".`);
                        }}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-300 font-bold cursor-pointer"
                        title="Carregar este Fuso Próprio para editar"
                      >
                        Editar
                      </button>
                      {canJumpToPlace && item.coverage && (
                        <button
                          type="button"
                          onClick={() => {
                            saveCustomTimezoneProfile(item);
                            onApplyProfile(item, undefined, {
                              lat: item.coverage!.centerLat,
                              lon: item.coverage!.centerLon,
                            });
                            flashMsg(`📍 Indo para "${item.coverage!.locationName}" e aplicando "${item.name}"!`);
                          }}
                          className="px-2 py-1 rounded bg-sky-500/25 hover:bg-sky-500 hover:text-slate-950 text-sky-200 border border-sky-500/40 font-bold cursor-pointer"
                          title="Ir no mapa para este local e aplicar o fuso"
                        >
                          Ir
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSavedLibrary(deleteCustomProfileFromLibrary(item.id));
                          flashMsg(`🗑️ "${item.name}" removido da lista.`);
                        }}
                        className="p-1 rounded bg-slate-800 hover:bg-rose-600 text-rose-400 hover:text-white cursor-pointer"
                        title="Excluir este Fuso Próprio da lista"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modelos Prontos (Opcional) */}
        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
            <span className="font-bold text-amber-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Modelos Prontos (Por Região ou Global):
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CUSTOM_TZ_TEMPLATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  const built = preset.build();
                  setDraft(built);
                  setInitialOffsetInput(built.initialOffsetHms);
                  setEditingEntryId(null);
                  flashMsg(`📋 Modelo carregado: ${preset.label}`);
                }}
                className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/50 text-[10px] text-slate-200 cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 1. Abrangência por Local (Opcional — Escrita ou Território Desenhado) */}
      <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
            <Globe className="w-4 h-4" />
            1. Abrangência por Local (Opcional)
          </h3>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-700 text-[10px]">
              <button
                type="button"
                onClick={() => updateCoverage({ enabled: false })}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                  draftCoverage.enabled === false
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                ⚪ Opcional (Desativada)
              </button>
              <button
                type="button"
                onClick={() => updateCoverage({ enabled: true })}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                  draftCoverage.enabled !== false
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                ✅ Definir Abrangência
              </button>
            </div>

            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                isDraftMatchingCurrentCoords
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/50'
              }`}
            >
              {draftCoverage.enabled === false
                ? '🟢 Opcional (Vale onde aplicar)'
                : isDraftMatchingCurrentCoords
                  ? '✅ Local Atual DENTRO'
                  : '⚠️ Local Atual FORA'}
            </span>
          </div>
        </div>

        {draftCoverage.enabled === false ? (
          <div className="p-2.5 rounded-lg bg-slate-900/75 border border-sky-500/30 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-300">
            <div>
              <strong className="text-sky-300">Abrangência geográfica desativada (Opcional):</strong> este Fuso
              Próprio vale normalmente no local onde estiver selecionado, sem exigir área nem círculo no mapa (o
              meridiano de 15° continua ativo).
            </div>
            <button
              type="button"
              onClick={() => updateCoverage({ enabled: true })}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-500/45 font-bold cursor-pointer shrink-0"
            >
              Ativar Abrangência / Desenhar Território
            </button>
          </div>
        ) : (
          <>
            {/* Caixa escrita livre */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-300">
                Escreva o local, região, faixa ou coordenadas (ex: <em>“Rio Branco, Acre”</em>,{' '}
                <em>“Litoral de Santos”</em>, <em>“Brasil”</em>, <em>“Lat -25 a -10, Lon -55 a -40”</em>,{' '}
                <em>“Meridiano -45”</em> ou <em>“Mundo Todo”</em>):
              </label>
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  type="text"
                  value={draftCoverage.writtenText}
                  onChange={(e) => updateCoverage({ writtenText: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleInterpretWrittenText();
                    }
                  }}
                  placeholder="Escreva a abrangência aqui (ex: Rio Branco, Acre · Litoral de Santos · Brasil)..."
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs focus:border-emerald-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleInterpretWrittenText()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                  Interpretar Texto
                </button>
              </div>

              <div className="flex flex-wrap gap-1 text-[9.5px]">
                {[
                  currentPlaceName !== 'Local Atual' ? currentPlaceName : null,
                  'Rio Branco, Acre',
                  'Litoral de Santos',
                  'Estado de São Paulo',
                  'Brasil',
                  'Lat -25 a -10, Lon -55 a -40',
                  'Meridiano -45',
                  'Mundo Todo',
                ]
                  .filter((x): x is string => Boolean(x))
                  .map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => {
                        updateCoverage({ writtenText: sample });
                        handleInterpretWrittenText(sample);
                      }}
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-400/60 text-slate-300 cursor-pointer"
                    >
                      “{sample}”
                    </button>
                  ))}
              </div>

              {writtenExplain && (
                <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/35 text-[10px] text-emerald-200">
                  {writtenExplain}
                </div>
              )}
            </div>

            {/* Tipo de geometria & ajuste fino */}
            <div className="pt-2 border-t border-slate-800/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'drawn_polygon', label: '✍️ Território Desenhado' },
                      { id: 'place_radius', label: '📍 Círculo (Raio km)' },
                      { id: 'bbox', label: '🗺️ Caixa Lat/Lon' },
                      { id: 'meridian_band', label: '🌐 Faixa de Meridianos' },
                      { id: 'global', label: '🌍 Mundo Todo' },
                    ] as Array<{ id: CustomTzCoverageScopeType; label: string }>
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        if (
                          t.id === 'drawn_polygon' &&
                          (!draftCoverage.polygonPoints || draftCoverage.polygonPoints.length < 3) &&
                          draftCoverage.scopeType !== 'global'
                        ) {
                          const seeded = convertCoverageToPolygonPoints(draftCoverage);
                          updateCoverage({ scopeType: 'drawn_polygon', polygonPoints: seeded });
                        } else {
                          updateCoverage({ scopeType: t.id });
                        }
                      }}
                      className={`px-2 py-1 rounded-lg border font-bold cursor-pointer ${
                        draftCoverage.scopeType === t.id
                          ? t.id === 'drawn_polygon'
                            ? 'bg-rose-500 text-white border-rose-400'
                            : 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {draftCoverage.scopeType !== 'drawn_polygon' && draftCoverage.scopeType !== 'global' && (
                    <button
                      type="button"
                      onClick={() => {
                        const converted = convertCoverageToPolygonPoints(draftCoverage);
                        updateCoverage({
                          scopeType: 'drawn_polygon',
                          polygonPoints: converted,
                        });
                        flashMsg('✍️ Contorno convertido em Território Desenhado editável!');
                      }}
                      className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/50 text-rose-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <PenTool className="w-3 h-3" />
                      Converter em Território
                    </button>
                  )}

                  {onOpenMapToDrawTerritory && (
                    <button
                      type="button"
                      onClick={() => {
                        const cleanProfile = buildCleanDraft();
                        const nextProfile: CustomOwnTimezoneProfile = {
                          ...cleanProfile,
                          coverage: {
                            ...draftCoverage,
                            enabled: true,
                          },
                        };
                        saveCustomTimezoneProfile(nextProfile);
                        setSavedLibrary(loadSavedCustomProfilesList());
                        onOpenMapToDrawTerritory(nextProfile);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer shadow"
                    >
                      <PenTool className="w-3 h-3" />
                      Desenhar no Mapa Real (c/ Meridiano)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      updateCoverage({
                        centerLat: Number(latitude.toFixed(4)),
                        centerLon: Number(longitude.toFixed(4)),
                        locationName: currentPlaceName,
                        writtenText:
                          draftCoverage.scopeType === 'global'
                            ? currentPlaceName
                            : draftCoverage.writtenText || currentPlaceName,
                        scopeType:
                          draftCoverage.scopeType === 'global'
                            ? 'place_radius'
                            : draftCoverage.scopeType,
                      });
                      flashMsg(
                        `📌 Centro atualizado para o local atual (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°).`
                      );
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Navigation className="w-3 h-3" />
                    Pegar Local Atual
                  </button>
                </div>
              </div>

              {draftCoverage.scopeType === 'drawn_polygon' &&
                (() => {
                  const pts = draftCoverage.polygonPoints || [];
                  const allLats = [latitude, draftCoverage.centerLat, ...pts.map((p) => p.lat)];
                  const allLons = [longitude, draftCoverage.centerLon, ...pts.map((p) => p.lng)];
                  const padLat = Math.max(2.5, (Math.max(...allLats) - Math.min(...allLats)) * 0.28);
                  const padLon = Math.max(3.5, (Math.max(...allLons) - Math.min(...allLons)) * 0.28);
                  const minLat = Math.max(-85, Math.min(...allLats) - padLat);
                  const maxLat = Math.min(85, Math.max(...allLats) + padLat);
                  const minLon = Math.max(-180, Math.min(...allLons) - padLon);
                  const maxLon = Math.min(180, Math.max(...allLons) + padLon);
                  const W = 520;
                  const H = 200;
                  const toX = (lngVal: number) =>
                    ((lngVal - minLon) / Math.max(0.1, maxLon - minLon)) * W;
                  const toY = (latVal: number) =>
                    ((maxLat - latVal) / Math.max(0.1, maxLat - minLat)) * H;

                  const centralMeridian = Math.round(currentOffsetHours) * 15;
                  const westMeridian = centralMeridian - 7.5;
                  const eastMeridian = centralMeridian + 7.5;

                  const addPolygonVertex = (pt: CustomTzPolygonPoint) => {
                    const nextPts = [...pts, pt];
                    const centroid = computePolygonCentroid(nextPts);
                    updateCoverage({
                      enabled: true,
                      scopeType: 'drawn_polygon',
                      polygonPoints: nextPts,
                      centerLat: centroid.lat,
                      centerLon: centroid.lng,
                    });
                  };

                  const removePolygonVertex = (idxToRemove: number) => {
                    const nextPts = pts.filter((_, i) => i !== idxToRemove);
                    const centroid =
                      nextPts.length > 0
                        ? computePolygonCentroid(nextPts)
                        : { lat: draftCoverage.centerLat, lng: draftCoverage.centerLon };
                    updateCoverage({
                      polygonPoints: nextPts,
                      centerLat: centroid.lat,
                      centerLon: centroid.lng,
                    });
                  };

                  return (
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-rose-500/40 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                        <span className="text-rose-200 font-bold">
                          ✍️ Clique no quadro abaixo para adicionar pontos do território (junto ao Meridiano{' '}
                          <strong className="text-amber-300">{centralMeridian}°</strong>):
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (pts.length > 0) removePolygonVertex(pts.length - 1);
                            }}
                            disabled={pts.length === 0}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" /> Desfazer
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCoverage({ polygonPoints: [] })}
                            disabled={pts.length === 0}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-rose-600 disabled:opacity-40 text-rose-300 hover:text-white font-bold cursor-pointer"
                          >
                            Limpar Pontos
                          </button>
                        </div>
                      </div>

                      <div className="relative rounded-lg overflow-hidden border border-slate-700 bg-slate-950">
                        <svg
                          viewBox={`0 0 ${W} ${H}`}
                          className="w-full h-44 cursor-crosshair select-none block"
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
                            const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
                            const clickedLng = Number(
                              (minLon + relX * (maxLon - minLon)).toFixed(4)
                            );
                            const clickedLat = Number(
                              (maxLat - relY * (maxLat - minLat)).toFixed(4)
                            );
                            addPolygonVertex({ lat: clickedLat, lng: clickedLng });
                          }}
                        >
                          {/* Faixa 15° do Meridiano no fundo */}
                          {eastMeridian >= minLon && westMeridian <= maxLon && (
                            <rect
                              x={Math.max(0, toX(westMeridian))}
                              y={0}
                              width={Math.max(
                                2,
                                Math.min(W, toX(eastMeridian)) - Math.max(0, toX(westMeridian))
                              )}
                              height={H}
                              fill="rgba(56, 189, 248, 0.14)"
                              stroke="#38bdf8"
                              strokeOpacity={0.5}
                              strokeDasharray="4 4"
                            />
                          )}

                          {/* Grade de meridianos e paralelos */}
                          {[-165, -150, -135, -120, -105, -90, -75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165]
                            .filter((m) => m >= minLon && m <= maxLon)
                            .map((m) => (
                              <g key={m}>
                                <line
                                  x1={toX(m)}
                                  y1={0}
                                  x2={toX(m)}
                                  y2={H}
                                  stroke={m === centralMeridian ? '#f59e0b' : '#334155'}
                                  strokeWidth={m === centralMeridian ? 2 : 0.8}
                                  strokeDasharray={m === centralMeridian ? '6 3' : undefined}
                                />
                                <text
                                  x={toX(m) + 3}
                                  y={12}
                                  fill={m === centralMeridian ? '#fbbf24' : '#64748b'}
                                  fontSize={9}
                                  fontFamily="monospace"
                                >
                                  {m}°
                                </text>
                              </g>
                            ))}

                          {/* Polígono desenhado */}
                          {pts.length >= 2 && (
                            <polygon
                              points={pts.map((p) => `${toX(p.lng)},${toY(p.lat)}`).join(' ')}
                              fill="rgba(244, 63, 94, 0.28)"
                              stroke="#fb7185"
                              strokeWidth={2}
                            />
                          )}

                          {/* Vértices numerados */}
                          {pts.map((p, idx) => (
                            <g key={`${p.lat}_${p.lng}_${idx}`}>
                              <circle
                                cx={toX(p.lng)}
                                cy={toY(p.lat)}
                                r={4.5}
                                fill="#f43f5e"
                                stroke="#ffffff"
                                strokeWidth={1.5}
                              />
                              <text
                                x={toX(p.lng) + 6}
                                y={toY(p.lat) + 3}
                                fill="#fecdd3"
                                fontSize={8.5}
                                fontFamily="monospace"
                              >
                                {idx + 1}
                              </text>
                            </g>
                          ))}

                          {/* Marcador do Observador Atual */}
                          <circle
                            cx={toX(longitude)}
                            cy={toY(latitude)}
                            r={5}
                            fill="#10b981"
                            stroke="#ffffff"
                            strokeWidth={1.5}
                          />
                        </svg>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 max-h-20 overflow-y-auto text-[9.5px]">
                        {pts.length === 0 ? (
                          <span className="text-slate-400">
                            Nenhum ponto marcado ainda (mínimo 3 pontos para fechar o território).
                          </span>
                        ) : (
                          pts.map((p, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950 border border-rose-500/40 text-rose-200"
                            >
                              #{idx + 1} ({p.lat.toFixed(2)}°, {p.lng.toFixed(2)}°)
                              <button
                                type="button"
                                onClick={() => removePolygonVertex(idx)}
                                className="text-slate-400 hover:text-rose-400 cursor-pointer"
                                title="Remover vértice"
                              >
                                ×
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()}

              {draftCoverage.scopeType === 'place_radius' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Nome do Local</label>
                    <input
                      type="text"
                      value={draftCoverage.locationName}
                      onChange={(e) => updateCoverage({ locationName: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Lat Centro (°)</label>
                    <input
                      type="number"
                      step={0.01}
                      value={draftCoverage.centerLat}
                      onChange={(e) =>
                        updateCoverage({ centerLat: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sky-300 text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Lon Centro (°)</label>
                    <input
                      type="number"
                      step={0.01}
                      value={draftCoverage.centerLon}
                      onChange={(e) =>
                        updateCoverage({ centerLon: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sky-300 text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Raio (km)</label>
                    <input
                      type="number"
                      min={5}
                      max={20000}
                      step={10}
                      value={draftCoverage.radiusKm}
                      onChange={(e) =>
                        updateCoverage({
                          radiusKm: Math.max(5, Math.min(20000, parseFloat(e.target.value) || 50)),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-emerald-300 font-bold text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              )}

              {draftCoverage.scopeType === 'bbox' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Lat Mínima (°)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={draftCoverage.latMin}
                      onChange={(e) =>
                        updateCoverage({ latMin: parseFloat(e.target.value) || -90 })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sky-300 text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Lat Máxima (°)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={draftCoverage.latMax}
                      onChange={(e) =>
                        updateCoverage({ latMax: parseFloat(e.target.value) || 90 })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sky-300 text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Lon Mínima (°)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={draftCoverage.lonMin}
                      onChange={(e) =>
                        updateCoverage({ lonMin: parseFloat(e.target.value) || -180 })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-emerald-300 text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Lon Máxima (°)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={draftCoverage.lonMax}
                      onChange={(e) =>
                        updateCoverage({ lonMax: parseFloat(e.target.value) || 180 })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-emerald-300 text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              )}

              {draftCoverage.scopeType === 'meridian_band' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Meridiano Limite Oeste (°)</label>
                    <input
                      type="number"
                      step={0.5}
                      value={draftCoverage.meridianWestLon}
                      onChange={(e) =>
                        updateCoverage({ meridianWestLon: parseFloat(e.target.value) || -180 })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sky-300 text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Meridiano Limite Leste (°)</label>
                    <input
                      type="number"
                      step={0.5}
                      value={draftCoverage.meridianEastLon}
                      onChange={(e) =>
                        updateCoverage({ meridianEastLon: parseFloat(e.target.value) || 180 })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-emerald-300 text-xs outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              )}

              <div className="text-[10px] text-slate-400 bg-slate-900/70 px-2.5 py-1 rounded border border-slate-800">
                Abrangência ativa deste perfil:{' '}
                <strong className="text-emerald-300">{formatCoverageSummary(draftCoverage)}</strong>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 2. Primeiro Fuso (Fuso Inicial & Sigla Base) */}
      <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/35 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            2. Primeiro Fuso (Fuso Inicial &amp; Sigla Base)
          </h3>
          <span className="text-[10px] text-slate-400">
            Base antes das variações sazonais e mudanças cronológicas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Nome do Fuso Próprio</label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Ex: Fuso de Rio Branco, Fuso de Santos..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs focus:border-amber-400 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 mb-1">
              Fuso Inicial (UTC ± HH:MM:SS)
            </label>
            <input
              type="text"
              value={initialOffsetInput}
              onChange={(e) => {
                const raw = e.target.value;
                setInitialOffsetInput(raw);
                const parsed = parseUtcHmsToSeconds(raw);
                if (parsed.valid) {
                  setDraft((prev) => ({
                    ...prev,
                    initialOffsetHms: parsed.formattedHms,
                    initialOffsetSeconds: parsed.seconds,
                  }));
                }
              }}
              placeholder="-03:00:00"
              className={`w-full bg-slate-900 border rounded-lg px-2.5 py-1.5 font-bold text-xs outline-none ${
                parsedInitialOffset.valid
                  ? 'border-slate-700 text-amber-300 focus:border-amber-400'
                  : 'border-rose-500 text-rose-300'
              }`}
            />
            <div className="mt-1 flex flex-wrap gap-1 text-[9px]">
              {['-05:00:00', '-04:00:00', '-03:00:00', '+00:00:00', '+01:00:00', '+05:30:00', '+09:00:00'].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      const p = parseUtcHmsToSeconds(preset);
                      setInitialOffsetInput(p.formattedHms);
                      setDraft((prev) => ({
                        ...prev,
                        initialOffsetHms: p.formattedHms,
                        initialOffsetSeconds: p.seconds,
                      }));
                    }}
                    className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                      draft.initialOffsetHms === preset
                        ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {preset.slice(0, 6)}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 mb-1">
              Sigla Inicial em Letras (Sem limite)
            </label>
            <input
              type="text"
              value={draft.initialAbbrev}
              onChange={(e) => setDraft((prev) => ({ ...prev, initialAbbrev: e.target.value }))}
              placeholder="Ex: BRT, ACT, CET, CEST, ARG..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-emerald-300 font-bold text-xs focus:border-amber-400 outline-none"
            />
            <span className="text-[9px] text-slate-500 block mt-1">
              Qualquer quantidade de letras (ex: BRT, BRST, CET, CEST, ARG)
            </span>
          </div>
        </div>
      </div>

      {/* 3. Pré-visualização ao Vivo */}
      <div className="p-2.5 rounded-xl bg-indigo-950/40 border border-indigo-500/40 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold">
              {liveResolved.abbrev}
            </span>
            <strong className="text-white">
              {`${pad2(liveCivilDate.getUTCDate())}/${pad2(liveCivilDate.getUTCMonth() + 1)}/${liveCivilDate.getUTCFullYear()} ${pad2(liveCivilDate.getUTCHours())}:${pad2(liveCivilDate.getUTCMinutes())}:${pad2(liveCivilDate.getUTCSeconds())}`}
            </strong>
            <span className="text-sky-300 font-bold">
              ({formatSecondsShortUtc(liveResolved.offsetSeconds)} · UTC{formatSecondsToUtcHms(liveResolved.offsetSeconds)})
            </span>
          </div>
          <div className="text-[10px] text-slate-300">
            Regra Ativa: <strong className="text-emerald-300">{liveResolved.activeRuleLabel}</strong>
            {liveResolved.seasonalDeltaMinutes !== 0 && (
              <span className="ml-2 text-amber-300">
                (Desvio Sazonal: {liveResolved.seasonalDeltaMinutes >= 0 ? '+' : ''}
                {liveResolved.seasonalDeltaMinutes} min)
              </span>
            )}
          </div>
        </div>

        {nextTransition.hasTransition && (
          <div className="flex items-center gap-2 text-[10px]">
            <span className="text-indigo-200">
              Próx. Mudança: <strong>{nextTransition.transitionLocalDateFormatted}</strong>{' '}
              {nextTransition.transitionLocalTimeFormatted} ({nextTransition.directionLabel})
            </span>
            {nextTransition.transitionUtcDate && (
              <button
                type="button"
                onClick={() => onApplyProfile(buildCleanDraft(), nextTransition.transitionUtcDate)}
                className="px-2 py-0.5 rounded bg-indigo-500/30 hover:bg-indigo-500/50 text-indigo-100 border border-indigo-400/50 font-bold cursor-pointer"
              >
                Ir p/ Transição
              </button>
            )}
          </div>
        )}
      </div>

      {/* 4. Formulário de Regra (Variação Sazonal OU Mudança de Horário) */}
      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white">
              {editingEntryId ? '✏️ Editando Linha da Tabela:' : '➕ Adicionar Regra à Tabela:'}
            </span>
            <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-700 text-[11px]">
              <button
                type="button"
                onClick={() => setEntryKind('seasonal')}
                className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                  entryKind === 'seasonal'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                🌿 Variação Sazonal
              </button>
              <button
                type="button"
                onClick={() => setEntryKind('offset_change')}
                className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                  entryKind === 'offset_change'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                🔄 Mudança de Horário
              </button>
            </div>
          </div>

          <input
            type="text"
            value={entryLabel}
            onChange={(e) => setEntryLabel(e.target.value)}
            placeholder={
              entryKind === 'seasonal'
                ? 'Nome opcional (ex: Horário de Verão)'
                : 'Nome opcional (ex: Decreto 2013)'
            }
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:border-amber-400 outline-none min-w-[210px]"
          />
        </div>

        {entryKind === 'seasonal' ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
              <EndpointRuleEditor
                title="🟢 Início da Variação Sazonal"
                labelPrefix="Início Previsto"
                colorClass="border-emerald-500/40"
                value={startRule}
                onChange={setStartRule}
              />
              <EndpointRuleEditor
                title="🔴 Fim da Variação Sazonal"
                labelPrefix="Fim Previsto"
                colorClass="border-rose-500/40"
                value={endRule}
                onChange={setEndRule}
              />
            </div>

            {/* Desvio em minutos */}
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-amber-300">
                  ⏱️ Desvio Sazonal (-/+ XX Minutos):
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step={1}
                    value={deltaMinutesInput}
                    onChange={(e) => setDeltaMinutesInput(e.target.value)}
                    className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-amber-300 font-bold text-xs text-center focus:border-amber-400 outline-none"
                  />
                  <span className="text-[11px] text-slate-300">minutos</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1 text-[10px]">
                {[-120, -60, -45, -30, -15, 15, 30, 45, 60, 90, 120].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDeltaMinutesInput(String(m))}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      Number(deltaMinutesInput) === m
                        ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {m >= 0 ? `+${m} min` : `${m} min`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-sky-500/40 space-y-2.5">
            <div className="text-[11px] text-sky-300 font-bold">
              🔄 Mudança de Horário — A partir de qual data e hora (Local ou UTC) muda para qual UTC±HH:MM:SS
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="block text-[9px] text-slate-400 mb-0.5">Data (DD/MM/YYYY)</label>
                <input
                  type="text"
                  value={changeDateStr}
                  onChange={(e) => setChangeDateStr(e.target.value)}
                  placeholder="10/11/2013"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs focus:border-sky-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-[9px] text-slate-400 mb-0.5">Hora (HH:MM:SS)</label>
                <input
                  type="text"
                  value={changeTimeStr}
                  onChange={(e) => setChangeTimeStr(e.target.value)}
                  placeholder="00:00:00"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs focus:border-sky-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-[9px] text-slate-400 mb-0.5">Referência</label>
                <div className="grid grid-cols-2 gap-1">
                  {(['local', 'utc'] as CustomTzTimeBasis[]).map((basis) => (
                    <button
                      key={basis}
                      type="button"
                      onClick={() => setChangeTimeBasis(basis)}
                      className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                        changeTimeBasis === basis
                          ? basis === 'utc'
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      {basis === 'local' ? 'Local' : 'UTC'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[9px] text-slate-400 mb-0.5">
                  Muda para UTC±XX:XX:XX
                </label>
                <input
                  type="text"
                  value={changeNewOffsetInput}
                  onChange={(e) => setChangeNewOffsetInput(e.target.value)}
                  placeholder="-05:00:00"
                  className={`w-full bg-slate-950 border rounded-lg px-2 py-1.5 font-bold text-xs outline-none ${
                    parsedChangeOffset.valid
                      ? 'border-slate-700 text-sky-300 focus:border-sky-400'
                      : 'border-rose-500 text-rose-300'
                  }`}
                />
              </div>
            </div>
          </div>
        )}

        {/* Vigência + Sigla */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-indigo-300 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Vigência (Quando Começa e Termina)
              </span>
              <label className="inline-flex items-center gap-1.5 text-[10px] text-emerald-300 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPermanent}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsPermanent(checked);
                    if (checked) setValidityEnd('');
                  }}
                  className="accent-emerald-500"
                />
                Permanente
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[9px] text-slate-400 mb-0.5">
                  Início (vazio = sempre, XXXX ou DD/MM/AAAA)
                </label>
                <input
                  type="text"
                  value={validityStart}
                  onChange={(e) => setValidityStart(e.target.value)}
                  placeholder="Ex: 2008 ou 15/10/2008"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs focus:border-indigo-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-[9px] text-slate-400 mb-0.5">
                  Fim (XXXX, XXXX/XXXX ou vazio = Permanente)
                </label>
                <input
                  type="text"
                  value={isPermanent ? '' : validityEnd}
                  onChange={(e) => {
                    const v = e.target.value;
                    setValidityEnd(v);
                    setIsPermanent(v.trim() === '');
                  }}
                  placeholder={isPermanent ? 'Permanente (sem fim)' : 'Ex: 2018 ou 2018/2019'}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs focus:border-indigo-400 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-emerald-300">
                🏷️ Sigla em Letras (Sem Limite)
              </span>
              <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-700 text-[10px]">
                <button
                  type="button"
                  onClick={() => setAbbrevMode('custom')}
                  className={`px-2 py-0.5 rounded cursor-pointer font-bold ${
                    abbrevMode === 'custom' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  Definir Sigla
                </button>
                <button
                  type="button"
                  onClick={() => setAbbrevMode('keep_previous')}
                  className={`px-2 py-0.5 rounded cursor-pointer font-bold ${
                    abbrevMode === 'keep_previous'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300'
                  }`}
                >
                  Manter Anterior
                </button>
              </div>
            </div>

            {abbrevMode === 'custom' ? (
              <input
                type="text"
                value={abbrevText}
                onChange={(e) => setAbbrevText(e.target.value)}
                placeholder="Ex: BRST, CEST, ARG, VERÃO..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-emerald-300 font-bold text-xs focus:border-emerald-400 outline-none"
              />
            ) : (
              <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-amber-300">
                Manterá automaticamente a sigla do fuso anterior vigente.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {editingEntryId && (
            <button
              type="button"
              onClick={() => resetEntryForm()}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
            >
              Cancelar Edição
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveEntryToTable}
            className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow"
          >
            {editingEntryId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {editingEntryId ? 'Salvar Linha Editada' : 'Adicionar à Tabela'}
          </button>
        </div>
      </div>

      {/* 5. Tabela Completa de Variações Sazonais & Mudanças de Horário */}
      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-white">
            📋 Tabela de Variações Sazonais &amp; Mudanças ({draft.entries.length})
          </h3>
          {feedbackMsg && (
            <span className="text-[11px] text-emerald-300 font-bold">{feedbackMsg}</span>
          )}
        </div>

        {draft.entries.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-400 bg-slate-900/60 rounded-lg border border-slate-800">
            Nenhuma regra na tabela ainda. Usa apenas o Fuso Inicial ({draft.initialAbbrev} · UTC
            {draft.initialOffsetHms}) ou adicione regras acima!
          </div>
        ) : (
          <div className={`overflow-x-auto ${compact ? 'max-h-56' : 'max-h-72'} overflow-y-auto`}>
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[10px]">
                  <th className="py-1.5 px-2">Ativo</th>
                  <th className="py-1.5 px-2">Tipo</th>
                  <th className="py-1.5 px-2">Período / Regra</th>
                  <th className="py-1.5 px-2">Desvio / UTC</th>
                  <th className="py-1.5 px-2">Vigência</th>
                  <th className="py-1.5 px-2">Sigla</th>
                  <th className="py-1.5 px-2 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {draft.entries.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className={`${
                      editingEntryId === entry.id
                        ? 'bg-amber-500/10'
                        : entry.enabled
                          ? 'hover:bg-slate-900/70'
                          : 'opacity-50'
                    }`}
                  >
                    <td className="py-2 px-2">
                      <input
                        type="checkbox"
                        checked={entry.enabled}
                        onChange={() => handleToggleEntry(entry.id)}
                        className="accent-emerald-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          entry.kind === 'seasonal'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        }`}
                      >
                        {entry.kind === 'seasonal' ? '🌿 Sazonal' : '🔄 Mudança'}
                      </span>
                      {entry.label && (
                        <div className="text-[10px] text-slate-300 mt-0.5">{entry.label}</div>
                      )}
                    </td>
                    <td className="py-2 px-2 text-[10px] text-slate-200 min-w-[210px]">
                      {entry.kind === 'seasonal' ? (
                        <div className="space-y-0.5">
                          <div>
                            <span className="text-emerald-400">Início:</span>{' '}
                            {formatCustomSeasonalEndpointLabel(entry.startRule)}
                          </div>
                          <div>
                            <span className="text-rose-400">Fim:</span>{' '}
                            {formatCustomSeasonalEndpointLabel(entry.endRule)}
                          </div>
                        </div>
                      ) : (
                        <div>
                          A partir de <strong>{entry.effectiveDateStr}</strong> às{' '}
                          <strong>{entry.effectiveTimeStr}</strong> (
                          {entry.timeBasis === 'utc' ? 'UTC' : 'Local'})
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap font-bold">
                      {entry.kind === 'seasonal' ? (
                        <span className="text-amber-300">
                          {entry.deltaMinutes >= 0 ? `+${entry.deltaMinutes}` : entry.deltaMinutes}{' '}
                          min
                        </span>
                      ) : (
                        <span className="text-sky-300">UTC{entry.newOffsetHms}</span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-[10px] text-indigo-200 whitespace-nowrap">
                      {formatCustomValidityLabel(entry.validity)}
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      {entry.abbrevMode === 'keep_previous' ? (
                        <span className="text-[10px] text-slate-400 italic">Manter anterior</span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                          {entry.abbrev || '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleLoadEntryIntoForm(entry)}
                          className="p-1 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-300 cursor-pointer"
                          title="Editar esta linha"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveEntry(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Mover para cima"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveEntry(idx, 1)}
                          disabled={idx === draft.entries.length - 1}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Mover para baixo"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="p-1 rounded bg-slate-800 hover:bg-rose-600 text-rose-400 hover:text-white cursor-pointer"
                          title="Excluir linha"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ações Finais */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={handleSaveOneByOneOnly}
          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Salvar na Lista (Um por Um)
        </button>

        <div className="flex items-center gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
            >
              Fechar
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              handleSaveAndApply();
              onClose?.();
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <Check className="w-4 h-4" />
            Salvar &amp; Aplicar Fuso Próprio
          </button>
        </div>
      </div>
    </div>
  );
};

interface CustomTimezoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfile?: CustomOwnTimezoneProfile;
  referenceDate: Date;
  latitude?: number;
  longitude?: number;
  currentPlaceName?: string;
  currentOffsetHours?: number;
  currentAbbrev?: string;
  onApplyProfile: (
    profile: CustomOwnTimezoneProfile,
    jumpToDate?: Date,
    jumpCoords?: { lat: number; lon: number }
  ) => void;
  onOpenMapToDrawTerritory?: (profile: CustomOwnTimezoneProfile) => void;
}

export const CustomTimezoneModal: React.FC<CustomTimezoneModalProps> = ({
  isOpen,
  onClose,
  initialProfile,
  referenceDate,
  latitude,
  longitude,
  currentPlaceName,
  currentOffsetHours,
  currentAbbrev,
  onApplyProfile,
  onOpenMapToDrawTerritory,
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-auto relative w-full max-w-4xl bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-4 py-3 bg-slate-950/95 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 text-base">
              🛠️
            </div>
            <div>
              <h2 className="text-sm font-bold text-white font-mono">
                Fuso Horário Próprio por Local — Abrangência Opcional, Desenhada &amp; Tabela
              </h2>
              <p className="text-[11px] text-slate-400 font-mono">
                Salve um por um por local, torne a abrangência opcional, escreva ou desenhe o território com o meridiano no mapa.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <CustomTimezoneEditorPanel
            initialProfile={initialProfile}
            referenceDate={referenceDate}
            latitude={latitude}
            longitude={longitude}
            currentPlaceName={currentPlaceName}
            currentOffsetHours={currentOffsetHours}
            currentAbbrev={currentAbbrev}
            onApplyProfile={onApplyProfile}
            onOpenMapToDrawTerritory={onOpenMapToDrawTerritory}
            onClose={onClose}
          />
        </div>
      </div>
    </div>
  );
};
