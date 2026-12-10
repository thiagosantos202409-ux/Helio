import {
  calculateSolarPosition,
  getApparentSunLongitudeDeg,
  getHistoricalTimezoneOffset,
} from '../engine/solarEngine';
import { calculateSolarDayPhenomena } from '../engine/astronomyEngine';
import { resolveCustomOwnTimezoneOffset } from './customTimezoneService';
import {
  SolarCalculationResult,
  SolarInputParameters,
  StonehengeCountryCulture,
  StonehengeEventType,
  StonehengeFestivalPhaseId,
  StonehengeJumpMilestone,
  StonehengeOrientationJson,
  StonehengeSimulationReport,
  StonehengeTerrainConfig,
} from '../types/solar';

const DEG2RAD = Math.PI / 180;

function normalizeDeg360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function signedAngleDiff(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const STONEHENGE_EVENT_LABELS: Record<StonehengeEventType, string> = {
  summer_solstice: 'SOLSTÍCIO DE VERÃO',
  winter_solstice: 'SOLSTÍCIO DE INVERNO',
  spring_equinox: 'EQUINÓCIO DE PRIMAVERA',
  autumn_equinox: 'EQUINÓCIO DE OUTONO',
};

/**
 * Solves the exact UTC timestamp for a given year and ecliptic longitude (0=Mar, 90=Jun, 180=Sep, 270=Dec).
 */
export function solveEclipticEventUtcForYear(year: number, targetLongDeg: number): number {
  // Approximate UTC seed per cardinal point
  const seedMonth = targetLongDeg === 0 ? 2 : targetLongDeg === 90 ? 5 : targetLongDeg === 180 ? 8 : 11;
  let tMs = Date.UTC(year, seedMonth, 21, 12, 0, 0);
  const h = 60000;
  const wrapped = ((targetLongDeg % 360) + 360) % 360;
  for (let i = 0; i < 7; i++) {
    const f = signedAngleDiff(getApparentSunLongitudeDeg(tMs), wrapped);
    const fPlus = signedAngleDiff(getApparentSunLongitudeDeg(tMs + h), wrapped);
    const fMinus = signedAngleDiff(getApparentSunLongitudeDeg(tMs - h), wrapped);
    const deriv = (fPlus - fMinus) / (2 * h);
    if (Math.abs(deriv) > 1e-12) {
      tMs -= f / deriv;
    }
  }
  return Math.round(tMs);
}

export function getTargetEclipticLongitudeForEvent(
  eventType: StonehengeEventType,
  latitude: number
): number {
  const north = latitude >= 0;
  switch (eventType) {
    case 'summer_solstice':
      return north ? 90 : 270;
    case 'winter_solstice':
      return north ? 270 : 90;
    case 'spring_equinox':
      return north ? 0 : 180;
    case 'autumn_equinox':
      return north ? 180 : 0;
  }
}

export function resolveActiveCivilOffsetForInstant(
  params: SolarInputParameters,
  utcMs: number
): number {
  const mode = params.timezoneSystemMode ?? 'noaa_official';
  if (mode === 'custom_own' && params.customOwnTimezone) {
    return resolveCustomOwnTimezoneOffset(params.customOwnTimezone, new Date(utcMs), {
      lat: params.latitude,
      lon: params.longitude,
    }).offsetHours;
  }
  if (mode === 'noaa_official' && (params.autoHistoricalTimezone ?? true) && params.timeZoneId) {
    return getHistoricalTimezoneOffset(params.timeZoneId, new Date(utcMs)).offsetHours;
  }
  return params.civilTimezoneOffset;
}

function formatUtcOffsetAsLocalDateTime(utcMs: number, offsetHours: number): string {
  const d = new Date(utcMs + offsetHours * 3600000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

function formatUtcOffsetAsTime(utcMs: number, offsetHours: number): string {
  const d = new Date(utcMs + offsetHours * 3600000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}

/**
 * Resolves complex country/region-specific Winter & Summer Solstice cultural rituals,
 * ceremonial 3D structures, music, attire palettes, and timed 36h attractions anywhere on Earth.
 */
export function resolveStonehengeCountryCulture(
  latitude: number,
  longitude: number,
  eventType: StonehengeEventType,
  timeZoneId?: string,
  countryHint?: string
): StonehengeCountryCulture {
  const tzLow = (timeZoneId || '').toLowerCase();
  const cLow = (countryHint || '').toLowerCase();
  const isSummer = eventType === 'summer_solstice';
  const isWinter = eventType === 'winter_solstice';

  // 1. Ireland (Newgrange / Brú na Bóinne / Celtic Fire Tradition)
  if (
    /dublin|belfast/.test(tzLow) ||
    /ireland|irlanda/.test(cLow) ||
    (latitude >= 51.4 && latitude <= 55.5 && longitude >= -10.7 && longitude <= -5.3)
  ) {
    return {
      id: 'ireland_newgrange',
      countryLabel: 'Irlanda',
      regionName: 'Irlanda — Brú na Bóinne / Newgrange',
      traditionalEventName: isWinter ? 'Solstício de Inverno de Newgrange' : 'Litha / Féile na Gréine',
      ritualTitle: isWinter
        ? 'Iluminação da Câmara Ancestral & Fogo Sagrado de Brigid (Inverno)'
        : 'Vigília Celta do Fogo Solar & Harpa Irlandesa (Verão)',
      structureType: 'druid_cairn',
      attireStyle: 'Capas de lã tweed irlandesa, mantos verdes/brancos e coroas de hera e carvalho',
      musicalInstruments: 'Harpa irlandesa (Cláirseach), Flauta Tin Whistle e Bodhrán',
      culinaryAndOfferings: 'Pão soda tradicional, cidra quente especiada e ramos de azevinho/visco',
      attractions: [
        isWinter
          ? 'Simulação da Caixa de Luz (Roof-Box) de Newgrange ao Amanhecer'
          : 'Roda Celta de Verão com Fogueiras Duplas de Bênção',
        'Concertos Acústicos de Cláirseach & Bodhrán na Vigília',
        'Abertura às 18:00 D-1 e Fechamento Oficial às 06:00 D+1',
      ],
      nightRitualDesc:
        'Durante a noite de 18h às primeiras luzes, músicos tocam harpa e bodhrán ao redor do cairn iluminado por tochas enquanto acampados descansam nas tendas.',
      sunriseRitualDesc:
        'Silêncio absoluto seguido de palmas quando o primeiro raio dourado atravessa a Pedra do Calcanhar rumo ao altar como na câmara de Newgrange.',
      noonAndSunsetDesc:
        'Círculo de histórias gaélicas ao meio-dia solar e vigília de despedida com lanternas até as 06:00 pós-solstício.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Acendimento da Chama de Brigid', detail: 'Recepção na Avenida Cerimonial e montagem do acampamento.' },
        { windowLabel: '22:00 – 03:30', title: 'Vigília Gaélica & Bodhrán', detail: 'Rodas musicais ao redor das fogueiras com histórias celtas.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar para a Câmara Solar', detail: 'Todos se reúnem alinhados ao eixo do monumento.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Registro Triplo do Sol', detail: 'Fotos e medições da passagem solar nas pedras.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Cânticos Finais & Encerramento', detail: 'Vigília estrelada pós-solstício e encerramento às 06:00.' },
      ],
      primaryAccentHex: 0x10b981,
      secondaryAccentHex: 0xfbbf24,
      robeColorPalette: [0x047857, 0xf8fafc, 0x14532d, 0x92400e, 0xd97706],
    };
  }

  // 2. UK (Salisbury / Avebury / Druidic Order)
  if (
    /london|edinburgh|cardiff/.test(tzLow) ||
    /united kingdom|uk|reino unido|england|scotland|wales/.test(cLow) ||
    (latitude >= 49.5 && latitude <= 60.8 && longitude >= -5.3 && longitude <= 2.2)
  ) {
    return {
      id: 'uk_druidic',
      countryLabel: 'Reino Unido',
      regionName: 'Reino Unido — Planície de Salisbury (Stonehenge)',
      traditionalEventName: isWinter ? 'Alban Arthan (Solstício de Inverno)' : 'Alban Hefin (Solstício de Verão)',
      ritualTitle: isWinter
        ? 'Cerimônia Druídica do Renascimento Solar — Alban Arthan'
        : 'Grande Vigília Aberta de Stonehenge — Alban Hefin',
      structureType: 'druid_cairn',
      attireStyle: 'Túnicas cerimoniais druídicas em linho branco/dourado e capas térmicas noturnas',
      musicalInstruments: 'Tambores xamânicos, harpa celta, gaita de foles e sinos rituais',
      culinaryAndOfferings: 'Hidromel ceremonial, pão de aveia, guirlandas de carvalho, azevinho e visco',
      attractions: [
        isWinter
          ? 'Cortejo Druídico de Inverno com Tochas de Visco & Carvalho'
          : 'Abertura Livre do Círculo Interno (Open Access) das 18h D-1 às 06h D+1',
        'Roda Contínua de Tambores na Avenida Cerimonial',
        'Registro Fotográfico Coletivo sobre a Pedra do Calcanhar (Heel Stone)',
      ],
      nightRitualDesc:
        'Milhares de participantes passam a noite no gramado de Salisbury entre fogueiras, harpas e tambores aguardando os primeiros sinais da alvorada.',
      sunriseRitualDesc:
        'Quando o disco solar nasce alinhado exatamente acima da Pedra do Calcanhar, druidas e visitantes erguem os braços e câmeras em celebração.',
      noonAndSunsetDesc:
        'Celebração acústica e medições solares no meio-dia, seguida pelo registro do pôr do sol e última noite tranquila até 06:00 D+1.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Abertura do Campo Sagrado', detail: 'Entrada livre ao círculo de pedras e instalação das barracas.' },
        { windowLabel: '21:00 – Dawn', title: 'Tambores & Cânticos Druídicos', detail: 'Tochas acesas, rodas musicais e pernoite no acampamento.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar na Planície', detail: 'Campistas acordam e ocupam o interior do círculo sarsen.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Clímax do Alinhamento', detail: 'Registro completo do Sol sobre a Heel Stone e Altar.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Vigília Final & Despedida', detail: 'Última noite sob o céu inglês até o fechamento às 06:00.' },
      ],
      primaryAccentHex: 0x34d399,
      secondaryAccentHex: 0xfbbf24,
      robeColorPalette: [0xf1f5f9, 0x065f46, 0x78350f, 0x334155, 0xb45309],
    };
  }

  // 3. Brazil (Festa Junina / Fogueira de São João in Winter Solstice, Luau & Atabaques in Summer Solstice)
  if (
    /sao_paulo|recife|bahia|belem|manaus|cuiaba|campo_grande|rio_branco|fortaleza|araguaina|santarem|noronha|maceio/.test(tzLow) ||
    /brasil|brazil/.test(cLow) ||
    (latitude >= -33.8 && latitude <= 5.3 && longitude >= -74 && longitude <= -34)
  ) {
    return {
      id: 'brazil_solar',
      countryLabel: 'Brasil',
      regionName: 'Brasil — Celebração Cultural Brasileira',
      traditionalEventName: isWinter
        ? 'Solstício de Inverno & Fogueira Junina Brasileira'
        : isSummer
          ? 'Solstício de Verão — Grande Luau Solar & Tambores'
          : 'Equinócio Solar Brasileiro',
      ritualTitle: isWinter
        ? 'Fogueira Piramidal de São João, Sanfona & Vigília da Noite Mais Longa'
        : 'Luau Brasileiro de Verão, Atabaques & Saudação ao Amanhecer',
      structureType: 'sao_joao_bonfire_arch',
      attireStyle: isWinter
        ? 'Camisas xadrez, chapéus de palha festivos e ponchos coloridos para a noite fria'
        : 'Vestuário leve tropical branco/amarelo, chapéus de palha e colares florais',
      musicalInstruments: isWinter
        ? 'Sanfona, Zabumba, Triângulo e Viola Caipira'
        : 'Atabaques, Pandeiro, Violão, Agogô e Alfaia',
      culinaryAndOfferings: isWinter
        ? 'Quentão, milho assado, canjica, bolo de fubá e fogos silenciosos de inverno'
        : 'Frutas tropicais, água de coco, oferendas de flores amarelas e ervas aromáticas',
      attractions: [
        isWinter
          ? 'Fogueira Junina Gigante, Arco de Bandeirinhas & Forró de Vigília'
          : 'Grande Roda de Atabaques, Violão & Lanternas Brasileiras na Grama',
        'Acampamento Brasileiro com Redes e Barracas (18h D-1 até 06h D+1)',
        'Registro Coletivo do Nascer, Meio-Dia Solar e Pôr do Sol sobre as Pedras',
      ],
      nightRitualDesc: isWinter
        ? 'Com fogueira piramidal crepitando sob arcos de bandeirinhas coloridas, sanfona e zabumba animam a noite mais longa até o despertar antes do amanhecer.'
        : 'Noite quente tropical com tambores, violões, tochas e lanternas iluminando a roda ao redor dos trílitos.',
      sunriseRitualDesc:
        'Todo o acampamento desperta minutos antes da aurora para aplaudir, cantar e fotografar o Sol brasileiro cruzando a Pedra do Calcanhar.',
      noonAndSunsetDesc:
        'Sombra mínima celebrada ao meio-dia solar, seguida de música ao entardecer registrando o ocaso e mais uma noite festiva até 06:00 D+1.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: isWinter ? 'Acendimento da Fogueira & Bandeirinhas' : 'Abertura do Luau Solar', detail: 'Chegada dos grupos e montagem das barracas e redes.' },
        { windowLabel: '21:30 – Dawn', title: isWinter ? 'Sanfona, Quadrilha & Quentão' : 'Atabaques & Violão na Madrugada', detail: 'Celebração noturna contínua com parte do público descansando.' },
        { windowLabel: 'Pré-Alvorada', title: 'Chamada do Amanhecer', detail: 'Despertar do acampamento e alinhamento com câmeras rumo ao Sol.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Os 3 Registros Solares', detail: 'Fotos sincronizadas no nascer, zênite e pôr do sol.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Saideira & Encerramento 06h', detail: 'Últimas modas de viola ao redor das brasas até o fechamento.' },
      ],
      primaryAccentHex: 0x22c55e,
      secondaryAccentHex: 0xfacc15,
      robeColorPalette: [0x16a34a, 0xfacc15, 0x0284c7, 0xf8fafc, 0xd97706],
    };
  }

  // 4. Andes (Peru, Bolivia, Chile, Ecuador — Inti Raymi / Willkakuti)
  if (
    /lima|la_paz|bogota|quito|santiago|cusco/.test(tzLow) ||
    /peru|bolivia|chile|ecuador|colombia/.test(cLow) ||
    (latitude >= -42 && latitude <= 2 && longitude >= -82 && longitude <= -63)
  ) {
    return {
      id: 'andes_inti_raymi',
      countryLabel: 'Peru / Andes',
      regionName: 'Cordilheira dos Andes — Inti Raymi / Willkakuti',
      traditionalEventName: isWinter ? 'Inti Raymi / Willkakuti (Solstício Austral)' : 'Capac Raymi (Solstício de Verão Austral)',
      ritualTitle: 'Cerimônia Andina ao Pai Sol (Inti) & Oferenda Mesa à Pachamama',
      structureType: 'sun_gate_inti',
      attireStyle: 'Ponchos andinos tecidos com listras geométricas vermelhas, douradas e bandeiras Wiphala',
      musicalInstruments: 'Zampoñas (flautas de Pã), Quenas, Charangos e Bombo Legüero',
      culinaryAndOfferings: 'Folhas de coca cerimoniais, chicha morada, flores de cantuta e incenso de palo santo',
      attractions: [
        'Portal Solar Dourado (Inti Punku) & Braseiros Sagrados dos 4 Suyos',
        'Orquestra de Zampoñas & Dança Ancestral Andina na Noite de Vigília',
        'Saudação com Palmas Abertas aos Primeiros Raios (Willkakuti)',
      ],
      nightRitualDesc:
        'A vigília noturna reúne a comunidade em volta dos braseiros de palo santo ao som de zampoñas e quenas, preparando a mesa de oferendas à Pachamama.',
      sunriseRitualDesc:
        'Momento sagrado do Willkakuti: mãos erguidas para receber a energia solar através dos trílitos enquanto todos fotografam e registram o nascer.',
      noonAndSunsetDesc:
        'Observação da sombra nula nos relógios solares (Intihuatana) ao meio-dia e cerimônia de gratidão no pôr do sol até as 06:00 do dia seguinte.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Preparação da Mesa Sagrada', detail: 'Abertura às 18h com acendimento dos braseiros dos 4 pontos.' },
        { windowLabel: '22:00 – Dawn', title: 'Vigília com Quenas & Palo Santo', detail: 'Música andina contínua enquanto peregrinos pernoitam no local.' },
        { windowLabel: 'Pré-Alvorada', title: 'Saudação Willkakuti', detail: 'Todos despertam de frente ao portal solar antes do primeiro raio.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Registro do Intihuatana', detail: 'Fotos e observação astronômica nas três etapas do Sol.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Agradecimento & Fechamento', detail: 'Última roda andina noturna encerrando às 06:00 D+1.' },
      ],
      primaryAccentHex: 0xf59e0b,
      secondaryAccentHex: 0xef4444,
      robeColorPalette: [0xdc2626, 0xf59e0b, 0x7c3aed, 0x0ea5e9, 0x16a34a],
    };
  }

  // 5. Mexico & Mesoamerica (Aztec / Maya Sun Alignment)
  if (
    /mexico|cancun|guatemala|monterrey|tijuana|merida/.test(tzLow) ||
    /mexico|méxico|guatemala/.test(cLow) ||
    (latitude >= 14 && latitude <= 32 && longitude >= -117 && longitude <= -86)
  ) {
    return {
      id: 'mexico_mesoamerican',
      countryLabel: 'México / Mesoamérica',
      regionName: 'Mesoamérica — Tradição Solar Maia & Asteca',
      traditionalEventName: isWinter ? 'Panquetzaliztli (Solstício de Inverno)' : 'Solstício Solar de Kukulkán / Tonatiuh',
      ritualTitle: 'Cerimônia das 4 Direções com Copal, Caracóis Atecocolli & Tambores Huehuetl',
      structureType: 'sun_gate_inti',
      attireStyle: 'Trajes brancos cerimoniais bordados, faixas vermelhas e penachos rituais',
      musicalInstruments: 'Tambores Huehuetl, Teponaztli, Chocalhos Ayacachtli e Caracol Atecocolli',
      culinaryAndOfferings: 'Resina aromática de copal, cacau ritual, milho azul e flores cempasúchil',
      attractions: [
        'Portal Mesoamericano com Tocheiros de Copal Fumegante',
        'Dança Circular dos Quatro Elementos durante toda a Vigília Noturna',
        'Toque de Caracóis Marinhos ao Nascer, Meio-Dia Solar (Zênite) e Pôr do Sol',
      ],
      nightRitualDesc:
        'A fumaça aromática do copal envolve as pedras enquanto o som grave dos tambores huehuetl sustenta a dança sagrada noturna.',
      sunriseRitualDesc:
        'O toque solene dos caracóis anuncia o surgimento de Tonatiuh no horizonte, com visitantes registrando o alinhamento solar.',
      noonAndSunsetDesc:
        'Medição da passagem zenital/culminação solar ao meio-dia e cânticos de ocaso até o encerramento pós-solstício às 06:00.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Saudação aos 4 Ventos', detail: 'Abertura às 18h com incensários de copal acesos.' },
        { windowLabel: '21:00 – Dawn', title: 'Dança Azteca & Huehuetl', detail: 'Vigília cerimonial em círculos ao redor das fogueiras.' },
        { windowLabel: 'Pré-Alvorada', title: 'Toque do Atecocolli', detail: 'Chamado de caracóis despertando todo o acampamento.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Tríade Solar', detail: 'Registro fotográfico do eixo iluminado nos três marcos.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Vigília Estelar Maia', detail: 'Observação celeste até o fechamento às 06:00.' },
      ],
      primaryAccentHex: 0xec4899,
      secondaryAccentHex: 0xf59e0b,
      robeColorPalette: [0xf8fafc, 0xdb2777, 0xd97706, 0x059669, 0x991b1b],
    };
  }

  // 6. Nordic / Scandinavia (Midsommar vs Julblot / Yule)
  if (
    /stockholm|oslo|copenhagen|helsinki|reykjavik/.test(tzLow) ||
    /sweden|norway|denmark|finland|iceland|suécia|noruega|dinamarca|finlândia|islândia/.test(cLow) ||
    (latitude >= 55 && longitude >= -25 && longitude <= 32)
  ) {
    return {
      id: 'nordic_midsommar',
      countryLabel: 'Países Nórdicos',
      regionName: 'Escandinávia — Tradição Nórdica',
      traditionalEventName: isWinter ? 'Julblot / Solstício de Inverno Nórdico' : 'Midsommar — Sol da Meia-Noite',
      ritualTitle: isWinter
        ? 'Julblot: Queima do Tronco de Yule, Tochas Rúnicas & Hidromel'
        : 'Midsommar: Mastro Florido (Midsommarstång), Coroas de Flores & Roda Solar',
      structureType: 'maypole_yule',
      attireStyle: isWinter
        ? 'Casacos pesados de lã escandinava, peles sintéticas e lanternas de mão'
        : 'Vestidos brancos/azuis de linho bordado e coroas trançadas de flores campestres',
      musicalInstruments: 'Nyckelharpa sueca, Violino Hardanger norueguês e tambores rúnicos',
      culinaryAndOfferings: 'Glögg quente / aquavit, pão de centeio, morangos silvestres e guirlandas de bétula',
      attractions: [
        isWinter
          ? 'Grande Tronco de Yule em Chamas & Tochas Escandinavas na Longa Noite'
          : 'Mastro Florido (Midsommarstång) Central com Fitas Giratórias',
        'Música de Nyckelharpa & Danças Folclóricas em Roda',
        'Acompanhamento Contínuo do Sol Oblíquo (Nascer, Culminação & Ocaso)',
      ],
      nightRitualDesc: isWinter
        ? 'Na noite longuíssima do inverno boreal, o tronco sagrado de Yule aquece o acampamento com canções antigas e observação astral.'
        : 'Sob o crepúsculo luminoso de verão (ou sol da meia-noite), grupos dançam ao redor do mastro florido até a aurora.',
      sunriseRitualDesc:
        'Saudação escandinava com música de violino e registros fotográficos enquanto o Sol rasante banha os trílitos.',
      noonAndSunsetDesc:
        'Refeição comunitária ao ar livre no meio-dia solar e contemplação do crepúsculo prolongado nórdico até 06:00 D+1.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: isWinter ? 'Acendimento do Tronco de Yule' : 'Erguição do Midsommarstång', detail: 'Início das festividades às 18:00 do dia anterior.' },
        { windowLabel: '22:00 – Dawn', title: 'Nyckelharpa & Roda Nórdica', detail: 'Canções tradicionais e pernoite nas tendas térmicas.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar Boreal', detail: 'Participantes saem das tendas com lanternas rumo às pedras.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Registro Solar Escandinavo', detail: 'Captura do arco solar rasante nos três horários.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Brinde de Encerramento', detail: 'Última ronda noturna encerrando às 06:00 D+1.' },
      ],
      primaryAccentHex: 0x38bdf8,
      secondaryAccentHex: 0xfde047,
      robeColorPalette: [0x0284c7, 0xfef08a, 0xf8fafc, 0x1e40af, 0x15803d],
    };
  }

  // 7. Japan (Tōji vs Natsu Matsuri)
  if (
    /tokyo|osaka|sapporo|fukuoka/.test(tzLow) ||
    /japan|japão/.test(cLow) ||
    (latitude >= 24 && latitude <= 46 && longitude >= 127 && longitude <= 148)
  ) {
    return {
      id: 'japan_matsuri',
      countryLabel: 'Japão',
      regionName: 'Japão — Tradição Shinto & Matsuri Solar',
      traditionalEventName: isWinter ? 'Tōji (冬至) — Solstício de Inverno' : 'Geshi (夏至) & Natsu Matsuri',
      ritualTitle: isWinter
        ? 'Tōji Matsuri: Lanternas de Papel Tōrō, Purificação Yuzu & Saudação a Amaterasu'
        : 'Geshi Matsuri: Portal Torii Iluminado, Tambores Taiko & Lanternas Chōchin',
      structureType: 'torii_lanterns',
      attireStyle: 'Yukatas e Haoris festivos de algodão/seda com faixas obi tradicionais',
      musicalInstruments: 'Tambores Taiko gigantes, Flauta de bambu Shinobue e Sinos Suzu',
      culinaryAndOfferings: 'Yuzu aromático, abóbora kabocha (inverno), chá verde matcha e tabuinhas Ema',
      attractions: [
        'Portal Torii Vermelho & Corredor de Lanternas Luminosas Chōchin',
        'Rufar Solene de Tambores Taiko na Avenida Cerimonial',
        'Contemplação Hatsuhinode & Registro Fotográfico ao Amanhecer',
      ],
      nightRitualDesc:
        'Centenas de lanternas Chōchin brilham suavemente enquanto percussionistas de Taiko marcam a passagem das horas noturnas até a alvorada.',
      sunriseRitualDesc:
        'Duas palmas reverentes (Kashiwade) no nascer do sol, acompanhadas por câmeras registrando o disco dourado entre as pedras.',
      noonAndSunsetDesc:
        'Caligrafia de desejos solares ao meio-dia, lanternas reacesas no pôr do sol e vigília silenciosa até o fechamento às 06:00.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Iluminação das Lanternas Chōchin', detail: 'Portal Torii aceso às 18:00 abrindo a vigília.' },
        { windowLabel: '21:30 – Dawn', title: 'Taiko Noturno & Tōrō', detail: 'Tambores e cerimônia do chá até a madrugada.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar em Silêncio', detail: 'Público posiciona-se alinhado ao eixo solar leste.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Hatsuhinode & Zênite', detail: 'Registro preciso dos três momentos solares do dia.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Despedida das Lanternas', detail: 'Encerramento cerimonial japonês às 06:00 D+1.' },
      ],
      primaryAccentHex: 0xef4444,
      secondaryAccentHex: 0xfef08a,
      robeColorPalette: [0xb91c1c, 0x1e293b, 0xf8fafc, 0x0f766e, 0xd97706],
    };
  }

  // 8. China & Korea & Taiwan (Dongzhi / Xiazhi)
  if (
    /shanghai|beijing|hong_kong|taipei|seoul/.test(tzLow) ||
    /china|taiwan|korea|coréia/.test(cLow) ||
    (latitude >= 18 && latitude <= 50 && longitude >= 98 && longitude <= 127)
  ) {
    return {
      id: 'china_dongzhi',
      countryLabel: 'China / Ásia Oriental',
      regionName: 'China & Leste Asiático — Calendário Solar',
      traditionalEventName: isWinter ? 'Dōngzhì (冬至) — Festival do Solstício de Inverno' : 'Xiàzhì (夏至) — Solstício de Verão',
      ritualTitle: isWinter
        ? 'Cerimônia Celestial do Templo do Céu & Lanternas Vermelhas Dōngzhì'
        : 'Festival Solar Xiàzhì com Lanternas Imperiais, Dragão & Guzheng',
      structureType: 'temple_pagoda_lanterns',
      attireStyle: 'Hanfus e vestimentas festivas em seda vermelha, dourada e azul-celeste',
      musicalInstruments: 'Guzheng (cítara), Tambores Imperiais, Gongo e Erhu',
      culinaryAndOfferings: 'Bolinhos Tangyuan de arroz glutinoso (harmonia familiar), chá oolong e incenso de sândalo',
      attractions: [
        'Arco Pagode com Fileiras de Lanternas Vermelhas & Douradas',
        'Medição Histórica do Gnomon Celestial no Meio-Dia Solar',
        'Roda de Tangyuan & Música de Guzheng durante a Vigília',
      ],
      nightRitualDesc:
        'Lanternas vermelhas balançam sob a abóbada estrelada enquanto cítaras Guzheng celebram o retorno gradual da luz (Yang) no Dōngzhì.',
      sunriseRitualDesc:
        'Toque solene do gongo cerimonial no nascer do Sol enquanto observadores e astrônomos registram o alinhamento.',
      noonAndSunsetDesc:
        'Experimento tradicional do comprimento mínimo/máximo de sombra ao meio-dia solar e lanternas acesas no pôr do sol até as 06:00 D+1.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Acendimento Imperial às 18h', detail: 'Portões abertos com fileira de lanternas vermelhas.' },
        { windowLabel: '21:00 – Dawn', title: 'Vigília Dōngzhì & Guzheng', detail: 'Degustação de Tangyuan e música tradicional noturna.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar do Yang Nascente', detail: 'Visitantes saem das tendas ao círculo de pedras.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Gnomon & Fotografia', detail: 'Registro das sombras do meio-dia, aurora e crepúsculo.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Última Vigília & Fechamento', detail: 'Encerramento às 06:00 após o dia do solstício.' },
      ],
      primaryAccentHex: 0xdc2626,
      secondaryAccentHex: 0xfacc15,
      robeColorPalette: [0xdc2626, 0xfacc15, 0x0284c7, 0xf8fafc, 0x7c2d12],
    };
  }

  // 9. India & South Asia (Uttarayan / Dakshinayana / Surya Namaskar)
  if (
    /kolkata|mumbai|delhi|chennai|kathmandu|colombo/.test(tzLow) ||
    /india|índia|nepal|sri lanka/.test(cLow) ||
    (latitude >= 5 && latitude <= 35 && longitude >= 66 && longitude <= 98)
  ) {
    return {
      id: 'india_surya',
      countryLabel: 'Índia / Sul da Ásia',
      regionName: 'Índia & Himalaia — Tradição Védica Solar',
      traditionalEventName: isWinter ? 'Makara Sankranti / Uttarayana (Retorno Norte)' : 'Dakshinayana — Solstício de Verão',
      ritualTitle: 'Surya Namaskar Coletivo, Mandala de Lamparinas Diyas & Ragas Védicas',
      structureType: 'diya_mandala_stage',
      attireStyle: 'Saris e Kurtas em açafrão, dourado, branco e magenta com guirlandas de calêndula',
      musicalInstruments: 'Sitar, Tabla, Bansuri (flauta de bambu) e Sinos de Templo',
      culinaryAndOfferings: 'Doces de gergelim e rapadura (Tilgul), pétalas de calêndula, leite especiado Chai',
      attractions: [
        'Mandala Iluminada por Lamparinas a Óleo (Diyas) ao Redor do Altar',
        'Prática Coletiva de 108 Saudações ao Sol (Surya Namaskar) na Aurora',
        'Recital Noturno de Sitar & Tabla sob as Estrelas',
      ],
      nightRitualDesc:
        'Centenas de lamparinas Diyas em latão cintilam na mandala central enquanto ragas noturnas de sitar preparam o espírito para a aurora.',
      sunriseRitualDesc:
        'No primeiro raio do Sol entre os trílitos, o público executa o Surya Namaskar em sincronia e registra o nascer solar.',
      noonAndSunsetDesc:
        'Cantos de meditação ao meio-dia solar e cerimônia Aarti com lamparinas no pôr do sol até as 06:00 D+1.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Aarti de Abertura & Diyas', detail: 'Mandala acesa às 18:00 do dia anterior.' },
        { windowLabel: '21:00 – Dawn', title: 'Ragas de Sitar & Vigília', detail: 'Música clássica noturna e acampamento iluminado.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar dos Tapetes', detail: 'Participantes preparam o Surya Namaskar coletivo.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Darshan Solar Completo', detail: 'Registro das três fases solares no monumento.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Bênção Final às 06h', detail: 'Última meditação antes do fechamento às 06:00 D+1.' },
      ],
      primaryAccentHex: 0xf97316,
      secondaryAccentHex: 0xfacc15,
      robeColorPalette: [0xea580c, 0xfacc15, 0xf8fafc, 0xdb2777, 0x7c3aed],
    };
  }

  // 10. Egypt / Middle East / North Africa (Karnak & Abu Simbel Solar Alignment)
  if (
    /cairo|dubai|riyadh|jerusalem|amman|casablanca|tunis/.test(tzLow) ||
    /egypt|egito|uae|saudi|morocco|jordan/.test(cLow) ||
    (latitude >= 12 && latitude <= 38 && longitude >= -12 && longitude <= 60)
  ) {
    return {
      id: 'egypt_desert',
      countryLabel: 'Egito & Oriente Médio',
      regionName: 'Vale do Nilo & Deserto — Culto Astronômico Solar',
      traditionalEventName: isWinter ? 'Solstício de Karnak (Alinhamento de Ra)' : 'Solstício Estival do Nilo',
      ritualTitle: 'Obeliscos Solares, Braseiros de Bronze & Vigília Astronômica do Deserto',
      structureType: 'obelisk_braziers',
      attireStyle: 'Galabiyas de linho claro, lenços keffiyeh contra a brisa e faixas douradas',
      musicalInstruments: 'Oud (alaúde árabe), Ney (flauta de cana) e Darbuka',
      culinaryAndOfferings: 'Chá de menta, tâmaras, café com cardamomo e incenso de olíbano/mirra',
      attractions: [
        'Par de Obeliscos Cerimoniais & Braseiros de Bronze na Avenida',
        'Música de Oud e Flauta Ney na Vigília Estrelada do Deserto',
        'Feixe de Luz Cruzando o Eixo até a Pedra do Altar',
      ],
      nightRitualDesc:
        'Braseiros de bronze e tapetes estendidos iluminam a noite cristalina enquanto músicos tocam Oud e astrônomos apontam estrelas circumpolares.',
      sunriseRitualDesc:
        'Como nos templos de Karnak, a luz dourada rasga o horizonte e atinge em cheio a Pedra do Altar diante de centenas de lentes.',
      noonAndSunsetDesc:
        'Observação das sombras curtas dos obeliscos ao meio-dia solar e contemplação do poente cor-de-âmbar até 06:00 D+1.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Braseiros de Karnak Acesos', detail: 'Portões abertos às 18:00 para a vigília no oásis.' },
        { windowLabel: '21:30 – Dawn', title: 'Oud, Chá de Menta & Estrelas', detail: 'Acampamento em tendas beduínas sob céu estrelado.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar do Oriente', detail: 'Público ocupa o corredor central de observação.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Raio Solar no Altar', detail: 'Registro fotográfico do eixo completo ao longo do dia.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Despedida do Oásis', detail: 'Vigília final até o fechamento às 06:00 D+1.' },
      ],
      primaryAccentHex: 0xd97706,
      secondaryAccentHex: 0xfde68a,
      robeColorPalette: [0xfef3c7, 0xd97706, 0x1e3a8a, 0xf8fafc, 0x78350f],
    };
  }

  // 11. Mediterranean (Spain, Portugal, Italy, Greece — Hogueras de San Juan / Sol Invictus)
  if (
    /madrid|lisbon|rome|athens|barcelona|palermo/.test(tzLow) ||
    /spain|espanha|portugal|italy|itália|greece|grécia/.test(cLow) ||
    (latitude >= 35 && latitude <= 46 && longitude >= -10 && longitude <= 28)
  ) {
    return {
      id: 'mediterranean_solstice',
      countryLabel: 'Europa Mediterrânica',
      regionName: 'Mediterrâneo (Espanha, Portugal, Itália & Grécia)',
      traditionalEventName: isWinter ? 'Sol Invictus / Vigília de Inverno Mediterrânica' : 'Fogueiras de São João (Hogueras / Santos Populares)',
      ritualTitle: isWinter
        ? 'Vigília Mediterrânica da Luz Renascida & Coro Lírico'
        : 'Fogueiras de São João, Manjericos, Lanternas & Guitarra Ibérica',
      structureType: 'sao_joao_bonfire_arch',
      attireStyle: 'Vestes leves de verão mediterrânico ou capas de lã oliva no inverno',
      musicalInstruments: 'Guitarra espanhola/portuguesa, Bouzouki grego e Pandeireta',
      culinaryAndOfferings: 'Azeitonas, vinho quente de inverno / sangria, manjericos e ervas aromáticas',
      attractions: [
        'Fogueiras Mediterrânicas & Guirlandas de Lanternas Quentes',
        'Recital de Guitarra Ibérica & Danças em Praça Aberta',
        'Registro Completo do Sol nas Três Fases (Nascer, Meio-Dia e Ocaso)',
      ],
      nightRitualDesc:
        'Rodas musicais ao redor das fogueiras com aroma de alecrim e louro até os primeiros raios sobre o horizonte mediterrânico.',
      sunriseRitualDesc:
        'Saudação vibrante com palmas e fotos quando o Sol nasce exatamente alinhado sobre as pedras.',
      noonAndSunsetDesc:
        'Celebração solar no zênite, festa dourada no pôr do sol e pernoite tranquila até o encerramento às 06:00 D+1.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Abertura na Praça das Pedras', detail: 'Início das fogueiras populares às 18:00.' },
        { windowLabel: '22:00 – Dawn', title: 'Guitarra Ibérica & Alecrim', detail: 'Vigília festiva durante toda a noite.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar Mediterrânico', detail: 'Visitantes caminham ao centro com câmeras preparadas.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Registro das 3 Fases', detail: 'Fotografia sincronizada ao longo de todo o solstício.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Última Serenata', detail: 'Fechamento oficial dos portões às 06:00 D+1.' },
      ],
      primaryAccentHex: 0xf97316,
      secondaryAccentHex: 0x38bdf8,
      robeColorPalette: [0xea580c, 0xf8fafc, 0x0284c7, 0x15803d, 0xfacc15],
    };
  }

  // 12. USA & Canada (Native Medicine Wheel / Chaco Canyon / Cultural Solstice Camp)
  if (
    /new_york|chicago|denver|los_angeles|toronto|vancouver|anchorage/.test(tzLow) ||
    /united states|usa|canada|canadá/.test(cLow) ||
    (latitude >= 25 && latitude <= 72 && longitude >= -168 && longitude <= -52)
  ) {
    return {
      id: 'usa_native_sky',
      countryLabel: 'América do Norte',
      regionName: 'América do Norte — Roda de Medicina & Chaco/Cahokia',
      traditionalEventName: isWinter ? 'Solstício da Roda de Medicina (Inverno)' : 'Dança do Sol & Vigília de Verão',
      ritualTitle: 'Cerimônia das Quatro Direções na Roda Solar, Tambores Powwow & Observatório',
      structureType: 'sun_gate_inti',
      attireStyle: 'Coletes e jaquetas campeiras, cobertores geométricos tradicionais e chapéus de campo',
      musicalInstruments: 'Grande Tambor Powwow coletivo, Flauta Nativa de Cedro e Maracas',
      culinaryAndOfferings: 'Sálvia branca, chá de cedro, milho torrado e oferenda às 4 direções cardeais',
      attractions: [
        'Tambores Powwow & Flauta de Cedro ao Redor das Fogueiras',
        'Acampamento Norte-Americano & Telescópios de Campo Noturnos',
        'Registro do Feixe Solar estilo Adaga de Sol (Chaco Canyon)',
      ],
      nightRitualDesc:
        'Durante a noite de acampamento, tambores coletivos e observação astronômica preenchem o campo enquanto metade do grupo descansa nas barracas.',
      sunriseRitualDesc:
        'Todo o acampamento desperta antes do nascer do Sol para ver e fotografar o feixe luminoso atravessando a Pedra do Calcanhar.',
      noonAndSunsetDesc:
        'Registro do Sol alto ao meio-dia solar e longa sessão fotográfica no pôr do sol até as 06:00 pós-solstício.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Abertura da Roda de Medicina', detail: 'Chegada às 18:00 e montagem do acampamento.' },
        { windowLabel: '21:30 – Dawn', title: 'Tambor Powwow & Flauta de Cedro', detail: 'Vigília noturna e observação celeste.' },
        { windowLabel: 'Pré-Alvorada', title: 'Chamado da Alvorada', detail: 'Campistas despertam rumo ao alinhamento leste.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Adaga Solar & Câmeras', detail: 'Registro exato dos 3 horários solares.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Vigília Estelar & Saída', detail: 'Fechamento organizado às 06:00 D+1.' },
      ],
      primaryAccentHex: 0x0ea5e9,
      secondaryAccentHex: 0xf59e0b,
      robeColorPalette: [0xb45309, 0x0369a1, 0xf8fafc, 0x991b1b, 0x334155],
    };
  }

  // 13. Oceania (Australia & New Zealand — Matariki / Austral Solstice)
  if (
    /sydney|melbourne|auckland|perth|brisbane/.test(tzLow) ||
    /australia|austrália|new zealand|nova zelândia/.test(cLow) ||
    (latitude <= -10 && longitude >= 110 && longitude <= 180)
  ) {
    return {
      id: 'oceania_matariki',
      countryLabel: 'Oceania',
      regionName: 'Austrália & Nova Zelândia — Solstício Austral / Matariki',
      traditionalEventName: isWinter ? 'Matariki & Solstício de Inverno Austral' : 'Solstício de Verão do Pacífico Sul',
      ritualTitle: 'Vigília Costeira do Hemisfério Sul, Didgeridoo, Canções Māori & Fogueira',
      structureType: 'druid_cairn',
      attireStyle: 'Mantéis cerimoniais tecidos, vestes leves de acampamento ou ponchos austrais',
      musicalInstruments: 'Didgeridoo (Yidaki), Conchas Pūtātara e Tambores do Pacífico',
      culinaryAndOfferings: 'Fornada Hāngī compartilhada, frutas tropicais e flores nativas Banksia/Pohutukawa',
      attractions: [
        'Sopro de Concha Pūtātara & Ressonância de Didgeridoo na Madrugada',
        'Observação das Plêiades (Matariki) Antes do Amanhecer',
        'Acampamento Austral Completo das 18:00 D-1 às 06:00 D+1',
      ],
      nightRitualDesc:
        'Sob o Cruzeiro do Sul e Matariki, fogueiras aquecem a vigília ao som grave do didgeridoo até os primeiros sinais da alvorada.',
      sunriseRitualDesc:
        'Sopro cerimonial das conchas saudando o primeiro raio do Sol austral atravessando os megalitos diante das câmeras.',
      noonAndSunsetDesc:
        'Celebração comunitária no meio-dia solar, pôr do sol dourado e última vigília estelar até as 06:00 D+1.',
      ritualTimeline: [
        { windowLabel: '18:00 D-1', title: 'Abertura Austral às 18:00', detail: 'Início das fogueiras e acampamento sob o Cruzeiro do Sul.' },
        { windowLabel: '22:00 – Dawn', title: 'Didgeridoo & Céu de Matariki', detail: 'Vigília noturna contemplando o céu do sul.' },
        { windowLabel: 'Pré-Alvorada', title: 'Despertar com Conchas', detail: 'Todos se posicionam diante das pedras antes do nascer.' },
        { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Registro Solar Completo', detail: 'Captura fotográfica nos três marcos solares.' },
        { windowLabel: 'Noite → 06:00 D+1', title: 'Despedida do Pacífico', detail: 'Encerramento pontual às 06:00 D+1.' },
      ],
      primaryAccentHex: 0x06b6d4,
      secondaryAccentHex: 0xfacc15,
      robeColorPalette: [0x0f766e, 0x0284c7, 0xf8fafc, 0xd97706, 0x1e293b],
    };
  }

  // 14. International Global Fallback
  return {
    id: 'international_global',
    countryLabel: 'Internacional',
    regionName: 'Encontro Astronômico & Cultural Global',
    traditionalEventName: isWinter ? 'Solstício de Inverno Global' : 'Solstício de Verão Global',
    ritualTitle: isWinter
      ? 'Vigília Mundial do Solstício de Inverno (18h D-1 → 06h D+1)'
      : 'Vigília Mundial do Solstício de Verão (18h D-1 → 06h D+1)',
    structureType: 'druid_cairn',
    attireStyle: 'Roupas de expedição astronômica, mantas cerimoniais e lanternas individuais',
    musicalInstruments: 'Tambores acústicos, violões, flautas étnicas e sinos harmônicos',
    culinaryAndOfferings: 'Bebidas quentes de vigília, frutas frescas e guirlandas sazonais',
    attractions: [
      'Círculo de Fogueiras, Acampamento & Observação Estelar Noturna',
      'Música Acústica Tradicional & Dança de Celebração Local',
      'Registro Fotográfico Completo (Nascer, Meio-Dia Solar & Pôr do Sol)',
    ],
    nightRitualDesc:
      'Visitantes passam a noite entre o dia anterior e o solstício ao redor das fogueiras com música, lanternas e rituais locais até a alvorada.',
    sunriseRitualDesc:
      'Despertar coletivo antes do nascer do Sol para acompanhar e registrar o alinhamento nas três fases solares.',
    noonAndSunsetDesc:
      'Observação do meio-dia solar e do pôr do sol com câmeras apontadas, seguida pela última noite até as 06:00 pós-solstício.',
    ritualTimeline: [
      { windowLabel: '18:00 D-1', title: 'Abertura Oficial 18:00', detail: 'Montagem das tendas e acendimento das tochas.' },
      { windowLabel: '21:30 – Dawn', title: 'Vigília & Música Noturna', detail: 'Celebração ao redor das fogueiras e repouso em barracas.' },
      { windowLabel: 'Pré-Alvorada', title: 'Despertar Coletivo', detail: 'Público acorda e caminha ao círculo de pedras.' },
      { windowLabel: 'Nascer / Meio-Dia / Pôr', title: 'Registro dos 3 Marcos', detail: 'Fotos e medições em todo o dia do solstício.' },
      { windowLabel: 'Noite → 06:00 D+1', title: 'Fechamento às 06:00', detail: 'Vigília final noturna encerrando às 06:00 D+1.' },
    ],
    primaryAccentHex: 0x38bdf8,
    secondaryAccentHex: 0xfbbf24,
    robeColorPalette: [0x2563eb, 0x059669, 0xd97706, 0xf8fafc, 0x7c3aed],
  };
}

