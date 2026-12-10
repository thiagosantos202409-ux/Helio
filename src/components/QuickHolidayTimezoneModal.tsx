import React, { useState, useMemo } from 'react';
import {
  X,
  Clock,
  Globe,
  Calendar,
  Sparkles,
  CheckCircle2,
  Settings,
  Plus,
  Trash2,
  RefreshCw,
  MapPin,
  Volume2,
} from 'lucide-react';
import { SolarInputParameters, SolarCalculationResult, TimezoneSystemMode } from '../types/solar';
import {
  CustomSeasonalCalendarConfig,
  BuiltinSeasonalHolidayId,
  CustomSeasonalHolidayEntry,
  BUILTIN_HOLIDAY_META,
  loadCustomSeasonalCalendarConfig,
  saveCustomSeasonalCalendarConfig,
  setActiveSeasonalCalendarConfig,
  DEFAULT_SEASONAL_CALENDAR_CONFIG,
  FireworkCaliber,
} from '../services/seasonalFestivalsService';
import { COMPUTER_TIMEZONES, COMPUTER_TZ_STATS } from '../data/ianaComputerTimezones';
import { getHistoricalTimezoneOffset, findNextDstTransition } from '../engine/solarEngine';
import { getTimezonePronunciation, speakTimezonePronunciation } from '../data/timezonePronunciations';

interface QuickHolidayTimezoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  solarParams: SolarInputParameters;
  solarResults: SolarCalculationResult;
  onUpdateParams: (newParams: Partial<SolarInputParameters>) => void;
  seasonalCalendarConfig: CustomSeasonalCalendarConfig;
  onChangeSeasonalCalendarConfig: (next: CustomSeasonalCalendarConfig) => void;
  initialTab?: 'holidays' | 'timezone';
}

