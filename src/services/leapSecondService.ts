export interface HistoricalLeapSecondEntry {
  index: number;
  dateStr: string;
  utcMs: number;
}

export const HISTORICAL_27_LEAP_SECONDS: HistoricalLeapSecondEntry[] = [
  { index: 1, dateStr: '30/06/1972', utcMs: Date.UTC(1972, 5, 30, 23, 59, 59) },
  { index: 2, dateStr: '31/12/1972', utcMs: Date.UTC(1972, 11, 31, 23, 59, 59) },
  { index: 3, dateStr: '31/12/1973', utcMs: Date.UTC(1973, 11, 31, 23, 59, 59) },
  { index: 4, dateStr: '31/12/1974', utcMs: Date.UTC(1974, 11, 31, 23, 59, 59) },
  { index: 5, dateStr: '31/12/1975', utcMs: Date.UTC(1975, 11, 31, 23, 59, 59) },
  { index: 6, dateStr: '31/12/1976', utcMs: Date.UTC(1976, 11, 31, 23, 59, 59) },
  { index: 7, dateStr: '31/12/1977', utcMs: Date.UTC(1977, 11, 31, 23, 59, 59) },
  { index: 8, dateStr: '31/12/1978', utcMs: Date.UTC(1978, 11, 31, 23, 59, 59) },
  { index: 9, dateStr: '31/12/1979', utcMs: Date.UTC(1979, 11, 31, 23, 59, 59) },
  { index: 10, dateStr: '30/06/1981', utcMs: Date.UTC(1981, 5, 30, 23, 59, 59) },
  { index: 11, dateStr: '30/06/1982', utcMs: Date.UTC(1982, 5, 30, 23, 59, 59) },
  { index: 12, dateStr: '30/06/1983', utcMs: Date.UTC(1983, 5, 30, 23, 59, 59) },
  { index: 13, dateStr: '30/06/1985', utcMs: Date.UTC(1985, 5, 30, 23, 59, 59) },
  { index: 14, dateStr: '31/12/1987', utcMs: Date.UTC(1987, 11, 31, 23, 59, 59) },
  { index: 15, dateStr: '31/12/1989', utcMs: Date.UTC(1989, 11, 31, 23, 59, 59) },
  { index: 16, dateStr: '31/12/1990', utcMs: Date.UTC(1990, 11, 31, 23, 59, 59) },
  { index: 17, dateStr: '30/06/1992', utcMs: Date.UTC(1992, 5, 30, 23, 59, 59) },
  { index: 18, dateStr: '30/06/1993', utcMs: Date.UTC(1993, 5, 30, 23, 59, 59) },
  { index: 19, dateStr: '30/06/1994', utcMs: Date.UTC(1994, 5, 30, 23, 59, 59) },
  { index: 20, dateStr: '31/12/1995', utcMs: Date.UTC(1995, 11, 31, 23, 59, 59) },
  { index: 21, dateStr: '30/06/1997', utcMs: Date.UTC(1997, 5, 30, 23, 59, 59) },
  { index: 22, dateStr: '31/12/1998', utcMs: Date.UTC(1998, 11, 31, 23, 59, 59) },
  { index: 23, dateStr: '31/12/2005', utcMs: Date.UTC(2005, 11, 31, 23, 59, 59) },
  { index: 24, dateStr: '31/12/2008', utcMs: Date.UTC(2008, 11, 31, 23, 59, 59) },
  { index: 25, dateStr: '30/06/2012', utcMs: Date.UTC(2012, 5, 30, 23, 59, 59) },
  { index: 26, dateStr: '30/06/2015', utcMs: Date.UTC(2015, 5, 30, 23, 59, 59) },
  { index: 27, dateStr: '31/12/2016', utcMs: Date.UTC(2016, 11, 31, 23, 59, 59) },
];

/** Vigência da Nova Regra Oficial (28ª CGPM): 20/05/2027 00:00:00 UTC — transição para Hora Bissexta (tolerância ±3600s) */
export const CGPM_LEAP_HOUR_EFFECTIVE_UTC_MS = Date.UTC(2027, 4, 20, 0, 0, 0);

export type LeapSecondDirection = 'positive_60' | 'negative_skip_59';
export type LeapHourDirection = 'positive_1h' | 'negative_skip_23h';

export interface CustomLeapSecondDateEntry {
  id: string;
  dateStr: string;
  utcMs: number;
  direction: LeapSecondDirection;
  label?: string;
}