/**
 * Evaluates full Stonehenge 3D position/rotation, astronomical solar alignment,
 * and the 36-hour solstice festival state (18:00 D-1 to 06:00 D+1).
 */
export function evaluateStonehengeSimulation(args: {
  solarParams: SolarInputParameters;
  solarResults: SolarCalculationResult;
  config: StonehengeTerrainConfig;
  countryHint?: string;
}): StonehengeSimulationReport {
  const { solarParams, solarResults, config, countryHint } = args;
  const lat = solarParams.latitude;
  const lon = solarParams.longitude;
  const targetLongDeg = getTargetEclipticLongitudeForEvent(config.eventType, lat);

  // Pick nearest year around the simulator's current civil year
  const refCivilYear = solarResults.localCivilTimeDate.getUTCFullYear();
  let eventInstantUtcMs = solveEclipticEventUtcForYear(refCivilYear, targetLongDeg);

  // Determine the civil date (YYYY, MM, DD) of the event in the active timezone
  const eventOffsetHours = resolveActiveCivilOffsetForInstant(solarParams, eventInstantUtcMs);
  const eventLocalDateObj = new Date(eventInstantUtcMs + eventOffsetHours * 3600000);
  const evY = eventLocalDateObj.getUTCFullYear();
  const evM = eventLocalDateObj.getUTCMonth();
  const evD = eventLocalDateObj.getUTCDate();

  // Official 36-hour open event window:
  // Opens 18:00 on Day Before Solstice (D-1) -> Closes 06:00 on Day After Solstice (D+1)
  const approxStartMs = Date.UTC(evY, evM, evD - 1, 18, 0, 0) - eventOffsetHours * 3600000;
  const startOffset = resolveActiveCivilOffsetForInstant(solarParams, approxStartMs);
  const windowStartUtcMs = Date.UTC(evY, evM, evD - 1, 18, 0, 0) - startOffset * 3600000;

  const approxEndMs = Date.UTC(evY, evM, evD + 1, 6, 0, 0) - eventOffsetHours * 3600000;
  const endOffset = resolveActiveCivilOffsetForInstant(solarParams, approxEndMs);
  const windowEndUtcMs = Date.UTC(evY, evM, evD + 1, 6, 0, 0) - endOffset * 3600000;

  // Compute sunrise, solar noon, and sunset on the event day using astronomyEngine
  const noonSeedUtcMs = Date.UTC(evY, evM, evD, 12, 0, 0) - eventOffsetHours * 3600000;
  const noonSeedResult = calculateSolarPosition({
    ...solarParams,
    referenceDate: new Date(noonSeedUtcMs),
  });
  const dayPhenomena = calculateSolarDayPhenomena(
    { ...solarParams, referenceDate: new Date(noonSeedUtcMs) },
    noonSeedResult
  );

  const findPh = (id: string) => dayPhenomena.phenomena.find((p) => p.id === id);
  const sunrisePh = findPh('sunrise');
  const noonPh = findPh('solar_noon');
  const sunsetPh = findPh('sunset');

  // If sunrise/sunset don't occur (polar day/night), fallback cleanly to dawn/morning/solar-noon extremes
  const sunriseUtcMs =
    sunrisePh?.utcMs ??
    (dayPhenomena.minAltitudeDeg > 0
      ? Date.UTC(evY, evM, evD, 4, 0, 0) - eventOffsetHours * 3600000
      : null);
  const solarNoonUtcMs = noonPh?.utcMs ?? noonSeedUtcMs;
  const sunsetUtcMs =
    sunsetPh?.utcMs ??
    (dayPhenomena.minAltitudeDeg > 0
      ? Date.UTC(evY, evM, evD, 20, 0, 0) - eventOffsetHours * 3600000
      : null);

  const evalSolarAt = (utcMs: number) =>
    calculateSolarPosition({
      ...solarParams,
      referenceDate: new Date(utcMs),
    });

  const sunriseSolar = sunriseUtcMs !== null ? evalSolarAt(sunriseUtcMs) : evalSolarAt(solarNoonUtcMs);
  const noonSolar = evalSolarAt(solarNoonUtcMs);
  const sunsetSolar = sunsetUtcMs !== null ? evalSolarAt(sunsetUtcMs) : evalSolarAt(solarNoonUtcMs);

  const sunriseAzimuthDeg = round2(sunriseSolar.solarAzimuthDeg);
  const sunriseElevationDeg = round2(sunriseSolar.solarAltitudeDeg);
  const solarNoonAzimuthDeg = round2(noonSolar.solarAzimuthDeg);
  const solarNoonElevationDeg = round2(noonSolar.solarAltitudeDeg);
  const sunsetAzimuthDeg = round2(sunsetSolar.solarAzimuthDeg);
  const sunsetElevationDeg = round2(sunsetSolar.solarAltitudeDeg);

  // Target solar alignment selected by user
  let targetSolarAzimuthDeg = sunriseAzimuthDeg;
  let targetSolarElevationDeg = sunriseElevationDeg;
  let alignmentLabelPt = 'Nascer do Sol';
  if (config.targetAlignment === 'sunset') {
    targetSolarAzimuthDeg = sunsetAzimuthDeg;
    targetSolarElevationDeg = sunsetElevationDeg;
    alignmentLabelPt = 'Pôr do Sol';
  } else if (config.targetAlignment === 'current_sun') {
    targetSolarAzimuthDeg = round2(solarResults.solarAzimuthDeg);
    targetSolarElevationDeg = round2(solarResults.solarAltitudeDeg);
    alignmentLabelPt = 'Direção Solar Atual';
  }

  // Monument root transform (Rule 1: applied ONLY to monumentRootGroup!)
  // Local monument axis points -Z (Azimuth 0°). In right-handed Three.js:
  // Ry(alpha) rotates (0,0,-1) to (-sin alpha, 0, -cos alpha).
  // Compass azimuth Az has sun vector (sin Az, *, -cos Az), so Three.js rotation.y = -monumentAxisWorldAzimuthDeg * DEG2RAD.
  const monumentAxisWorldAzimuthDeg = round2(normalizeDeg360(targetSolarAzimuthDeg + config.yawDeg));
  const pitchDeg = round2(config.tiltDeg);
  const rollDeg = round2(config.rollDeg);
  const yLift = round3(
    Math.sin(Math.abs(pitchDeg) * DEG2RAD) * 16.5 + Math.sin(Math.abs(rollDeg) * DEG2RAD) * 5.5
  );

  const orientationJson: StonehengeOrientationJson = {
    event: STONEHENGE_EVENT_LABELS[config.eventType],
    solar_azimuth_deg: targetSolarAzimuthDeg,
    solar_elevation_deg: targetSolarElevationDeg,
    position: { x: 0, y: yLift, z: 0 },
    rotation_deg: {
      pitch: pitchDeg,
      yaw: monumentAxisWorldAzimuthDeg,
      roll: rollDeg,
    },
    tilt_applied_deg: pitchDeg,
  };

  const orientationExplanation =
    `Para ${STONEHENGE_EVENT_LABELS[config.eventType]} na Lat ${lat.toFixed(2)}° / Lon ${lon.toFixed(2)}°, o alinhamento com "${alignmentLabelPt}" usa o azimute solar exato de ${targetSolarAzimuthDeg.toFixed(2)}° (elevação ${targetSolarElevationDeg.toFixed(2)}°). ` +
    `Somado ao desvio horizontal (yaw base = ${config.yawDeg.toFixed(1)}°), o eixo principal do monumento aponta para ${monumentAxisWorldAzimuthDeg.toFixed(2)}°. ` +
    `A inclinação do terreno (tilt/pitch = ${pitchDeg.toFixed(1)}°) e o rolamento lateral (roll = ${rollDeg.toFixed(1)}°) são aplicados exclusivamente na raiz do grupo 3D em ordem Euler YXZ — preservando 100% da geometria relativa entre trílitos, círculo externo, bluestones, altar e Pedra do Calcanhar — elevando o centro em +${yLift.toFixed(2)} m para manter a base apoiada no relevo inclinado e alterando o ângulo aparente de incidência do feixe solar sobre o altar.`;

  // Cultural profile based on location
  const culture = resolveStonehengeCountryCulture(
    lat,
    lon,
    config.eventType,
    solarParams.timeZoneId,
    countryHint
  );

  // Evaluate 36h Event Window State for current simulator time
  const nowUtcMs = solarParams.referenceDate.getTime();
  const isFestivalOpen = nowUtcMs >= windowStartUtcMs && nowUtcMs <= windowEndUtcMs;

  const activeNowOffset = resolveActiveCivilOffsetForInstant(solarParams, nowUtcMs);
  const nowLocalDateStr = formatUtcOffsetAsLocalDateTime(nowUtcMs, activeNowOffset);

  const preDawnStartMs =
    sunriseUtcMs !== null ? sunriseUtcMs - 45 * 60000 : windowStartUtcMs + 10.5 * 3600000;
  const sunriseEndMs =
    sunriseUtcMs !== null ? sunriseUtcMs + 45 * 60000 : preDawnStartMs + 90 * 60000;
  const noonStartMs = solarNoonUtcMs - 30 * 60000;
  const noonEndMs = solarNoonUtcMs + 30 * 60000;
  const sunsetStartMs =
    sunsetUtcMs !== null ? sunsetUtcMs - 45 * 60000 : noonEndMs + 4 * 3600000;
  const sunsetEndMs =
    sunsetUtcMs !== null ? sunsetUtcMs + 35 * 60000 : sunsetStartMs + 80 * 60000;
  const closingStartMs = windowEndUtcMs - 30 * 60000;

  let activePhaseId: StonehengeSimulationReport['activePhaseId'] = 'closed_before';
  let activePhaseTitle = 'Fora da Janela do Festival (Portões Fechados)';
  let activePhaseDescription = `O evento especial abre às 18:00 do dia anterior (${formatUtcOffsetAsLocalDateTime(windowStartUtcMs, startOffset)}) e fecha às 06:00 do dia pós-solstício (${formatUtcOffsetAsLocalDateTime(windowEndUtcMs, endOffset)}).`;
  let awakeRatio = 0.25;
  let recordingRatio = 0.1;
  let ritualIntensity = 0.05;
  let firesAndLanternsOn = solarResults.solarAltitudeDeg < -1.5;

  if (nowUtcMs < windowStartUtcMs) {
    activePhaseId = 'closed_before';
  } else if (nowUtcMs > windowEndUtcMs) {
    activePhaseId = 'closed_after';
  } else if (nowUtcMs < windowStartUtcMs + 3 * 3600000) {
    activePhaseId = 'opening_1800';
    activePhaseTitle = '18:00 D-1 — Abertura Oficial & Montagem do Acampamento';
    activePhaseDescription = `Portões abertos às 18:00 do dia anterior! Visitantes chegam pela avenida, montam barracas e iniciam as atrações culturais (${culture.ritualTitle}).`;
    awakeRatio = 1.0;
    recordingRatio = 0.25;
    ritualIntensity = 0.65;
    firesAndLanternsOn = true;
  } else if (nowUtcMs < preDawnStartMs) {
    activePhaseId = 'night_vigil';
    activePhaseTitle = 'Vigília Noturna & Rituais Culturais';
    activePhaseDescription = culture.nightRitualDesc;
    awakeRatio = 0.58; // ~42% resting in glowing tents, 58% at fires & cultural rituals
    recordingRatio = 0.2;
    ritualIntensity = 1.0;
    firesAndLanternsOn = true;
  } else if (sunriseUtcMs !== null && nowUtcMs < sunriseUtcMs) {
    activePhaseId = 'pre_dawn_awakening';
    activePhaseTitle = 'Despertar Pré-Alvorada — Povo Acordando!';
    activePhaseDescription =
      'Faltam poucos minutos para o Nascer do Sol! Quem dormia nas barracas acorda, caminha ao círculo de pedras e posiciona câmeras rumo ao horizonte.';
    awakeRatio = 0.96;
    recordingRatio = 0.72;
    ritualIntensity = 0.85;
    firesAndLanternsOn = true;
  } else if (nowUtcMs <= sunriseEndMs) {
    activePhaseId = 'sunrise_capture';
    activePhaseTitle = '☀️ Nascer do Sol do Solstício — Registro Coletivo!';
    activePhaseDescription = `${culture.sunriseRitualDesc} Visitantes registram com fotos e vídeos o Sol nascendo sobre o monumento.`;
    awakeRatio = 1.0;
    recordingRatio = 1.0;
    ritualIntensity = 0.9;
    firesAndLanternsOn = solarResults.solarAltitudeDeg < 2;
  } else if (nowUtcMs < noonStartMs) {
    activePhaseId = 'morning_festivities';
    activePhaseTitle = 'Manhã do Solstício — Celebrações & Oficinas Culturais';
    activePhaseDescription = `Apresentações regionais (${culture.regionName}), música folclórica e visitação entre os trílitos.`;
    awakeRatio = 1.0;
    recordingRatio = 0.4;
    ritualIntensity = 0.7;
    firesAndLanternsOn = false;
  } else if (nowUtcMs <= noonEndMs) {
    activePhaseId = 'solar_noon_capture';
    activePhaseTitle = '☀️ Meio-Dia Solar — Registro do Zênite & Sombra Mínima!';
    activePhaseDescription =
      'Culminação máxima do Sol! Multidão reunida junto à Pedra do Altar fotografando e registrando o menor comprimento de sombra do dia.';
    awakeRatio = 1.0;
    recordingRatio = 0.95;
    ritualIntensity = 0.75;
    firesAndLanternsOn = false;
  } else if (nowUtcMs < sunsetStartMs) {
    activePhaseId = 'afternoon_rituals';
    activePhaseTitle = 'Tarde do Solstício — Música & Preparação para o Ocaso';
    activePhaseDescription = `Atividades culturais locais (${culture.attractions[0]}) com público circulando pelo círculo sarsen e campings.`;
    awakeRatio = 1.0;
    recordingRatio = 0.45;
    ritualIntensity = 0.75;
    firesAndLanternsOn = solarResults.solarAltitudeDeg < 5;
  } else if (nowUtcMs <= sunsetEndMs) {
    activePhaseId = 'sunset_capture';
    activePhaseTitle = '🌇 Pôr do Sol do Solstício — Registro do Ocaso!';
    activePhaseDescription =
      'Pessoas voltadas para o horizonte do poente registrando o pôr do Sol do solstício enquanto tochas e fogueiras voltam a acender.';
    awakeRatio = 1.0;
    recordingRatio = 1.0;
    ritualIntensity = 0.95;
    firesAndLanternsOn = true;
  } else if (nowUtcMs < closingStartMs) {
    activePhaseId = 'post_solstice_night';
    activePhaseTitle = 'Noite Pós-Solstício — Fogueiras & Última Vigília';
    activePhaseDescription = `Segunda noite no local até o fechamento às 06:00: rodas de música, fogueiras acesas e observação astronômica (${culture.regionName}).`;
    awakeRatio = 0.52;
    recordingRatio = 0.22;
    ritualIntensity = 0.85;
    firesAndLanternsOn = true;
  } else {
    activePhaseId = 'closing_0600';
    activePhaseTitle = '06:00 D+1 — Encerramento Oficial do Festival';
    activePhaseDescription =
      'Amanhecer pós-solstício às 06:00! Público desmontando barracas e deixando a avenida após 36 horas de celebração.';
    awakeRatio = 0.95;
    recordingRatio = 0.2;
    ritualIntensity = 0.3;
    firesAndLanternsOn = solarResults.solarAltitudeDeg < 0;
  }

  const milestones: StonehengeJumpMilestone[] = [
    {
      id: 'opening_1800',
      label: 'Abertura 18:00 (D-1)',
      shortTimeStr: formatUtcOffsetAsLocalDateTime(windowStartUtcMs, startOffset),
      utcMs: windowStartUtcMs,
    },
    {
      id: 'night_vigil',
      label: 'Vigília Noturna (23:30 D-1)',
      shortTimeStr: formatUtcOffsetAsLocalDateTime(
        Date.UTC(evY, evM, evD - 1, 23, 30, 0) - startOffset * 3600000,
        startOffset
      ),
      utcMs: Date.UTC(evY, evM, evD - 1, 23, 30, 0) - startOffset * 3600000,
    },
    {
      id: 'pre_dawn',
      label: 'Despertar Pré-Alvorada',
      shortTimeStr: formatUtcOffsetAsTime(preDawnStartMs + 10 * 60000, eventOffsetHours),
      utcMs: preDawnStartMs + 10 * 60000,
    },
    {
      id: 'sunrise',
      label: 'Nascer do Sol',
      shortTimeStr: sunriseUtcMs !== null ? formatUtcOffsetAsTime(sunriseUtcMs, eventOffsetHours) : 'N/D',
      utcMs: sunriseUtcMs ?? preDawnStartMs + 45 * 60000,
    },
    {
      id: 'solar_noon',
      label: 'Meio-Dia Solar',
      shortTimeStr: formatUtcOffsetAsTime(solarNoonUtcMs, eventOffsetHours),
      utcMs: solarNoonUtcMs,
    },
    {
      id: 'sunset',
      label: 'Pôr do Sol',
      shortTimeStr: sunsetUtcMs !== null ? formatUtcOffsetAsTime(sunsetUtcMs, eventOffsetHours) : 'N/D',
      utcMs: sunsetUtcMs ?? sunsetStartMs + 45 * 60000,
    },
    {
      id: 'post_night',
      label: 'Noite Pós-Solstício (22:00)',
      shortTimeStr: formatUtcOffsetAsLocalDateTime(
        Date.UTC(evY, evM, evD, 22, 0, 0) - endOffset * 3600000,
        endOffset
      ),
      utcMs: Date.UTC(evY, evM, evD, 22, 0, 0) - endOffset * 3600000,
    },
    {
      id: 'closing_0600',
      label: 'Fechamento 06:00 (D+1)',
      shortTimeStr: formatUtcOffsetAsLocalDateTime(windowEndUtcMs - 60000, endOffset),
      utcMs: windowEndUtcMs - 60000,
    },
  ];

  // Ensure nowLocalDateStr is kept informative in debug/UI
  void nowLocalDateStr;

  return {
    eventType: config.eventType,
    eventLabelPt: STONEHENGE_EVENT_LABELS[config.eventType],
    eventInstantUtcMs,
    eventLocalDateFormatted: formatUtcOffsetAsLocalDateTime(eventInstantUtcMs, eventOffsetHours),
    windowStartUtcMs,
    windowEndUtcMs,
    windowStartLocalFormatted: formatUtcOffsetAsLocalDateTime(windowStartUtcMs, startOffset),
    windowEndLocalFormatted: formatUtcOffsetAsLocalDateTime(windowEndUtcMs, endOffset),
    isFestivalOpen,
    activePhaseId,
    activePhaseTitle,
    activePhaseDescription,
    awakeRatio,
    recordingRatio,
    ritualIntensity,
    firesAndLanternsOn,
    culture,
    sunriseUtcMs,
    sunriseLocalStr: sunriseUtcMs !== null ? formatUtcOffsetAsTime(sunriseUtcMs, eventOffsetHours) : 'Sol Contínuo / Noite Polar',
    sunriseAzimuthDeg,
    sunriseElevationDeg,
    solarNoonUtcMs,
    solarNoonLocalStr: formatUtcOffsetAsTime(solarNoonUtcMs, eventOffsetHours),
    solarNoonAzimuthDeg,
    solarNoonElevationDeg,
    sunsetUtcMs,
    sunsetLocalStr: sunsetUtcMs !== null ? formatUtcOffsetAsTime(sunsetUtcMs, eventOffsetHours) : 'Sol Contínuo / Noite Polar',
    sunsetAzimuthDeg,
    sunsetElevationDeg,
    targetSolarAzimuthDeg,
    targetSolarElevationDeg,
    monumentAxisWorldAzimuthDeg,
    orientationExplanation,
    orientationJson,
    orientationJsonString: JSON.stringify(orientationJson, null, 2),
    milestones,
  };
}
