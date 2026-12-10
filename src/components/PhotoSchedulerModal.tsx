import React, { useEffect, useState } from 'react';
import {
  Camera,
  Calendar,
  Clock,
  Crosshair,
  Download,
  Image as ImageIcon,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  X,
  ArrowUp,
  ArrowDown,
  Copy,
  CheckCircle2,
  Maximize2,
  MapPin,
} from 'lucide-react';
import {
  CustomCameraPose,
  PhotoScheduleCameraChoice,
  PhotoScheduleItem,
  PhotoSequenceConfig,
  SavedPhoto,
  VideoComparisonSlotConfig,
} from '../types/solar';
import {
  buildFourSeasonsPhotoSchedule,
  buildPhotoFilename,
  CAMERA_PRESET_OPTIONS,
  cloneCameraPose,
  formatUtcDateStr,
  formatUtcTimeStr,
  generatePhotoScheduleFromRange,
  getCameraChoiceLabel,
  MAX_PHOTO_SEQUENCE,
  parseUtcDateTimeInput,
  PHOTO_CITY_PRESETS,
  triggerPhotoDownload,
} from '../services/photoCaptureService';

interface PhotoSchedulerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentReferenceDate: Date;
  currentCameraPreset: PhotoScheduleCameraChoice;
  onGetCurrentCameraPose?: () => CustomCameraPose | null;
  onStartPhotoSequence: (config: PhotoSequenceConfig) => void;
  savedPhotosCount: number;
  onOpenGallery: () => void;
}

