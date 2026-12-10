import React from 'react';
import { CivilClockTransitionProtocolState } from '../engine/solarEngine';
import {
  BIG_BEN_RENOVATION_SLIDER_MAX_MS,
  BIG_BEN_RENOVATION_SLIDER_MIN_MS,
  BIG_BEN_RENOVATION_STAGE_PRESETS,
  evaluateBigBenRenovationState,
} from '../services/bigBenChimeService';

export interface ReformaSliderProps {
  localCivilTimeDate: Date;
  protocol?: CivilClockTransitionProtocolState;
  variant?: 'card' | 'compact';
  onSelectCivilMs: (utcCivilMs: number, speed?: number) => void;
}

const FACE_NAMES = ['Sul', 'Norte', 'Leste', 'Oeste'] as const;

export const ReformaSlider: React.FC<ReformaSliderProps> = ({
  localCivilTimeDate,
  protocol,
  variant = 'card',
  onSelectCivilMs,
}) => {
  const reno = evaluateBigBenRenovationState(localCivilTimeDate, protocol);
  const exposedFaces = FACE_NAMES.filter((_, i) => reno.dialScaffoldOpen[i]);
  const litFaces = FACE_NAMES.filter((_, i) => reno.faceLightsAllowed[i]);

  const currentMs = localCivilTimeDate.getTime();
  const sliderVal = Math.max(
    BIG_BEN_RENOVATION_SLIDER_MIN_MS,
    Math.min(BIG_BEN_RENOVATION_SLIDER_MAX_MS, currentMs)
  );

  const yyyy = localCivilTimeDate.getUTCFullYear();
  const mm = String(localCivilTimeDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(localCivilTimeDate.getUTCDate()).padStart(2, '0');
  const hh = String(localCivilTimeDate.getUTCHours()).padStart(2, '0');
  const min = String(localCivilTimeDate.getUTCMinutes()).padStart(2, '0');
  const curDateStr = `${dd}/${mm}/${yyyy} ${hh}:${min}`;
  const dateInputVal = `${yyyy}-${mm}-${dd}`;
  const timeInputVal = `${hh}:${min}`;
  const clampedDateInputVal =
    currentMs < BIG_BEN_RENOVATION_SLIDER_MIN_MS
      ? '2017-08-01'
      : currentMs > BIG_BEN_RENOVATION_SLIDER_MAX_MS
        ? '2022-11-30'
        : dateInputVal;

  const handleDatePickerChange = (rawDate: string) => {
    if (!rawDate) return;
    const parts = rawDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return;
    const [y, m, d] = parts;
    const targetMs = Date.UTC(
      y,
      m - 1,
      d,
      localCivilTimeDate.getUTCHours(),
      localCivilTimeDate.getUTCMinutes(),
      localCivilTimeDate.getUTCSeconds()
    );
    onSelectCivilMs(targetMs);
  };

  const handleTimePickerChange = (rawTime: string) => {
    if (!rawTime) return;
    const parts = rawTime.split(':').map(Number);
    if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return;
    const [targetH, targetMin] = parts;
    const targetMs = Date.UTC(
      localCivilTimeDate.getUTCFullYear(),
      localCivilTimeDate.getUTCMonth(),
      localCivilTimeDate.getUTCDate(),
      targetH,
      targetMin,
      0
    );
    onSelectCivilMs(targetMs);
  };

  const lightingText =
    reno.scaffoldingProgress > 0.005 ||
    reno.phaseTransitionCoveringActive ||
    reno.dstTransitionRenovationActive
      ? reno.phaseTransitionCoveringActive
        ? '100% DESLIGADA (-50m Mudança Fase)'
        : reno.dstTransitionRenovationActive && !reno.towerLightsAllowed
          ? '100% DESLIGADA (-5m Troca Horário)'
          : litFaces.length > 0
            ? `Ativa em: ${litFaces.join(', ')}`
            : '100% DESLIGADA (Sob Andaimes)'
      : 'Operação Normal';

  const getFaceBadgeSummary = (idx: number) => {
    const isOpen = reno.dialScaffoldOpen[idx];
    const isFrozen = reno.faceHandsFrozen[idx];
    const isBlue = reno.facePrussianBlue[idx];
    const colorTag = isBlue ? 'Azul Prússia' : 'Preto';
    if (!isOpen) {
      if (reno.phaseTransitionCoveringActive && reno.phaseTransitionAffectedFaces[idx]) {
        return { text: `Coberta (-50m Fase)`, active: false };
      }
      return { text: `Andaimes (00:00)`, active: false };
    }
    if (reno.faceHandsMode[idx] === 'dst_adjusting_5_2') {
      return { text: `Reajuste DST (-5m)`, active: true };
    }
    if (reno.faceHandsMode[idx] === 'dst_waiting_2_0') {
      return { text: `Fixo 1ºs (-2m)`, active: false };
    }
    if (!isFrozen) {
      return { text: `Ativa · ${colorTag}`, active: true };
    }
    if (reno.faceHandsMode[idx] === 'restarting_3h_2h30') {
      return { text: `Reajuste (-3h)`, active: false };
    }
    if (reno.faceHandsMode[idx] === 'frozen_post_exception') {
      return { text: `Imóvel (+48h)`, active: false };
    }
    return { text: `Aberta 00:00`, active: false };
  };

  if (variant === 'compact') {
    return (
      <div className="flex flex-col gap-1.5 pt-1.5 w-full border-t border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <span className="font-semibold text-orange-200">
            Reforma Elizabeth Tower (2017–2022):{' '}
            <span className="text-slate-200 font-normal">{reno.phaseLabel}</span>
          </span>
          <span className="font-mono text-slate-300">
            {curDateStr} · Andaimes {Math.round(reno.scaffoldingProgress * 100)}%
            {reno.renovationActive
              ? ` · Faces (${exposedFaces.length}): ${exposedFaces.length > 0 ? exposedFaces.join(', ') : 'Nenhuma'}`
              : ''}
            {' · '}
            {lightingText}
            {' · '}
            {reno.handsStatusLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[9.5px] font-mono text-slate-400 shrink-0">08/2017</span>
          <input
            type="range"
            min={BIG_BEN_RENOVATION_SLIDER_MIN_MS}
            max={BIG_BEN_RENOVATION_SLIDER_MAX_MS}
            step={1_800_000}
            value={sliderVal}
            onChange={(e) => onSelectCivilMs(Number(e.target.value))}
            className="w-full h-1.5 accent-orange-400 cursor-pointer bg-slate-800 rounded"
            aria-label="ReformaSlider: data histórica da reforma do Big Ben (2017–2022)"
          />
          <span className="text-[9.5px] font-mono text-slate-400 shrink-0">11/2022</span>
          <input
            type="date"
            min="2017-08-01"
            max="2022-11-30"
            value={clampedDateInputVal}
            onChange={(e) => handleDatePickerChange(e.target.value)}
            className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[9.5px] font-mono cursor-pointer shrink-0"
            title="Selecionar data histórica exata da reforma (Ago/2017 – Nov/2022)"
          />
          <input
            type="time"
            value={timeInputVal}
            onChange={(e) => handleTimePickerChange(e.target.value)}
            className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[9.5px] font-mono cursor-pointer shrink-0"
            title="Ajustar hora e minuto exatos (útil para -50m pré-fase ou -48h/-3h pré-exceção)"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {BIG_BEN_RENOVATION_STAGE_PRESETS.map((preset) => {
            const isActivePreset = Math.abs(currentMs - preset.utcCivilMs) < 3_600_000;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectCivilMs(preset.utcCivilMs, 1)}
                title={preset.label}
                className={`px-1.5 py-0.5 rounded border text-[9.5px] font-semibold cursor-pointer transition-colors ${
                  isActivePreset
                    ? 'bg-orange-500/25 border-orange-400 text-orange-100'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>

        {(reno.exceptionLabel || reno.phaseTransitionLabel) && (
          <div className="text-[10px] font-semibold text-amber-300">
            {reno.phaseTransitionLabel ?? reno.exceptionLabel}
            {!reno.phaseTransitionLabel && reno.dialWindowsOpenForException
              ? ' · Mostradores abertos (-48h a +48h · reajuste -3h a -2h30m · para -30m antes)'
              : ''}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-orange-500/35 bg-slate-950/85 px-2.5 py-2 text-[10px] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-bold text-orange-200">
          Reforma Elizabeth Tower (2017–2022):{' '}
          <span className="text-slate-200 font-normal">{reno.phaseLabel}</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-300 font-mono">
            {curDateStr} · Andaimes {Math.round(reno.scaffoldingProgress * 100)}% (Topo +1m)
          </span>
          <input
            type="date"
            min="2017-08-01"
            max="2022-11-30"
            value={clampedDateInputVal}
            onChange={(e) => handleDatePickerChange(e.target.value)}
            className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[9.5px] font-mono cursor-pointer"
            title="Selecionar data histórica exata da reforma (Ago/2017 – Nov/2022)"
          />
          <input
            type="time"
            value={timeInputVal}
            onChange={(e) => handleTimePickerChange(e.target.value)}
            className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[9.5px] font-mono cursor-pointer"
            title="Ajustar hora e minuto exatos (útil para -50m pré-fase ou -48h/-3h pré-exceção)"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-mono text-slate-300 border-y border-slate-800/80 py-1">
        <span>
          Faces Expostas:{' '}
          <strong className={exposedFaces.length > 0 ? 'text-sky-300' : 'text-slate-400'}>
            {exposedFaces.length > 0
              ? `${exposedFaces.length} lado${exposedFaces.length > 1 ? 's' : ''} (${exposedFaces.join(', ')})`
              : '0 lados (Encapsulado)'}
          </strong>
        </span>
        <span>
          Iluminação:{' '}
          <strong
            className={
              reno.towerLightsAllowed && !reno.phaseTransitionCoveringActive
                ? 'text-amber-300'
                : 'text-rose-400'
            }
          >
            {lightingText}
          </strong>
        </span>
        <span>
          Ponteiros:{' '}
          <strong className={reno.handsFrozen ? 'text-rose-300' : 'text-emerald-300'}>
            {reno.handsStatusLabel}
          </strong>
        </span>
      </div>

      {reno.renovationActive && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[9.5px] font-mono">
          {FACE_NAMES.map((faceName, idx) => {
            const summary = getFaceBadgeSummary(idx);
            return (
              <div
                key={faceName}
                className={`px-2 py-1 rounded border flex items-center justify-between gap-1 ${
                  summary.active
                    ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400'
                }`}
              >
                <span className="font-bold text-slate-200">{faceName}:</span>
                <span>{summary.text}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[9.5px] text-slate-400 font-mono">
          <span>2017-08-01</span>
          <span>ReformaSlider — Arraste entre Ago/2017 e Nov/2022</span>
          <span>2022-11-30</span>
        </div>
        <input
          type="range"
          min={BIG_BEN_RENOVATION_SLIDER_MIN_MS}
          max={BIG_BEN_RENOVATION_SLIDER_MAX_MS}
          step={1_800_000}
          value={sliderVal}
          onChange={(e) => onSelectCivilMs(Number(e.target.value))}
          className="w-full h-1.5 accent-orange-400 cursor-pointer bg-slate-800 rounded"
          aria-label="ReformaSlider: data histórica da reforma do Big Ben (2017–2022)"
        />
      </div>

      {(reno.exceptionLabel || reno.phaseTransitionLabel) && (
        <div className="text-amber-300 font-semibold">
          {reno.phaseTransitionLabel ?? reno.exceptionLabel}
          {!reno.phaseTransitionLabel && reno.dialWindowsOpenForException
            ? ' · Andaimes dos mostradores retirados (-48h a +48h · ajuste -3h a -2h30m · para -30m antes)'
            : ''}
        </div>
      )}

      <div className="flex flex-wrap gap-1">
        {BIG_BEN_RENOVATION_STAGE_PRESETS.map((preset) => {
          const isActivePreset = Math.abs(currentMs - preset.utcCivilMs) < 3_600_000;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectCivilMs(preset.utcCivilMs, 1)}
              title={preset.label}
              className={`px-1.5 py-0.5 rounded border text-[9.5px] font-semibold cursor-pointer transition-colors ${
                isActivePreset
                  ? 'bg-orange-500/25 border-orange-400 text-orange-100'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {preset.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
};