export interface ScheduledLeapHourEntry {
  id: string;
  dateStr: string;
  /** Timestamp UTC de referência da transição:
   *  - positive_1h: 23:59:59 UTC do dia (insere 24:00:00..24:59:59 antes de 00:00:00)
   *  - negative_skip_23h: 22:59:59 UTC do dia (salta de 22:59:59 diretamente para 00:00:00) */
  utcMs: number;
  direction: LeapHourDirection;
  label?: string;
}

export interface AlternativeLeapCalendarConfig {
  /** Teste manual do UTC 23:59:60: insere 23:59:60 em toda transição de dia UTC apenas quando ligado para teste */
  utc235960TestEnabled: boolean;
  /** Ativa apenas datas confirmadas manualmente de segundo bissexto (sem regra periódica automática) */
  alternativeCalendarEnabled: boolean;
  /** Datas explícitas em que realmente exista um segundo bissexto declarado (vazio por padrão) */
  customDates: CustomLeapSecondDateEntry[];
  /** Nova Regra Prevista (vigência 20/05/2027): aplica Hora Bissexta apenas quando houver uma Hora Bissexta agendada/declarada */
  leapHourRuleEnabled: boolean;
  /** Horas Bissextas realmente agendadas/declaradas (vazio por padrão: se não houver, não aplica) */
  scheduledLeapHours: ScheduledLeapHourEntry[];
}

export const DEFAULT_ALTERNATIVE_LEAP_CALENDAR_CONFIG: AlternativeLeapCalendarConfig = {
  utc235960TestEnabled: false,
  alternativeCalendarEnabled: false,
  customDates: [],
  leapHourRuleEnabled: true,
  scheduledLeapHours: [],
};

let _activeLeapCalendarConfig: AlternativeLeapCalendarConfig = {
  ...DEFAULT_ALTERNATIVE_LEAP_CALENDAR_CONFIG,
};

export function setActiveAlternativeLeapCalendarConfig(cfg: AlternativeLeapCalendarConfig) {
  _activeLeapCalendarConfig = cfg;
}

export function getActiveAlternativeLeapCalendarConfig(): AlternativeLeapCalendarConfig {
  return _activeLeapCalendarConfig;
}

function daysInUtcMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

export function buildLeapRuleUtcMs(year: number, month1Based: number, day: number, hour = 23, minute = 59, second = 59): number {
  const m = Math.max(1, Math.min(12, Math.round(month1Based)));
  const maxD = daysInUtcMonth(year, m);
  const d = Math.max(1, Math.min(maxD, Math.round(day)));
  return Date.UTC(year, m - 1, d, hour, minute, second);
}

export function parseDDMMYYYYToUtcLeapMs(dateStr: string): number | null {
  const clean = dateStr.trim();
  const m = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (!m) return null;
  const dd = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const yyyy = parseInt(m[3], 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 1900 || yyyy > 2999) return null;
  const maxD = daysInUtcMonth(yyyy, mm);
  if (dd > maxD) return null;
  return Date.UTC(yyyy, mm - 1, dd, 23, 59, 59);
}

export function parseDDMMYYYYToUtcLeapHourMs(
  dateStr: string,
  direction: LeapHourDirection = 'positive_1h'
): number | null {
  const base59 = parseDDMMYYYYToUtcLeapMs(dateStr);
  if (base59 === null) return null;
  if (direction === 'negative_skip_23h') {
    const d = new Date(base59);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 22, 59, 59);
  }
  return base59;
}

export interface ScheduledLeapEvent {
  dateStr: string;
  utcMs: number;
  direction: LeapSecondDirection;
  source: 'historical' | 'daily_utc_test' | 'confirmed_date';
  label: string;
}

/**
 * Verifica se há segundo bissexto realmente existente ou em modo de teste manual para o instante UTC.
 * Não existe regra automática periódica de segundo bissexto positivo ou negativo:
 * se não houver evento real/confirmado na data (nem teste manual ativo), retorna null.
 */
