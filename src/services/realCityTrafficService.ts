export type RealCityTrafficLevel = 'baixo' | 'medio' | 'alto' | 'extremo';

export type RealCityTrafficScheduleProfile = 'padrao' | 'espanha_resto' | 'galicia';

export type RealCityTrafficOverride = 'auto' | RealCityTrafficLevel;

export type RealCityTrafficDayType = 'weekday' | 'weekend';

export interface RealCityTrafficCounts {
  cars: number;
  buses: number;
  trucks: number;
  bikes: number;
  pedestrians: number;
  total: number;
}

export interface RealCityScheduleWindow {
  startHour: number;
  endHour: number;
  level: RealCityTrafficLevel;
  label: string;
  formattedRange: string;
}

export interface RealCityTrafficState {
  level: RealCityTrafficLevel;
  override: RealCityTrafficOverride;
  scheduleProfile: RealCityTrafficScheduleProfile;
  shiftHours: 0 | 1 | 2;
  dayType: RealCityTrafficDayType;
  dayOfWeekIndex: number;
  dayOfWeekLabel: string;
  localHourFraction: number;
  levelLabel: string;
  phaseLabel: string;
  profileLabel: string;
  carRatio: number;
  busRatio: number;
  truckRatio: number;
  bikeRatio: number;
  pedestrianRatio: number;
  speedMultiplier: number;
  congestionFactor: number;
  targetCounts: RealCityTrafficCounts;
  windows: RealCityScheduleWindow[];
}

export const REAL_CITY_TRAFFIC_POOL_CAPS = {
  cars: 140,
  buses: 28,
  trucks: 28,
  bikes: 48,
  pedestrians: 160,
} as const;

interface BaseScheduleSlot {
  start: number;
  end: number;
  level: RealCityTrafficLevel;
  label: string;
}

const WEEKDAY_BASE_SLOTS: BaseScheduleSlot[] = [
  { start: 0.0, end: 5.5, level: 'baixo', label: 'Madrugada tranquila' },
  { start: 5.5, end: 7.0, level: 'medio', label: 'Início do expediente & entregas' },
  { start: 7.0, end: 9.5, level: 'extremo', label: 'Horário de Pico da Manhã' },
  { start: 9.5, end: 12.0, level: 'alto', label: 'Fluxo comercial da manhã' },
  { start: 12.0, end: 14.0, level: 'extremo', label: 'Horário de Pico do Almoço' },
  { start: 14.0, end: 17.0, level: 'alto', label: 'Movimento comercial da tarde' },
  { start: 17.0, end: 19.5, level: 'extremo', label: 'Horário de Pico da Tarde' },
  { start: 19.5, end: 22.0, level: 'medio', label: 'Retorno noturno & serviços' },
  { start: 22.0, end: 24.0, level: 'baixo', label: 'Noite calma' },
];

const WEEKEND_BASE_SLOTS: BaseScheduleSlot[] = [
  { start: 0.0, end: 8.5, level: 'baixo', label: 'Manhã tranquila de fim de semana' },
  { start: 8.5, end: 11.5, level: 'medio', label: 'Passeio matinal, parques & bikes' },
  { start: 11.5, end: 15.5, level: 'alto', label: 'Almoço, compras & turismo' },
  { start: 15.5, end: 17.5, level: 'medio', label: 'Tarde moderada de lazer' },
  { start: 17.5, end: 21.5, level: 'extremo', label: 'Pico de Lazer & Noite de Fim de Semana' },
  { start: 21.5, end: 23.5, level: 'alto', label: 'Movimento noturno de fim de semana' },
  { start: 23.5, end: 24.0, level: 'baixo', label: 'Retorno tardio' },
];

const DAY_NAMES_PT = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export const TRAFFIC_LEVEL_META: Record<
  RealCityTrafficLevel,
  {
    label: string;
    shortLabel: string;
    carRatio: number;
    busRatio: number;
    truckRatio: number;
    bikeRatio: number;
    pedestrianRatio: number;
    speedMultiplier: number;
    congestionFactor: number;
  }