function renderCameraSelectOptions() {
  const customOpts = CAMERA_PRESET_OPTIONS.filter((o) => o.group === 'custom');
  const airGenOpts = CAMERA_PRESET_OPTIONS.filter((o) => o.group === 'air_general');
  const airCompassOpts = CAMERA_PRESET_OPTIONS.filter((o) => o.group === 'air_compass');
  const groundOpts = CAMERA_PRESET_OPTIONS.filter((o) => o.group === 'ground');

  return (
    <>
      <optgroup label="📍 Câmera Livre / Customizada">
        {customOpts.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </optgroup>
      <optgroup label="🌐 Geral & Aérea (Ar)">
        {airGenOpts.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </optgroup>
      <optgroup label="🧭 Direções no Ar (Elevadas)">
        {airCompassOpts.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </optgroup>
      <optgroup label="🚶 Direções no Chão (Rés do Solo)">
        {groundOpts.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </optgroup>
    </>
  );
}

const DEFAULT_CUSTOM_POSE: CustomCameraPose = {
  position: [0, 12, 22],
  target: [0, 1.5, 0],
};

export const PhotoSchedulerModal: React.FC<PhotoSchedulerModalProps> = ({
  isOpen,
  onClose,
  currentReferenceDate,
  currentCameraPreset,
  onGetCurrentCameraPose,
  onStartPhotoSequence,
  savedPhotosCount,
  onOpenGallery,
}) => {
  const [layoutMode, setLayoutMode] = useState<'single' | 'comparison4'>('single');

  // Batch schedule generator (UTC+0)
  const [genStartDate, setGenStartDate] = useState<string>(() =>
    formatUtcDateStr(currentReferenceDate.getTime())
  );
  const [genStartTime, setGenStartTime] = useState<string>('06:00:00');
  const [genEndDate, setGenEndDate] = useState<string>(() =>
    formatUtcDateStr(currentReferenceDate.getTime())
  );
  const [genEndTime, setGenEndTime] = useState<string>('18:00:00');
  const [genCount, setGenCount] = useState<number>(5);
  const [genCamera, setGenCamera] = useState<PhotoScheduleCameraChoice>(currentCameraPreset || 'free360');
  const [genCustomPose, setGenCustomPose] = useState<CustomCameraPose>(DEFAULT_CUSTOM_POSE);

  // Editable sequence list (1..20)
  const [shots, setShots] = useState<PhotoScheduleItem[]>(() => [
    {
      id: `init_${Date.now()}`,
      title: 'Foto 01',
      utcDateStr: formatUtcDateStr(currentReferenceDate.getTime()),
      utcTimeStr: formatUtcTimeStr(currentReferenceDate.getTime()),
      utcMs: currentReferenceDate.getTime(),
      camera: currentCameraPreset || 'free360',
    },
  ]);

  // Capture options
  const [selectedLocationId, setSelectedLocationId] = useState<string>('current');
  const [waitSeconds, setWaitSeconds] = useState<0 | 3 | 5>(5);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [includeTelemetryOverlay, setIncludeTelemetryOverlay] = useState<boolean>(true);
  const [autoDownload, setAutoDownload] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Comparison 4-quad slots (optional mode matching Vídeo 48% + Hora 10% no Meio)
  const [compSlots, setCompSlots] = useState<
    Array<{ title: string; dateStr: string; timeStr: string }>
  >([
    { title: 'Quadro 1', dateStr: '01/01/2027', timeStr: '12:00:00' },
    { title: 'Quadro 2', dateStr: '20/03/2027', timeStr: '12:00:00' },
    { title: 'Quadro 3', dateStr: '21/06/2027', timeStr: '12:00:00' },
    { title: 'Quadro 4', dateStr: '22/09/2027', timeStr: '12:00:00' },
  ]);
  const [compCamera, setCompCamera] = useState<PhotoScheduleCameraChoice>(currentCameraPreset || 'free360');
  const [compCustomPose, setCompCustomPose] = useState<CustomCameraPose>(DEFAULT_CUSTOM_POSE);

  // Sync live pose when opening modal
  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    const livePose = onGetCurrentCameraPose?.();
    if (livePose) {
      setGenCustomPose(livePose);
      setCompCustomPose(livePose);
    }
  }, [isOpen, onGetCurrentCameraPose]);

  if (!isOpen) return null;

  const captureCurrentCameraForGenerator = () => {
    const pose = onGetCurrentCameraPose?.();
    if (pose) {
      setGenCamera('custom');
      setGenCustomPose(pose);
      setErrorMsg(null);
    }
  };

  const captureCurrentCameraForShot = (shotId: string) => {
    const pose = onGetCurrentCameraPose?.();
    if (!pose) return;
    setShots((prev) =>
      prev.map((s) =>
        s.id === shotId ? { ...s, camera: 'custom', customPose: cloneCameraPose(pose) } : s
      )
    );
  };

  const handleGenerateFromSchedule = () => {
    const startMs = parseUtcDateTimeInput(genStartDate, genStartTime);
    const endMs = parseUtcDateTimeInput(genEndDate, genEndTime);
    if (startMs === null || endMs === null) {
      setErrorMsg('Cronograma UTC+0 inválido. Use o formato DD/MM/YYYY e HH:MM:SS.');
      return;
    }
    if (endMs < startMs) {
      setErrorMsg('No cronograma UTC+0, a data/hora final não pode ser anterior à inicial.');
      return;
    }
    const clampedCount = Math.max(1, Math.min(MAX_PHOTO_SEQUENCE, Math.round(genCount)));
    setGenCount(clampedCount);
    const generated = generatePhotoScheduleFromRange(
      startMs,
      endMs,
      clampedCount,
      genCamera,
      genCustomPose,
      'Foto'
    );
    setShots(generated);
    setErrorMsg(null);
  };

  const handleQuickPreset = (kind: 'now1' | 'seasons4' | 'day10' | 'full20') => {
    const refMs = currentReferenceDate.getTime();
    const dateStr = formatUtcDateStr(refMs);
    const year = currentReferenceDate.getUTCFullYear();
    const pose = genCamera === 'custom' ? genCustomPose : undefined;

    if (kind === 'now1') {
      const livePose = onGetCurrentCameraPose?.();
      setShots([
        {
          id: `now_${Date.now()}`,
          title: 'Captura Atual UTC+0',
          utcDateStr: dateStr,
          utcTimeStr: formatUtcTimeStr(refMs),
          utcMs: refMs,
          camera: genCamera,
          customPose: genCamera === 'custom' ? cloneCameraPose(livePose || genCustomPose) : undefined,
        },
      ]);
      setGenCount(1);
    } else if (kind === 'seasons4') {
      setShots(buildFourSeasonsPhotoSchedule(year, '12:00:00', genCamera, pose));
      setGenCount(4);
    } else if (kind === 'day10') {
      const sMs = parseUtcDateTimeInput(dateStr, '06:00:00') ?? refMs;
      const eMs = parseUtcDateTimeInput(dateStr, '18:00:00') ?? refMs + 12 * 3600_000;
      setGenStartDate(dateStr);
      setGenStartTime('06:00:00');
      setGenEndDate(dateStr);
      setGenEndTime('18:00:00');
      setGenCount(10);
      setShots(generatePhotoScheduleFromRange(sMs, eMs, 10, genCamera, pose, 'Sol'));
    } else {
      const sMs = parseUtcDateTimeInput(dateStr, '00:00:00') ?? refMs;
      const eMs = parseUtcDateTimeInput(dateStr, '23:00:00') ?? refMs + 23 * 3600_000;
      setGenStartDate(dateStr);
      setGenStartTime('00:00:00');
      setGenEndDate(dateStr);
      setGenEndTime('23:00:00');
      setGenCount(MAX_PHOTO_SEQUENCE);
      setShots(generatePhotoScheduleFromRange(sMs, eMs, MAX_PHOTO_SEQUENCE, genCamera, pose, '24h'));
    }
    setErrorMsg(null);
  };

  const handleAddShot = () => {
    if (shots.length >= MAX_PHOTO_SEQUENCE) {
      setErrorMsg(`Limite máximo de ${MAX_PHOTO_SEQUENCE} fotos na sequência atingido.`);
      return;
    }
    const last = shots[shots.length - 1];
    const nextMs = (last?.utcMs ?? currentReferenceDate.getTime()) + 3600_000;
    setShots((prev) => [
      ...prev,
      {
        id: `shot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: `Foto ${String(prev.length + 1).padStart(2, '0')}`,
        utcDateStr: formatUtcDateStr(nextMs),
        utcTimeStr: formatUtcTimeStr(nextMs),
        utcMs: nextMs,
        camera: last?.camera ?? genCamera,
        customPose:
          (last?.camera ?? genCamera) === 'custom'
            ? cloneCameraPose(last?.customPose || genCustomPose)
            : undefined,
      },
    ]);
    setErrorMsg(null);
  };

  const handleDuplicateShot = (idx: number) => {
    if (shots.length >= MAX_PHOTO_SEQUENCE) {
      setErrorMsg(`Limite máximo de ${MAX_PHOTO_SEQUENCE} fotos na sequência atingido.`);
      return;
    }
    const src = shots[idx];
    if (!src) return;
    const copy: PhotoScheduleItem = {
      ...src,
      id: `shot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${src.title} (Cópia)`,
      customPose: cloneCameraPose(src.customPose),
    };
    setShots((prev) => {
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next.slice(0, MAX_PHOTO_SEQUENCE);
    });
    setErrorMsg(null);
  };

  const handleDeleteShot = (shotId: string) => {
    if (shots.length <= 1) return;
    setShots((prev) => prev.filter((s) => s.id !== shotId));
  };

  const handleMoveShot = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= shots.length) return;
    setShots((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  const updateShot = (shotId: string, patch: Partial<PhotoScheduleItem>) => {
    setShots((prev) => prev.map((s) => (s.id === shotId ? { ...s, ...patch } : s)));
  };

  const handleStartCapture = () => {
    if (layoutMode === 'comparison4') {
      const builtSlots: VideoComparisonSlotConfig[] = [];
      for (let i = 0; i < 4; i++) {
        const sc = compSlots[i];
        const utcMs = parseUtcDateTimeInput(sc.dateStr, sc.timeStr);
        if (utcMs === null) {
          setErrorMsg(
            `No Quadro ${i + 1}, a data/hora UTC+0 está inválida. Use DD/MM/YYYY e HH:MM:SS.`
          );
          return;
        }
        builtSlots.push({
          id: (`slot${i + 1}`) as 'slot1' | 'slot2' | 'slot3' | 'slot4',
          title: sc.title.trim() || `Quadro ${i + 1}`,
          startDateStr: sc.dateStr,
          startTimeStr: sc.timeStr,
          endDateStr: sc.dateStr,
          endTimeStr: sc.timeStr,
          startMs: utcMs,
          endMs: utcMs,
        });
      }

      const masterShot: PhotoScheduleItem = {
        id: `comp4_${Date.now()}`,
        title: 'Comparação 4 Quadros (UTC+0)',
        utcDateStr: compSlots[0].dateStr,
        utcTimeStr: compSlots[0].timeStr,
        utcMs: builtSlots[0].startMs,
        camera: compCamera,
        customPose: compCamera === 'custom' ? cloneCameraPose(compCustomPose) : undefined,
      };

      const selectedCityOverride =
        selectedLocationId !== 'current'
          ? PHOTO_CITY_PRESETS.find((c) => c.id === selectedLocationId) || null
          : null;

      setErrorMsg(null);
      onStartPhotoSequence({
        layoutMode: 'comparison4',
        shots: [masterShot],
        waitSeconds,
        includeTelemetryOverlay,
        autoDownload,
        format,
        locationOverride: selectedCityOverride,
        comparisonCamera: compCamera,
        comparisonCustomPose: compCamera === 'custom' ? cloneCameraPose(compCustomPose) : undefined,
        comparisonSlots: builtSlots as [
          VideoComparisonSlotConfig,
          VideoComparisonSlotConfig,
          VideoComparisonSlotConfig,
          VideoComparisonSlotConfig
        ],
      });
      return;
    }

    if (shots.length === 0 || shots.length > MAX_PHOTO_SEQUENCE) {
      setErrorMsg(`A sequência deve ter entre 1 e ${MAX_PHOTO_SEQUENCE} fotos.`);
      return;
    }

    const validatedShots: PhotoScheduleItem[] = [];
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      const utcMs = parseUtcDateTimeInput(s.utcDateStr, s.utcTimeStr);
      if (utcMs === null) {
        setErrorMsg(
          `Foto #${i + 1}: Data ou Hora UTC+0 inválida ("${s.utcDateStr} ${s.utcTimeStr}"). Use DD/MM/YYYY e HH:MM:SS.`
        );
        return;
      }
      validatedShots.push({
        ...s,
        utcMs,
        customPose:
          s.camera === 'custom' ? cloneCameraPose(s.customPose || DEFAULT_CUSTOM_POSE) : undefined,
      });
    }

    const selectedCityOverride =
      selectedLocationId !== 'current'
        ? PHOTO_CITY_PRESETS.find((c) => c.id === selectedLocationId) || null
        : null;

    setErrorMsg(null);
    onStartPhotoSequence({
      layoutMode: 'single',
      shots: validatedShots,
      waitSeconds,
      includeTelemetryOverlay,
      autoDownload,
      format,
      locationOverride: selectedCityOverride,
    });
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-auto bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
      <div className="bg-slate-900 border border-sky-500/50 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-800 bg-slate-900/95 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/35">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Estúdio de Foto &amp; Sequência Programada</span>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-mono">
                  MÁX {MAX_PHOTO_SEQUENCE} FOTOS
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Tela Cheia · 16:9 · 1080p (1920×1080) · Data &amp; Hora UTC+0 · Posição da Câmera por Foto
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedPhotosCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGallery();
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Galeria ({savedPhotosCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Mode selector: Sequência 1..20 vs Comparação 4 Quadros */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setLayoutMode('single');
                setErrorMsg(null);
              }}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                layoutMode === 'single'
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>Sequência Programada (1 a {MAX_PHOTO_SEQUENCE} Fotos · UTC+0)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLayoutMode('comparison4');
                setErrorMsg(null);
              }}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                layoutMode === 'comparison4'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Comparação 4 Quadros (48% cada + Relógio UTC 10%)</span>
            </button>
          </div>

          {/* Local / Cidade da Captura (incluindo Rio Branco AC) */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Local / Cidade da Captura:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
              <button
                type="button"
                onClick={() => setSelectedLocationId('rio_branco')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  selectedLocationId === 'rio_branco'
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                🌳 Rio Branco (AC · UTC-5)
              </button>
              <select
                value={selectedLocationId}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:border-emerald-400 outline-none min-w-[230px]"
              >
                <option value="current">📍 Local Atual da Cena</option>
                {PHOTO_CITY_PRESETS.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {layoutMode === 'single' ? (
            <>
              {/* Cronograma Batch Generator */}
              <div className="bg-slate-950/80 border border-sky-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sky-300 font-bold text-xs uppercase tracking-wider">
                    <Calendar className="w-4 h-4" />
                    <span>Gerador Rápido por Cronograma (Horário UTC+0)</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickPreset('now1')}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      📸 1 Foto Agora
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickPreset('seasons4')}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold cursor-pointer"
                    >
                      🌱 4 Estações
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickPreset('day10')}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] font-semibold cursor-pointer"
                    >
                      ☀️ Dia Solar (10 Fotos)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickPreset('full20')}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 text-[11px] font-semibold cursor-pointer"
                    >
                      🌐 24h (20 Fotos Máx)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 font-mono">
                  <div>
                    <label className="text-[10px] text-slate-400 font-sans block mb-1">
                      Início UTC+0 (DD/MM/YYYY)
                    </label>
                    <input
                      type="text"
                      value={genStartDate}
                      onChange={(e) => setGenStartDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:border-sky-400 outline-none"
                      placeholder="01/01/2027"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-sans block mb-1">
                      Hora Início UTC+0 (HH:MM:SS)
                    </label>
                    <input
                      type="text"
                      value={genStartTime}
                      onChange={(e) => setGenStartTime(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:border-sky-400 outline-none"
                      placeholder="06:00:00"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-sans block mb-1">
                      Fim UTC+0 (DD/MM/YYYY)
                    </label>
                    <input
                      type="text"
                      value={genEndDate}
                      onChange={(e) => setGenEndDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:border-sky-400 outline-none"
                      placeholder="01/01/2027"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-sans block mb-1">
                      Hora Fim UTC+0 (HH:MM:SS)
                    </label>
                    <input
                      type="text"
                      value={genEndTime}
                      onChange={(e) => setGenEndTime(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:border-sky-400 outline-none"
                      placeholder="18:00:00"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-sans block mb-1">
                      Qtd. Fotos (1 a {MAX_PHOTO_SEQUENCE})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={MAX_PHOTO_SEQUENCE}
                      value={genCount}
                      onChange={(e) =>
                        setGenCount(
                          Math.max(1, Math.min(MAX_PHOTO_SEQUENCE, Number(e.target.value) || 1))
                        )
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-amber-300 font-bold focus:border-sky-400 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                  <div className="md:col-span-6">
                    <label className="text-[10px] text-slate-400 font-sans block mb-1">
                      Posição da Câmera Padrão do Lote
                    </label>
                    <select
                      value={genCamera}
                      onChange={(e) => setGenCamera(e.target.value as PhotoScheduleCameraChoice)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:border-sky-400 outline-none"
                    >
                      {renderCameraSelectOptions()}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <button
                      type="button"
                      onClick={captureCurrentCameraForGenerator}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-300 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      title="Capturar exatamente a posição e ângulo atuais da câmera 3D"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>Pegar Câmera Atual</span>
                    </button>
                  </div>
                  <div className="md:col-span-3">
                    <button
                      type="button"
                      onClick={handleGenerateFromSchedule}
                      className="w-full px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Gerar {genCount} Foto{genCount > 1 ? 's' : ''}</span>
                    </button>
                  </div>
                </div>

                {genCamera === 'custom' && (
                  <div className="bg-slate-900/90 border border-sky-500/30 rounded-xl p-2.5 text-[11px] font-mono text-slate-300 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      📍 Pose Customizada Capturada: Pos ({genCustomPose.position.join(', ')}) → Alvo (
                      {genCustomPose.target.join(', ')})
                    </span>
                    <span className="text-sky-400 text-[10px] font-sans">
                      Será aplicada ao gerar o lote
                    </span>
                  </div>
                )}
              </div>

              {/* Individual Editable Photo List (1..20) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">
                      Lista da Sequência de Fotos ({shots.length} / {MAX_PHOTO_SEQUENCE})
                    </span>
                    {shots.length >= MAX_PHOTO_SEQUENCE && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono font-bold">
                        Limite máximo de 20 fotos atingido
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddShot}
                    disabled={shots.length >= MAX_PHOTO_SEQUENCE}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      shots.length >= MAX_PHOTO_SEQUENCE
                        ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar Foto ({shots.length}/{MAX_PHOTO_SEQUENCE})</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {shots.map((shot, idx) => (
                    <div
                      key={shot.id}
                      className="bg-slate-950/90 border border-slate-800 hover:border-slate-700 rounded-xl p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                          <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-500/40 text-sky-300 font-mono font-bold text-[11px]">
                            #{String(idx + 1).padStart(2, '0')}
                          </span>
                          <input
                            type="text"
                            value={shot.title}
                            onChange={(e) => updateShot(shot.id, { title: e.target.value })}
                            placeholder={`Foto ${idx + 1}`}
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs font-semibold focus:border-sky-400 outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveShot(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-35 cursor-pointer"
                            title="Mover para cima"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveShot(idx, 1)}
                            disabled={idx === shots.length - 1}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-35 cursor-pointer"
                            title="Mover para baixo"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateShot(idx)}
                            disabled={shots.length >= MAX_PHOTO_SEQUENCE}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 disabled:opacity-35 cursor-pointer"
                            title="Duplicar foto"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteShot(shot.id)}
                            disabled={shots.length <= 1}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-rose-900/70 text-rose-300 disabled:opacity-35 cursor-pointer"
                            title="Remover foto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 font-mono">
                        <div className="sm:col-span-3">
                          <label className="text-[10px] text-slate-400 font-sans block mb-0.5">
                            Data UTC+0 (DD/MM/YYYY)
                          </label>
                          <input
                            type="text"
                            value={shot.utcDateStr}
                            onChange={(e) => updateShot(shot.id, { utcDateStr: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white focus:border-sky-400 outline-none"
                            placeholder="01/01/2027"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="text-[10px] text-slate-400 font-sans block mb-0.5">
                            Hora UTC+0 (HH:MM:SS)
                          </label>
                          <input
                            type="text"
                            value={shot.utcTimeStr}
                            onChange={(e) => updateShot(shot.id, { utcTimeStr: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white focus:border-sky-400 outline-none"
                            placeholder="12:00:00"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="text-[10px] text-slate-400 font-sans block mb-0.5">
                            Posição da Câmera
                          </label>
                          <select
                            value={shot.camera}
                            onChange={(e) => {
                              const cam = e.target.value as PhotoScheduleCameraChoice;
                              updateShot(shot.id, {
                                camera: cam,
                                customPose:
                                  cam === 'custom'
                                    ? cloneCameraPose(
                                        shot.customPose ||
                                          onGetCurrentCameraPose?.() ||
                                          DEFAULT_CUSTOM_POSE
                                      )
                                    : undefined,
                              });
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white focus:border-sky-400 outline-none"
                          >
                            {renderCameraSelectOptions()}
                          </select>
                        </div>
                        <div className="sm:col-span-2 flex items-end">
                          <button
                            type="button"
                            onClick={() => captureCurrentCameraForShot(shot.id)}
                            className="w-full px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-300 text-[11px] font-sans font-semibold flex items-center justify-center gap-1 cursor-pointer"
                            title="Usar a posição/ângulo atual da câmera 3D para esta foto"
                          >
                            <Crosshair className="w-3 h-3" />
                            <span>Atual</span>
                          </button>
                        </div>
                      </div>

                      {shot.camera === 'custom' && (
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5 pt-1 border-t border-slate-800/80 font-mono text-[10px]">
                          {(['Pos X', 'Pos Y', 'Pos Z'] as const).map((lbl, axisIdx) => {
                            const pose = shot.customPose || DEFAULT_CUSTOM_POSE;
                            return (
                              <div key={lbl}>
                                <label className="text-slate-400 block">{lbl}</label>
                                <input
                                  type="number"
                                  step="0.5"
                                  value={pose.position[axisIdx]}
                                  onChange={(e) => {
                                    const nextPos: [number, number, number] = [...pose.position] as [
                                      number,
                                      number,
                                      number
                                    ];
                                    nextPos[axisIdx] = Number(e.target.value) || 0;
                                    updateShot(shot.id, {
                                      customPose: { position: nextPos, target: [...pose.target] },
                                    });
                                  }}
                                  className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-sky-200 outline-none"
                                />
                              </div>
                            );
                          })}
                          {(['Alvo X', 'Alvo Y', 'Alvo Z'] as const).map((lbl, axisIdx) => {
                            const pose = shot.customPose || DEFAULT_CUSTOM_POSE;
                            return (
                              <div key={lbl}>
                                <label className="text-slate-400 block">{lbl}</label>
                                <input
                                  type="number"
                                  step="0.5"
                                  value={pose.target[axisIdx]}
                                  onChange={(e) => {
                                    const nextTgt: [number, number, number] = [...pose.target] as [
                                      number,
                                      number,
                                      number
                                    ];
                                    nextTgt[axisIdx] = Number(e.target.value) || 0;
                                    updateShot(shot.id, {
                                      customPose: { position: [...pose.position], target: nextTgt },
                                    });
                                  }}
                                  className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-amber-200 outline-none"
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* 4-Quad Comparison Photo Mode */
            <div className="bg-slate-950/80 border border-amber-500/35 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-amber-300 font-bold text-xs uppercase tracking-wider">
                  ⊞ Foto Comparação 4 Quadros (48% cada + Hora UTC+0 10% no Meio)
                </span>
                <div className="flex items-center gap-2">
                  <select
                    value={compCamera}
                    onChange={(e) => setCompCamera(e.target.value as PhotoScheduleCameraChoice)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs outline-none"
                  >
                    {renderCameraSelectOptions()}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const pose = onGetCurrentCameraPose?.();
                      if (pose) {
                        setCompCamera('custom');
                        setCompCustomPose(pose);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>Atual</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
                {compSlots.map((slot, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-amber-300 font-bold text-[11px] font-sans">
                        Quadro {i + 1} (48%)
                      </span>
                      <input
                        type="text"
                        value={slot.title}
                        onChange={(e) =>
                          setCompSlots((prev) =>
                            prev.map((s, idx) => (idx === i ? { ...s, title: e.target.value } : s))
                          )
                        }
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-white text-[11px] w-36 outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 font-sans block">
                          Data UTC+0 (DD/MM/YYYY)
                        </label>
                        <input
                          type="text"
                          value={slot.dateStr}
                          onChange={(e) =>
                            setCompSlots((prev) =>
                              prev.map((s, idx) =>
                                idx === i ? { ...s, dateStr: e.target.value } : s
                              )
                            )
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 font-sans block">
                          Hora UTC+0 (HH:MM:SS)
                        </label>
                        <input
                          type="text"
                          value={slot.timeStr}
                          onChange={(e) =>
                            setCompSlots((prev) =>
                              prev.map((s, idx) =>
                                idx === i ? { ...s, timeStr: e.target.value } : s
                              )
                            )
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Output & Wait Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3">
            <div>
              <label className="text-[11px] text-slate-300 font-bold block mb-1">
                Espera em Tela Cheia 16:9
              </label>
              <select
                value={waitSeconds}
                onChange={(e) => setWaitSeconds(Number(e.target.value) as 0 | 3 | 5)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs outline-none"
              >
                <option value={5}>5s Obrigatórios (Padrão Vídeo)</option>
                <option value={3}>3s Estabilização Rápida</option>
                <option value={0}>0s Captura Imediata</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-300 font-bold block mb-1">
                Formato da Imagem (1920×1080)
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs outline-none"
              >
                <option value="png">PNG 1080p (Sem Perdas)</option>
                <option value="jpeg">JPEG 1080p (Qualidade 95%)</option>
              </select>
            </div>
            <div className="flex flex-col justify-center gap-1.5 pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-200 text-[11px]">
                <input
                  type="checkbox"
                  checked={includeTelemetryOverlay}
                  onChange={(e) => setIncludeTelemetryOverlay(e.target.checked)}
                  className="accent-sky-400 w-3.5 h-3.5"
                />
                <span>Incluir HUD (UTC+0, Civil, Sol, Câmera)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-200 text-[11px]">
                <input
                  type="checkbox"
                  checked={autoDownload}
                  onChange={(e) => setAutoDownload(e.target.checked)}
                  className="accent-emerald-400 w-3.5 h-3.5"
                />
                <span>Baixar automaticamente + Salvar na Galeria</span>
              </label>
            </div>
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 text-xs font-semibold">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-800 bg-slate-900/95 shrink-0">
          <div className="text-[11px] font-mono text-slate-400">
            {layoutMode === 'comparison4'
              ? '1 Foto Comparação (4 Quadros) · 1920×1080'
              : `${shots.length} de ${MAX_PHOTO_SEQUENCE} Foto${shots.length > 1 ? 's' : ''} na Sequência · 1920×1080 · UTC+0`}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleStartCapture}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg flex items-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>
                {layoutMode === 'comparison4'
                  ? 'Tirar Foto 4 Quadros 1080p'
                  : shots.length === 1
                    ? 'Tirar 1 Foto Programada 1080p'
                    : `Capturar Sequência (${shots.length} Fotos)`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PhotoGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  photos: SavedPhoto[];
  onDeletePhoto: (id: string) => void;
  onClearAll?: () => void;
  onOpenScheduler: () => void;
}

export const PhotoGalleryModal: React.FC<PhotoGalleryModalProps> = ({
  isOpen,
  onClose,
  photos,
  onDeletePhoto,
  onClearAll,
  onOpenScheduler,
}) => {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [isDownloadingBatch, setIsDownloadingBatch] = useState<boolean>(false);

  if (!isOpen) return null;

  const selectedPhoto = photos.find((p) => p.id === selectedPhotoId) || null;

  const handleDownloadSingle = (photo: SavedPhoto, index: number) => {
    const ext = photo.format || 'png';
    const utcParts = (photo.utcDateTimeStr || '').split(' ');
    const filename =
      utcParts.length === 2
        ? buildPhotoFilename(
            photo.sequenceIndex || index + 1,
            photo.sequenceTotal || 1,
            utcParts[0],
            utcParts[1],
            ext
          )
        : `solar_foto_${photo.id}_1080p.${ext}`;
    triggerPhotoDownload(photo.dataUrl, filename);
  };

  const handleDownloadAll = async () => {
    if (photos.length === 0 || isDownloadingBatch) return;
    setIsDownloadingBatch(true);
    try {
      for (let i = 0; i < photos.length; i++) {
        handleDownloadSingle(photos[i], i);
        await new Promise((r) => window.setTimeout(r, 280));
      }
    } finally {
      setIsDownloadingBatch(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-auto bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/35">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Galeria de Fotos Capturadas ({photos.length})
              </h3>
              <p className="text-xs text-slate-400">
                Visualização 16:9 (1920×1080) com registros UTC+0, Hora Civil Local e Posição da Câmera
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenScheduler();
              }}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Nova Sequência</span>
            </button>
            {photos.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  void handleDownloadAll();
                }}
                disabled={isDownloadingBatch}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isDownloadingBatch ? 'Baixando...' : `Baixar Todas (${photos.length})`}</span>
              </button>
            )}
            {photos.length > 0 && onClearAll && (
              <button
                type="button"
                onClick={onClearAll}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-900/70 border border-slate-700 text-rose-300 text-xs font-bold cursor-pointer"
              >
                Limpar Tudo
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {photos.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center gap-3 text-slate-400">
              <Camera className="w-10 h-10 text-slate-600" />
              <div className="text-sm font-semibold text-slate-300">
                Nenhuma foto capturada ainda
              </div>
              <p className="text-xs max-w-md">
                Use o botão Foto no menu superior para programar uma foto única ou uma sequência de até{' '}
                {MAX_PHOTO_SEQUENCE} fotos por data/hora UTC+0 e posição da câmera.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoId(photo.id)}
                    className="relative aspect-video w-full bg-black group overflow-hidden cursor-pointer"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.title || `Foto ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                    />
                    <div className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-950/80 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </div>
                    {photo.sequenceTotal && photo.sequenceTotal > 1 && (
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-sky-600/90 text-white font-mono font-bold text-[10px]">
                        {photo.sequenceIndex}/{photo.sequenceTotal}
                      </div>
                    )}
                  </button>

                  <div className="p-3 space-y-1.5 text-[11px] flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="font-bold text-white flex items-center justify-between gap-2">
                        <span className="truncate">{photo.title || `Captura #${idx + 1}`}</span>
                        {typeof photo.solarAltitudeDeg === 'number' && (
                          <span className="text-amber-300 font-mono shrink-0">
                            ☀️ {photo.solarAltitudeDeg.toFixed(1)}°
                          </span>
                        )}
                      </div>
                      {photo.utcDateTimeStr && (
                        <div className="font-mono text-sky-300 flex items-center gap-1">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>UTC+0: {photo.utcDateTimeStr}</span>
                        </div>
                      )}
                      {photo.cameraLabel && (
                        <div className="text-slate-400 truncate">🎥 {photo.cameraLabel}</div>
                      )}
                      <div className="text-slate-500 text-[10px] truncate">
                        {photo.locationName} · {photo.dateStr}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(photo, idx)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Baixar {(photo.format || 'png').toUpperCase()}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePhoto(photo.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/70 text-rose-300 cursor-pointer"
                        title="Excluir foto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Zoom */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center p-4"
          onClick={() => setSelectedPhotoId(null)}
        >
          <div
            className="max-w-6xl w-full space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white text-xs">
              <div className="flex items-center gap-2 font-mono">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="font-bold">{selectedPhoto.title || 'Foto 1080p'}</span>
                {selectedPhoto.utcDateTimeStr && (
                  <span className="text-sky-300">· UTC+0 {selectedPhoto.utcDateTimeStr}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(selectedPhoto, 0)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPhotoId(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <img
              src={selectedPhoto.dataUrl}
              alt={selectedPhoto.title || 'Foto'}
              className="w-full max-h-[82vh] object-contain rounded-xl border border-slate-700 bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export { getCameraChoiceLabel };