export function findScheduledLeapEventForUtcMs(
  utcMs: number,
  cfg: AlternativeLeapCalendarConfig = _activeLeapCalendarConfig
): ScheduledLeapEvent | null {
  // 1. Os 27 segundos bissextos históricos reais (1972–2016)
  for (const ls of HISTORICAL_27_LEAP_SECONDS) {
    const diff = utcMs - ls.utcMs;
    if (diff >= 0 && diff < 1000) {
      return {
        dateStr: ls.dateStr,
        utcMs: ls.utcMs,
        direction: 'positive_60',
        source: 'historical',
        label: `Histórico #${ls.index} (${ls.dateStr})`,
      };
    }
  }

  // 2. Datas confirmadas explicitamente (apenas se realmente existir segundo bissexto declarado naquela data)
  if (cfg.alternativeCalendarEnabled && cfg.customDates.length > 0) {
    for (const c of cfg.customDates) {
      if (utcMs >= c.utcMs && utcMs < c.utcMs + 1000) {
        return {
          dateStr: c.dateStr,
          utcMs: c.utcMs,
          direction: c.direction,
          source: 'confirmed_date',
          label: c.label || `Confirmado (${c.dateStr})`,
        };
      }
    }
  }

  // 3. Teste manual do UTC 23:59:60 (somente quando o botão de teste está ligado)
  if (cfg.utc235960TestEnabled) {
    const d = new Date(utcMs);
    const yyyy = d.getUTCFullYear();
    const mm = d.getUTCMonth() + 1;
    const dd = d.getUTCDate();
    const dayLeapMs = Date.UTC(yyyy, mm - 1, dd, 23, 59, 59);
    const diffDay = utcMs - dayLeapMs;
    if (diffDay >= 0 && diffDay < 1000) {
      const dateStr = `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yyyy}`;
      return {
        dateStr,
        utcMs: dayLeapMs,
        direction: 'positive_60',
        source: 'daily_utc_test',
        label: `Teste UTC 23:59:60 (${dateStr})`,
      };
    }
  }

  return null;
}

/**
 * Retorna o estado do segundo bissexto em um instante UTC:
 * 0 = segundo normal (nenhum segundo bissexto aplicado)
 * 1 = em 23:59:59 UTC (preparando transição para :60)
 * 2 = em 23:59:60 UTC (segundo intercalar ativo em todos os fusos do mundo)
 * -1 = segundo negativo (-1s: somente se explicitamente declarado nessa data)
 */
export function getLeapSecondPauseState(
  utcMs: number,
  leapSecondDwellMs = 0,
  cfg: AlternativeLeapCalendarConfig = _activeLeapCalendarConfig
): -1 | 0 | 1 | 2 {
  if (leapSecondDwellMs > 0) {
    return 2;
  }

  const ev = findScheduledLeapEventForUtcMs(utcMs, cfg);
  if (!ev) return 0;
  if (ev.direction === 'negative_skip_59') return -1;
  const diff = utcMs - ev.utcMs;
  if (diff >= 0 && diff < 1000) return 1;
  return 0;
}

/**
 * Nova Regra Prevista (Hora Bissexta):
 * Aplica-se somente quando houver uma Hora Bissexta realmente agendada/declarada para o dia UTC.
 * Se não houver Hora Bissexta agendada, retorna null e nada é alterado.
 */
export function findScheduledLeapHourForUtcMs(
  utcMs: number,
  cfg: AlternativeLeapCalendarConfig = _activeLeapCalendarConfig
): ScheduledLeapHourEntry | null {
  if (!cfg.leapHourRuleEnabled || cfg.scheduledLeapHours.length === 0) {
    return null;
  }
  for (const lh of cfg.scheduledLeapHours) {
    if (utcMs >= lh.utcMs && utcMs < lh.utcMs + 1000) {
      return lh;
    }
  }
  return null;
}

/**
 * Retorna o estado da Hora Bissexta em um instante UTC:
 * 0 = contagem normal (nenhuma Hora Bissexta ativa)
 * 1 = em 23:59:59 UTC antes da Hora Bissexta +1h (24:00:00..24:59:59)
 * 2 = dentro da Hora Bissexta ativa (leapHourDwellMs > 0)
 * -1 = em 22:59:59 UTC antes de adiantamento -1h (22:59:59 -> 00:00:00)
 */
export function getLeapHourActiveState(
  utcMs: number,
  leapHourDwellMs = 0,
  cfg: AlternativeLeapCalendarConfig = _activeLeapCalendarConfig
): -1 | 0 | 1 | 2 {
  if (leapHourDwellMs > 0) {
    return 2;
  }
  const lh = findScheduledLeapHourForUtcMs(utcMs, cfg);
  if (!lh) return 0;
  if (lh.direction === 'negative_skip_23h') return -1;
  return 1;
}