> = {
  baixo: {
    label: 'Baixo',
    shortLabel: 'Baixo',
    carRatio: 0.14,
    busRatio: 0.14,
    truckRatio: 0.18,
    bikeRatio: 0.14,
    pedestrianRatio: 0.12,
    speedMultiplier: 1.18,
    congestionFactor: 0.1,
  },
  medio: {
    label: 'Médio',
    shortLabel: 'Médio',
    carRatio: 0.42,
    busRatio: 0.46,
    truckRatio: 0.46,
    bikeRatio: 0.48,
    pedestrianRatio: 0.44,
    speedMultiplier: 0.96,
    congestionFactor: 0.36,
  },
  alto: {
    label: 'Alto',
    shortLabel: 'Alto',
    carRatio: 0.72,
    busRatio: 0.76,
    truckRatio: 0.78,
    bikeRatio: 0.74,
    pedestrianRatio: 0.76,
    speedMultiplier: 0.72,
    congestionFactor: 0.68,
  },
  extremo: {
    label: 'Extremo (Horário de Pico)',
    shortLabel: 'Extremo',
    carRatio: 1.0,
    busRatio: 1.0,
    truckRatio: 0.92,
    bikeRatio: 1.0,
    pedestrianRatio: 1.0,
    speedMultiplier: 0.44,
    congestionFactor: 0.95,
  },
};

export const SCHEDULE_PROFILE_META: Record<
  RealCityTrafficScheduleProfile,
  { shiftHours: 0 | 1 | 2; label: string; shortLabel: string; description: string }
> = {
  padrao: {
    shiftHours: 0,
    label: 'Padrão (0h)',
    shortLabel: 'Padrão',
    description: 'Horário convencional de trânsito e comércio local.',
  },
  espanha_resto: {
    shiftHours: 1,
    label: 'Resto da Espanha (+1h mais tarde)',
    shortLabel: 'Espanha (+1h)',
    description: 'Todos os horários de pico e circulação deslocados +1 hora.',
  },
  galicia: {
    shiftHours: 2,
    label: 'Galícia (+2h mais tarde)',
    shortLabel: 'Galícia (+2h)',
    description: 'Todos os horários de pico e circulação deslocados +2 horas (estilo galego).',
  },
};