export const QuickHolidayTimezoneModal: React.FC<QuickHolidayTimezoneModalProps> = ({
  isOpen,
  onClose,
  solarParams,
  solarResults,
  onUpdateParams,
  seasonalCalendarConfig,
  onChangeSeasonalCalendarConfig,
  initialTab = 'holidays',
}) => {
  const [activeTab, setActiveTab] = useState<'holidays' | 'timezone'>(initialTab);
  const [tzSearchQuery, setTzSearchQuery] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayEmoji, setNewHolidayEmoji] = useState('🎊');
  const [newStartMonth, setNewStartMonth] = useState(1);
  const [newStartDay, setNewStartDay] = useState(1);
  const [newEndMonth, setNewEndMonth] = useState(1);
  const [newEndDay, setNewEndDay] = useState(2);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleUpdateBuiltin = (id: BuiltinSeasonalHolidayId, partial: Partial<CustomSeasonalCalendarConfig['builtins'][BuiltinSeasonalHolidayId]>) => {
    const next: CustomSeasonalCalendarConfig = {
      ...seasonalCalendarConfig,
      builtins: {
        ...seasonalCalendarConfig.builtins,
        [id]: {
          ...seasonalCalendarConfig.builtins[id],
          ...partial,
        },
      },
    };
    onChangeSeasonalCalendarConfig(next);
    saveCustomSeasonalCalendarConfig(next);
    setActiveSeasonalCalendarConfig(next);
    triggerSuccess('Feriado sazonal atualizado com sucesso!');
  };

  const handleAddCustomHoliday = () => {
    if (!newHolidayName.trim()) return;
    const entry: CustomSeasonalHolidayEntry = {
      id: `custom_${Date.now()}`,
      name: newHolidayName.trim(),
      badgeEmoji: newHolidayEmoji || '🎊',
      enabled: true,
      startMonth: newStartMonth,
      startDay: newStartDay,
      endMonth: newEndMonth,
      endDay: newEndDay,
      lightColors: [0xfacc15, 0x38bdf8, 0xf43f5e],
      lightPattern: 'pulse',
      lightBrightness: 1.0,
      fireworksEnabled: true,
      fireworksStartHour: 18,
      fireworksEndHour: 23,
      fireworksIntensity: 0.85,
      maxCaliber: 'hiper',
      applyGlobally: true,
    };
    const next: CustomSeasonalCalendarConfig = {
      ...seasonalCalendarConfig,
      customHolidays: [...seasonalCalendarConfig.customHolidays, entry],
    };
    onChangeSeasonalCalendarConfig(next);
    saveCustomSeasonalCalendarConfig(next);
    setActiveSeasonalCalendarConfig(next);
    setNewHolidayName('');
    triggerSuccess('Novo feriado personalizado adicionado!');
  };

  const handleDeleteCustomHoliday = (id: string) => {
    const next: CustomSeasonalCalendarConfig = {
      ...seasonalCalendarConfig,
      customHolidays: seasonalCalendarConfig.customHolidays.filter((h) => h.id !== id),
    };
    onChangeSeasonalCalendarConfig(next);
    saveCustomSeasonalCalendarConfig(next);
    setActiveSeasonalCalendarConfig(next);
    triggerSuccess('Feriado personalizado removido.');
  };

  const handleRestoreDefaultCalendar = () => {
    const def = JSON.parse(JSON.stringify(DEFAULT_SEASONAL_CALENDAR_CONFIG)) as CustomSeasonalCalendarConfig;
    onChangeSeasonalCalendarConfig(def);
    saveCustomSeasonalCalendarConfig(def);
    setActiveSeasonalCalendarConfig(def);
    triggerSuccess('Calendário sazonal restaurado para o padrão.');
  };

  const filteredComputerZones = useMemo(() => {
    const q = tzSearchQuery.trim().toLowerCase();
    if (!q) return COMPUTER_TIMEZONES.slice(0, 36);
    return COMPUTER_TIMEZONES.filter(
      (z) =>
        z.id.toLowerCase().includes(q) ||
        z.cityName.toLowerCase().includes(q) ||
        z.countryName.toLowerCase().includes(q) ||
        z.comment.toLowerCase().includes(q)
    ).slice(0, 50);
  }, [tzSearchQuery]);

  const targetTz = solarResults.historicalTimezoneInfo?.timeZoneId || solarParams.timeZoneId || 'UTC';
  const pron = getTimezonePronunciation(
    targetTz,
    solarResults.historicalTimezoneInfo?.timezoneAbbrev || `UTC${solarParams.civilTimezoneOffset >= 0 ? '+' : ''}${solarParams.civilTimezoneOffset}`,
    solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset,
    solarParams.referenceDate
  );

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-auto relative w-full max-w-3xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden text-slate-100 font-sans"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Painel de Configuração Rápida</h2>
              <p className="text-xs text-slate-400 font-mono">
                Customização de Feriados Sazonais & Fuso Horário Oficial Local
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {successMsg && (
          <div className="px-4 py-2 bg-emerald-500/20 border-b border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-5 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('holidays')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'holidays'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Calendário de Feriados Sazonais ({BUILTIN_HOLIDAY_META.length + seasonalCalendarConfig.customHolidays.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('timezone')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'timezone'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Fuso Horário Oficial & UTC ({targetTz})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'holidays' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider">Configuração de Feriados & Festivais</h3>
                  <p className="text-[11px] text-slate-400">Ative, desative ou ajuste datas e intensidade de fogos para cada feriado oficial ou crie seus próprios feriados.</p>
                </div>
                <button
                  type="button"
                  onClick={handleRestoreDefaultCalendar}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                  <span>Restaurar Padrão</span>
                </button>
              </div>

              {/* Builtin Holidays List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase font-mono">Feriados Oficiais Pré-Configurados:</h4>
                <div className="grid grid-cols-1 gap-2.5">
                  {BUILTIN_HOLIDAY_META.map((meta) => {
                    const over = seasonalCalendarConfig.builtins[meta.id] || { enabled: true, fireworksMode: 'auto' };
                    return (
                      <div
                        key={meta.id}
                        className={`p-3 rounded-xl border transition-all flex flex-wrap items-center justify-between gap-3 ${
                          over.enabled !== false
                            ? 'bg-slate-950/70 border-slate-800/90 shadow-sm'
                            : 'bg-slate-950/30 border-slate-900 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{meta.defaultEmoji}</span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{meta.defaultName}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                                {meta.defaultRangeLabel}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400">{meta.regionalNote}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                            <span className="text-[10px] text-slate-400">Modo Fogos:</span>
                            <select
                              value={over.fireworksMode || 'auto'}
                              onChange={(e) =>
                                handleUpdateBuiltin(meta.id, {
                                  fireworksMode: e.target.value as 'auto' | 'always_on' | 'off',
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300 cursor-pointer"
                            >
                              <option value="auto">Automático (Data)</option>
                              <option value="always_on">Sempre Ativo</option>
                              <option value="off">Desligado</option>
                            </select>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleUpdateBuiltin(meta.id, { enabled: over.enabled === false })}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                              over.enabled !== false
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                            }`}
                          >
                            {over.enabled !== false ? 'Ativo' : 'Inativo'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Add Custom Holiday Section */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-amber-300 uppercase font-mono flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-amber-400" /> Adicionar Feriado Personalizado:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Nome do Feriado</label>
                    <input
                      type="text"
                      placeholder="Ex: Aniversário da Cidade"
                      value={newHolidayName}
                      onChange={(e) => setNewHolidayName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Emoji</label>
                    <input
                      type="text"
                      value={newHolidayEmoji}
                      onChange={(e) => setNewHolidayEmoji(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleAddCustomHoliday}
                      disabled={!newHolidayName.trim()}
                      className="w-full px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                    >
                      Adicionar Feriado
                    </button>
                  </div>
                </div>
              </div>

              {/* Custom Holidays list */}
              {seasonalCalendarConfig.customHolidays.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase font-mono">Feriados Personalizados Criados:</h4>
                  <div className="space-y-2">
                    {seasonalCalendarConfig.customHolidays.map((ch) => (
                      <div key={ch.id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{ch.badgeEmoji}</span>
                          <div>
                            <span className="text-xs font-bold text-white">{ch.name}</span>
                            <span className="ml-2 text-[10px] font-mono text-amber-300">
                              ({String(ch.startDay).padStart(2, '0')}/{String(ch.startMonth).padStart(2, '0')} a {String(ch.endDay).padStart(2, '0')}/{String(ch.endMonth).padStart(2, '0')})
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomHoliday(ch.id)}
                          className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/35 transition-colors cursor-pointer"
                          title="Remover feriado"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Timezone & UTC status card */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-amber-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold text-xs">
                      {pron.abbrev}
                    </span>
                    <span className="text-sm font-bold text-white">{pron.fullNamePt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakTimezonePronunciation(pron)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Ouvir Pronúncia
                  </button>
                </div>
                <div className="text-xs text-slate-300 font-mono flex flex-wrap items-center gap-3">
                  <span>Fuso ID: <strong className="text-white">{targetTz}</strong></span>
                  <span>·</span>
                  <span>Deslocamento UTC: <strong className="text-emerald-300">UTC{solarResults.historicalTimezoneInfo?.offsetHours !== undefined ? (solarResults.historicalTimezoneInfo.offsetHours >= 0 ? `+${solarResults.historicalTimezoneInfo.offsetHours}` : solarResults.historicalTimezoneInfo.offsetHours) : (solarParams.civilTimezoneOffset >= 0 ? `+${solarParams.civilTimezoneOffset}` : solarParams.civilTimezoneOffset)}</strong></span>
                  {solarResults.historicalTimezoneInfo?.isDst && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[10px]">
                      HORÁRIO DE VERÃO (DST) ATIVO
                    </span>
                  )}
                </div>
              </div>

              {/* Search & Select IANA Computer Timezone */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-300 uppercase font-mono flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-emerald-400" /> Selecionar Fuso Oficial IANA ({COMPUTER_TZ_STATS.totalOptions} opções):
                  </h4>
                  <div className="w-64">
                    <input
                      type="text"
                      placeholder="Pesquisar cidade ou fuso..."
                      value={tzSearchQuery}
                      onChange={(e) => setTzSearchQuery(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                  {filteredComputerZones.map((z) => {
                    const isSelected = z.id === targetTz;
                    const resolved = getHistoricalTimezoneOffset(z.id, solarParams.referenceDate);
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => {
                          onUpdateParams({
                            timeZoneId: z.id,
                            civilTimezoneOffset: resolved.offsetHours,
                            timezoneSystemMode: 'noaa_official',
                            autoHistoricalTimezone: true,
                            ...(z.latitude !== null && z.longitude !== null
                              ? { latitude: z.latitude, longitude: z.longitude }
                              : {}),
                          });
                          triggerSuccess(`Fuso alterado para ${z.id}!`);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{z.flagEmoji}</span>
                            <span className="text-xs font-bold truncate text-white">{z.cityName}</span>
                            <span className="text-[10px] text-slate-400">({z.countryCode})</span>
                          </div>
                          <p className="text-[10px] text-slate-400 truncate font-mono mt-0.5">{z.id}</p>
                        </div>
                        <div className="text-right shrink-0 font-mono text-[11px]">
                          <span className="text-emerald-300 font-bold">
                            UTC{resolved.offsetHours >= 0 ? `+${resolved.offsetHours}` : resolved.offsetHours}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 py-3.5 border-t border-slate-800 bg-slate-950/80">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
          >
            Concluir & Aplicar
          </button>
        </div>
      </div>
    </div>
  );
};