function formatHourHHMM(h: number): string {
  const norm = ((h % 24) + 24) % 24;
  const hh = Math.floor(norm);
  const mm = Math.round((norm - hh) * 60);
  const finalH = mm >= 60 ? (hh + 1) % 24 : hh;
  const finalM = mm >= 60 ? 0 : mm;
  return `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
}

export function getShiftedScheduleWindows(
  dayType: RealCityTrafficDayType,
  scheduleProfile: RealCityTrafficScheduleProfile
): RealCityScheduleWindow[] {
  const shift = SCHEDULE_PROFILE_META[scheduleProfile].shiftHours;
  const baseSlots = dayType === 'weekend' ? WEEKEND_BASE_SLOTS : WEEKDAY_BASE_SLOTS;

  return baseSlots.map((slot) => {
    const startShifted = (slot.start + shift) % 24;
    const endShifted = (slot.end + shift) % 24;
    return {
      startHour: startShifted,
      endHour: endShifted,
      level: slot.level,
      label: slot.label,
      formattedRange: `${formatHourHHMM(startShifted)}–${formatHourHHMM(endShifted)}`,
    };
  });
}

export function evaluateRealCityTraffic(params: {
  localCivilDate: Date;
  scheduleProfile: RealCityTrafficScheduleProfile;
  override: RealCityTrafficOverride;
  atmosphereMode?: 'vida_real' | 'terror' | 'tranquilo' | 'nada';
}): RealCityTrafficState {
  const { localCivilDate, scheduleProfile, override, atmosphereMode = 'vida_real' } = params;
  const profileMeta = SCHEDULE_PROFILE_META[scheduleProfile];
  const shiftHours = profileMeta.shiftHours;

  const dayOfWeekIndex = localCivilDate.getUTCDay(); // 0 = Dom, 6 = Sáb
  const isWeekend = dayOfWeekIndex === 0 || dayOfWeekIndex === 6;
  const dayType: RealCityTrafficDayType = isWeekend ? 'weekend' : 'weekday';
  const dayOfWeekLabel = DAY_NAMES_PT[dayOfWeekIndex] || 'Dia';

  const localHourFraction =
    localCivilDate.getUTCHours() +
    localCivilDate.getUTCMinutes() / 60 +
    localCivilDate.getUTCSeconds() / 3600;

  // Map shifted local clock back onto base timetable
  const baseHour = (((localHourFraction - shiftHours) % 24) + 24) % 24;
  const slots = isWeekend ? WEEKEND_BASE_SLOTS : WEEKDAY_BASE_SLOTS;
  let matchedSlot = slots[0];
  for (let i = 0; i < slots.length; i++) {
    if (baseHour >= slots[i].start && baseHour < slots[i].end) {
      matchedSlot = slots[i];
      break;
    }
  }

  const activeLevel: RealCityTrafficLevel = override === 'auto' ? matchedSlot.level : override;
  const levelMeta = TRAFFIC_LEVEL_META[activeLevel];

  // Weekends naturally have more pedestrians & bikes and slightly fewer freight trucks
  const weekendCarMult = isWeekend ? 0.92 : 1.0;
  const weekendBusMult = isWeekend ? 0.72 : 1.0;
  const weekendTruckMult = isWeekend ? 0.35 : 1.0;
  const weekendBikeMult = isWeekend ? 1.25 : 1.0;
  const weekendPedMult = isWeekend ? 1.18 : 1.0;

  const zeroed = atmosphereMode === 'nada';
  const calmScale = atmosphereMode === 'tranquilo' ? 0.45 : 1.0;

  const carRatio = zeroed ? 0 : Math.min(1, levelMeta.carRatio * weekendCarMult * calmScale);
  const busRatio = zeroed ? 0 : Math.min(1, levelMeta.busRatio * weekendBusMult * calmScale);
  const truckRatio = zeroed ? 0 : Math.min(1, levelMeta.truckRatio * weekendTruckMult * calmScale);
  const bikeRatio = zeroed ? 0 : Math.min(1, levelMeta.bikeRatio * weekendBikeMult * calmScale);
  const pedestrianRatio = zeroed ? 0 : Math.min(1, levelMeta.pedestrianRatio * weekendPedMult * calmScale);

  const cars = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.cars * carRatio);
  const buses = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.buses * busRatio);
  const trucks = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.trucks * truckRatio);
  const bikes = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.bikes * bikeRatio);
  const pedestrians = Math.round(REAL_CITY_TRAFFIC_POOL_CAPS.pedestrians * pedestrianRatio);

  const windows = getShiftedScheduleWindows(dayType, scheduleProfile);

  return {
    level: activeLevel,
    override,
    scheduleProfile,
    shiftHours,
    dayType,
    dayOfWeekIndex,
    dayOfWeekLabel,
    localHourFraction,
    levelLabel: levelMeta.label,
    phaseLabel: override === 'auto' ? matchedSlot.label : `Manual (${levelMeta.label})`,
    profileLabel: profileMeta.label,
    carRatio,
    busRatio,
    truckRatio,
    bikeRatio,
    pedestrianRatio,
    speedMultiplier: levelMeta.speedMultiplier,
    congestionFactor: levelMeta.congestionFactor,
    targetCounts: {
      cars,
      buses,
      trucks,
      bikes,
      pedestrians,
      total: cars + buses + trucks + bikes + pedestrians,
    },
    windows,
  };
}
