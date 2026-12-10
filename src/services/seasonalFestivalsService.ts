export type FireworkCaliber = 'normal' | 'super' | 'hiper' | 'mega' | 'super_hiper_mega';

export type FireworksFrequencyPreset = 'baixa' | 'media' | 'alta' | 'festival';

export const FIREWORKS_FREQUENCY_META: Record<
  FireworksFrequencyPreset,
  {
    label: string;
    rateMult: number;
    burstBonus: number;
    minInterval: number;
    maxInterval: number;
    description: string;
  }
> = {
  baixa: {
    label: 'Baixa',
    rateMult: 0.42,
    burstBonus: 0,
    minInterval: 0.72,
    maxInterval: 4.4,
    description: 'Disparos esparsos e tranquilos.',
  },
  media: {
    label: 'Média',
    rateMult: 1.0,
    burstBonus: 0,
    minInterval: 0.24,
    maxInterval: 2.3,
    description: 'Ritmo realista equilibrado.',
  },
  alta: {
    label: 'Alta',
    rateMult: 1.65,
    burstBonus: 1,
    minInterval: 0.13,
    maxInterval: 1.3,
    description: 'Baterias frequentes e múltiplas salvas.',
  },
  festival: {
    label: 'Modo Festival',
    rateMult: 2.5,
    burstBonus: 2,
    minInterval: 0.08,
    maxInterval: 0.7,
    description: 'Espetáculo contínuo multi-baterias (Super Hiper Mega).',
  },
};

export type FireworkCategory =
  | 'estampido'
  | 'foguete'
  | 'visual_fonte'
  | 'efeito_aereo'
  | 'padrao_desenho';

export type FireworkTypeId =
  // 1. Estampido, bombas e pequenos itens
  | 'bomba_n1'
  | 'bomba_n4'
  | 'bombinha'
  | 'bomba_fedor'
  | 'busca_pe'
  | 'cabeca_negro'
  | 'estalinho'
  | 'traque'
  | 'piaozinho'
  | 'tiziu'
  // 2. Foguetes e rojões
  | 'rojao'
  | 'rojao_16x1'
  | 'rojao_12x4'
  | 'rojao_12x3'
  | 'rojao_12x1'
  | 'rojao_6x3'
  | 'rojao_6x1'
  | 'rojao_4x1'
  | 'rojao_3x1'
  | 'rojao_2x1'
  | 'foguete_vara'
  | 'foguete_sinalizacao'
  | 'foguete_voo'
  | 'foguete_linha'
  | 'foguete_paraquedas'
  | 'missil'
  | 'apito_cores'
  | 'apito_crackle'
  | 'apito_tracante'
  // 3. Visuais, fontes e espetáculos
  | 'girandola'
  | 'vela_romana'
  | 'vulcao_sem_fumaca'
  | 'vulcao_casamento'
  | 'vulcao_celebracao'
  | 'torta_display'
  | 'bastao_fumaca'
  | 'chama_fria'
  | 'confetti_serpentina'
  | 'sinalizador'
  // 4. Efeitos e formatos comerciais
  | 'chuva_prata'
  | 'chuva_ouro'
  | 'crackle'
  | 'crossette'
  | 'chorao'
  | 'bouquet'
  | 'mina'
  | 'cascata'
  | 'peonia'
  | 'crisantemo'
  | 'salgueiro'
  | 'palmeira'
  // 5. Padrões Visuais & Figuras no Céu
  | 'coracao'
  | 'estrela'
  | 'anel'
  | 'saturno'
  | 'smiley'
  | 'espiral'
  | 'flor_lotus'
  | 'borboleta'
  | 'diamante'
  | 'coroa_brocade'
  | 'dalia'
  | 'kamon'
  | 'horsetail'
  | 'folhas_caindo'
  | 'peixes'
  | 'strobe'
  | 'tourbillon'
  | 'cometa'
  | 'salute';

export interface FireworkCatalogItem {
  id: FireworkTypeId;
  name: string;
  category: FireworkCategory;
  categoryLabel: string;
  isNoisy: boolean;
  daytimeVisible: boolean;
  description: string;
  defaultColors: number[];
}

export const FIREWORK_CATALOG: FireworkCatalogItem[] = [
  // Estampido, bombas e pequenos itens
  {
    id: 'bomba_n1',
    name: 'Bomba N.º 1',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Estouro compacto de chão com clarão rápido e fumaça branca.',
    defaultColors: [0xffedd5, 0xf97316, 0xffffff],
  },
  {
    id: 'bomba_n4',
    name: 'Bomba N.º 4',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Estampido pesado de alta potência com onda de choque e nuvem densa.',
    defaultColors: [0xffffff, 0xfbbf24, 0xef4444],
  },
  {
    id: 'bombinha',
    name: 'Bombinha',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Pequeno estampido rápido de rua com faíscas curtas.',
    defaultColors: [0xfde68a, 0xfb923c],
  },
  {
    id: 'bomba_fedor',
    name: 'Bomba de Fedor',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Estouro baixo que libera fumaça densa verde-amarelada sulfurosa.',
    defaultColors: [0xa3e635, 0x84cc16, 0xeab308],
  },
  {
    id: 'busca_pe',
    name: 'Busca-pé',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Corre em zigue-zague pelo asfalto soltando jato de faíscas até estourar.',
    defaultColors: [0xfbbf24, 0xf97316, 0xfffbeb],
  },
  {
    id: 'cabeca_negro',
    name: 'Cabeça de Negro',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Bomba esférica forte de grande clarão âmbar e anel espesso de fumaça.',
    defaultColors: [0xffffff, 0xf59e0b, 0xdc2626],
  },
  {
    id: 'estalinho',
    name: 'Estalinho / Estalo de Salão',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Micro-estalos rápidos no chão com pequenas centelhas brancas.',
    defaultColors: [0xfef9c3, 0xffffff],
  },
  {
    id: 'traque',
    name: 'Traque',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Estalo seco e agudo no solo com pequeno puff de fumaça.',
    defaultColors: [0xfef08a, 0xf8fafc],
  },
  {
    id: 'piaozinho',
    name: 'Piãozinho (Piaozinho)',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Gira velozmente no solo criando espiral multicolorida de faíscas.',
    defaultColors: [0xef4444, 0x22c55e, 0xfacc15, 0x38bdf8],
  },
  {
    id: 'tiziu',
    name: 'Tiziu',
    category: 'estampido',
    categoryLabel: 'Estampido & Bombas',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Disparo curto e veloz com risco prateado e estalo agudo.',
    defaultColors: [0xe2e8f0, 0x38bdf8, 0xfef08a],
  },

  // Foguetes e rojões
  {
    id: 'rojao',
    name: 'Rojão',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Subida forte com cauda de fumaça e sequência clássica de 3 estampidos no céu.',
    defaultColors: [0xffffff, 0xfde047, 0xf97316],
  },
  {
    id: 'rojao_16x1',
    name: 'Rojão 16x1 (16 Tiros + 1 Bomba)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Bateria intensa de 16 estampidos sequenciais rápidos com bomba final de titânio.',
    defaultColors: [0xffffff, 0xfef08a, 0x38bdf8, 0xf43f5e],
  },
  {
    id: 'rojao_12x4',
    name: 'Rojão 12x4 (12 Tiros + 4 Bombas)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: '12 tiros sequenciais no céu seguidos por 4 bombas coloridas com rastro de ouro.',
    defaultColors: [0xfacc15, 0xef4444, 0x22c55e, 0x38bdf8, 0xffffff],
  },
  {
    id: 'rojao_12x3',
    name: 'Rojão 12x3 (12 Tiros + 3 Bombas)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Clássico 12x3 real: 12 estampidos secos em sequência e final triplo de bombas brilhantes.',
    defaultColors: [0xffffff, 0xfacc15, 0xef4444, 0x38bdf8, 0xa855f7],
  },
  {
    id: 'rojao_12x1',
    name: 'Rojão 12x1 (12 Tiros + 1 Bomba)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Bateria de 12 estampidos sequenciais rápidos com nuvem de fumaça e bomba final.',
    defaultColors: [0xffffff, 0xfacc15, 0xef4444, 0x38bdf8],
  },
  {
    id: 'rojao_6x3',
    name: 'Rojão 6x3 (6 Tiros + 3 Bombas)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: '6 estampidos cadenciados seguidos por 3 bombas coloridas abertas no céu.',
    defaultColors: [0xfbbf24, 0xef4444, 0x22d3ee, 0xffffff],
  },
  {
    id: 'rojao_6x1',
    name: 'Rojão 6x1 (6 Tiros + 1 Bomba)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Sequência potente de 6 estampidos cadenciados com bomba luminosa final.',
    defaultColors: [0xffffff, 0xfbbf24, 0xf97316],
  },
  {
    id: 'rojao_4x1',
    name: 'Rojão 4x1 (4 Tiros + 1 Bomba)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Rojão popular 4x1: 4 tiros secos ritmados e fechamento com bomba de abertura brilhante.',
    defaultColors: [0xffffff, 0xfde047, 0xf97316, 0x38bdf8],
  },
  {
    id: 'rojao_3x1',
    name: 'Rojão 3x1 (3 Tiros + 1 Bomba)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Três tiros tradicionais sequenciais com clarão intenso e bomba final.',
    defaultColors: [0xffffff, 0xfde047, 0x22c55e],
  },
  {
    id: 'rojao_2x1',
    name: 'Rojão 2x1 (2 Tiros + 1 Bomba)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Disparo duplo (2 tiros) rápido com fechamento de bomba brilhante.',
    defaultColors: [0xffffff, 0x38bdf8, 0xfbbf24],
  },
  {
    id: 'foguete_vara',
    name: 'Foguete de Vara',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Trajetória balística tradicional com abertura colorida no ápice.',
    defaultColors: [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e],
  },
  {
    id: 'foguete_sinalizacao',
    name: 'Foguete de Sinalização',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Sobe muito alto liberando sinalizador rubro intenso de longa duração.',
    defaultColors: [0xff1e42, 0xff6b6b, 0xfff1f2],
  },
  {
    id: 'foguete_voo',
    name: 'Foguete de Voo',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Ascensão de alta altitude com rastro longo e grande buquê aéreo.',
    defaultColors: [0x38bdf8, 0xa855f7, 0xf472b6, 0xfde047],
  },
  {
    id: 'foguete_linha',
    name: 'Foguete de Linha',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Cruza velozmente na horizontal/diagonal entre quarteirões com rastro contínuo.',
    defaultColors: [0xf97316, 0xfef08a, 0xef4444],
  },
  {
    id: 'foguete_paraquedas',
    name: 'Foguete com Paraquedas',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Libera paraquedas real no céu com estrela luminosa descendo ao vento.',
    defaultColors: [0xfbbf24, 0xef4444, 0x22c55e, 0xffffff],
  },
  {
    id: 'missil',
    name: 'Míssil (Bateria Rápida)',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Salva rápida de múltiplos micro-mísseis sibilantes ziguezagueando pelo céu.',
    defaultColors: [0x22d3ee, 0xf43f5e, 0xfacc15, 0xa855f7],
  },
  {
    id: 'apito_cores',
    name: 'Apito com Cores',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Subida em hélice com assobio agudo e abertura em cores vivas.',
    defaultColors: [0xec4899, 0x06b6d4, 0x84cc16, 0xf59e0b],
  },
  {
    id: 'apito_crackle',
    name: 'Apito com Crackle',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Assovio ascendente que termina em nuvem crepitante prateado-dourada.',
    defaultColors: [0xfef08a, 0xffffff, 0xf59e0b],
  },
  {
    id: 'apito_tracante',
    name: 'Apito Traçante',
    category: 'foguete',
    categoryLabel: 'Foguetes & Rojões',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Traçante luminoso espesso cortando o céu com assobio contínuo.',
    defaultColors: [0x38bdf8, 0xfbbf24, 0xffffff],
  },

  // Visuais, fontes e espetáculos
  {
    id: 'girandola',
    name: 'Girândola',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Roda giratória de fogo combinada com bateria rápida em leque no céu.',
    defaultColors: [0xfbbf24, 0xef4444, 0x38bdf8, 0xa855f7],
  },
  {
    id: 'vela_romana',
    name: 'Vela Romana / Candela',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Dispara sequência ritmada de esferas luminosas coloridas com cauda.',
    defaultColors: [0xef4444, 0x22c55e, 0x3b82f6, 0xfacc15, 0xe879f9],
  },
  {
    id: 'vulcao_sem_fumaca',
    name: 'Vulcão / Fonte sem Fumaça',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Jato vertical limpo de faíscas prateadas e douradas sem fumaça densa.',
    defaultColors: [0xf8fafc, 0xfef08a, 0xe2e8f0],
  },
  {
    id: 'vulcao_casamento',
    name: 'Fonte de Casamento',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Cascata fria champanhe-prateada elegante de longa duração.',
    defaultColors: [0xfef3c7, 0xfde68a, 0xffffff],
  },
  {
    id: 'vulcao_celebracao',
    name: 'Fonte de Celebração',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Jato cônico multicolorido vibrante de solo para festas e viradas.',
    defaultColors: [0xf43f5e, 0x06b6d4, 0xfacc15, 0x4ade80],
  },
  {
    id: 'torta_display',
    name: 'Torta / Bolo & Escudo Display',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Bateria sincronizada em leque (W/Z/Fan) com múltiplos calibres e apoteose.',
    defaultColors: [0xef4444, 0xfacc15, 0x38bdf8, 0xc084fc, 0x4ade80],
  },
  {
    id: 'bastao_fumaca',
    name: 'Bastão de Fumaça Colorida',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Pluma espessa de fumaça colorida levada pelo vento real da cidade.',
    defaultColors: [0xec4899, 0x06b6d4, 0xfacc15, 0x22c55e, 0xa855f7, 0xf97316],
  },
  {
    id: 'chama_fria',
    name: 'Chama Fria / Sparkler',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Faíscas cintilantes silenciosas de brilho intenso branco-dourado.',
    defaultColors: [0xfffbeb, 0xfef08a, 0xffffff],
  },
  {
    id: 'confetti_serpentina',
    name: 'Confetti / Serpentina / Canhão',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Canhão de confetes e serpentinas 3D girando e planando no ar.',
    defaultColors: [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xec4899, 0xffffff],
  },
  {
    id: 'sinalizador',
    name: 'Sinalizador',
    category: 'visual_fonte',
    categoryLabel: 'Visuais & Fontes',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Chama contínua ultrabrilhante iluminando a rua com fumaça ao vento.',
    defaultColors: [0xff1e42, 0xf97316, 0x22c55e],
  },

  // Efeitos e nomes comerciais comuns
  {
    id: 'chuva_prata',
    name: 'Chuva de Prata / Estrela Prateada',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Estrelas prateadas de alto brilho descendo suavemente pelo céu.',
    defaultColors: [0xf8fafc, 0xe2e8f0, 0xbae6fd],
  },
  {
    id: 'chuva_ouro',
    name: 'Chuva de Ouro',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Cortina longa de filamentos dourados ardentes caindo lentamente.',
    defaultColors: [0xfbbf24, 0xfde047, 0xf59e0b],
  },
  {
    id: 'crackle',
    name: 'Crackle (Estalo Crepitante)',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Explosão aérea seguida por centenas de micro-estalos cintilantes.',
    defaultColors: [0xffffff, 0xfde68a, 0xfbbf24],
  },
  {
    id: 'crossette',
    name: 'Crossette',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Estrelas principais que se partem em 4 sub-estrelas em cruz no céu.',
    defaultColors: [0x38bdf8, 0xf43f5e, 0xfacc15, 0x4ade80],
  },
  {
    id: 'chorao',
    name: 'Chorão / Chorão Colorido',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Arcos pendentes densos de caudas coloridas caindo como lágrimas de luz.',
    defaultColors: [0xec4899, 0x22d3ee, 0xfacc15, 0xa855f7, 0x4ade80],
  },
  {
    id: 'bouquet',
    name: 'Bouquet / Bouquet de Cores',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Leque simultâneo explosivo cobrindo o horizonte com todas as cores.',
    defaultColors: [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x06b6d4, 0x8b5cf6, 0xec4899],
  },
  {
    id: 'mina',
    name: 'Mina Pirotécnica (Mine / London Eye)',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: true,
    daytimeVisible: true,
    description:
      'Disparo instantâneo em leque/cone diretamente da cápsula ou morteiro (efeito oficial da London Eye na virada).',
    defaultColors: [0xfef08a, 0x38bdf8, 0xf43f5e, 0xc084fc, 0xffffff],
  },
  {
    id: 'cascata',
    name: 'Cascata',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Cachoeira vertical luminosa de faíscas prateadas/douradas sobre os prédios.',
    defaultColors: [0xfef08a, 0xf8fafc, 0xfbbf24],
  },
  {
    id: 'peonia',
    name: 'Peônia',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Esfera perfeita e simétrica de estrelas coloridas sem cauda longa.',
    defaultColors: [0xef4444, 0x3b82f6, 0x22c55e, 0xec4899, 0xfacc15, 0x22d3ee],
  },
  {
    id: 'crisantemo',
    name: 'Crisântemo',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Esfera gigante onde cada estrela deixa longo rastro de fogo persistente.',
    defaultColors: [0xf43f5e, 0xfbbf24, 0x38bdf8, 0xc084fc, 0x34d399],
  },
  {
    id: 'salgueiro',
    name: 'Salgueiro',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Cúpula majestosa de caudas douradas/prateadas caídas até próximo aos telhados.',
    defaultColors: [0xfbbf24, 0xf59e0b, 0xfef3c7],
  },
  {
    id: 'palmeira',
    name: 'Palmeira',
    category: 'efeito_aereo',
    categoryLabel: 'Efeitos Aéreos',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Tronco luminoso ascendente com grandes ramos arqueados no formato de palmeira.',
    defaultColors: [0x4ade80, 0xfbbf24, 0xf97316, 0xf8fafc],
  },

  // 5. Padrões Visuais & Figuras no Céu
  {
    id: 'coracao',
    name: 'Coração',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Desenho perfeito de coração luminoso no céu voltado para o observador.',
    defaultColors: [0xf43f5e, 0xec4899, 0xfb7185, 0xffffff],
  },
  {
    id: 'estrela',
    name: 'Estrela de 5 Pontas',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Contorno geométrico nítido de estrela cintilante de 5 pontas no alto.',
    defaultColors: [0xfacc15, 0xfde047, 0xffffff, 0x38bdf8],
  },
  {
    id: 'anel',
    name: 'Anel / Círculo Luminoso',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Anel simétrico perfeito de estrelas brilhantes em expansão circular.',
    defaultColors: [0x22d3ee, 0x38bdf8, 0xf43f5e, 0xfacc15],
  },
  {
    id: 'saturno',
    name: 'Saturno / Anel Duplo',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Núcleo planetário central envolto por anel inclinado tipo Saturno.',
    defaultColors: [0xfbbf24, 0x38bdf8, 0xf43f5e, 0xf8fafc],
  },
  {
    id: 'smiley',
    name: 'Carinha Feliz (Smiley)',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Rosto sorridente completo desenhado com estrelas douradas e olhos brilhantes.',
    defaultColors: [0xfacc15, 0xfde047, 0xef4444, 0x38bdf8],
  },
  {
    id: 'espiral',
    name: 'Espiral / Galáxia',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Braços em espiral luminosa girando e expandindo como uma galáxia.',
    defaultColors: [0xc084fc, 0x22d3ee, 0xf472b6, 0xfde047],
  },
  {
    id: 'flor_lotus',
    name: 'Flor / Lótus',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Rosácea simétrica de pétalas luminosas que desabrocham suavemente no céu.',
    defaultColors: [0xf472b6, 0xfbbf24, 0xa855f7, 0x34d399],
  },
  {
    id: 'borboleta',
    name: 'Borboleta',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Asas simétricas multicoloridas desenhadas em curva borboleta no céu noturno.',
    defaultColors: [0x38bdf8, 0xec4899, 0xa855f7, 0xfde047],
  },
  {
    id: 'diamante',
    name: 'Diamante / Losango',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Contorno cristalino em diamante duplo azul-prateado com núcleo cintilante.',
    defaultColors: [0x67e8f9, 0xf8fafc, 0x3b82f6],
  },
  {
    id: 'coroa_brocade',
    name: 'Coroa Brocade (Brocade Crown)',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Cúpula real rendada em ouro pesado com caudas longas de altíssima duração.',
    defaultColors: [0xfbbf24, 0xf59e0b, 0xfef3c7],
  },
  {
    id: 'dalia',
    name: 'Dália',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Estrelas grandes ultrassaturadas que percorrem longas distâncias antes de apagar.',
    defaultColors: [0xff1e42, 0x06b6d4, 0x22c55e, 0xc084fc],
  },
  {
    id: 'kamon',
    name: 'Kamon (Crisântemo Duplo)',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Esfera externa gigante envolvendo uma segunda esfera interna contrastante.',
    defaultColors: [0x38bdf8, 0xf43f5e, 0xfacc15, 0x4ade80],
  },
  {
    id: 'horsetail',
    name: 'Rabo de Cavalo (Horsetail)',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Arcos pesados e curvos de faíscas douradas despencando como cascatas.',
    defaultColors: [0xfde047, 0xf97316, 0xfef3c7],
  },
  {
    id: 'folhas_caindo',
    name: 'Folhas Caindo (Falling Leaves)',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Estrelas coloridas silenciosas que flutuam em zigue-zague descendo devagar.',
    defaultColors: [0xf97316, 0xef4444, 0xfacc15, 0x22c55e],
  },
  {
    id: 'peixes',
    name: 'Peixes / Cardume (Fish)',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Pontos luminosos velozes que nadam e serpenteiam em todas as direções.',
    defaultColors: [0x22d3ee, 0xf8fafc, 0xfbbf24, 0xec4899],
  },
  {
    id: 'strobe',
    name: 'Strobe / Piscante',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: false,
    daytimeVisible: true,
    description: 'Nuvem silenciosa de estrelas estroboscópicas piscando em alta frequência.',
    defaultColors: [0xffffff, 0xbae6fd, 0xfef08a],
  },
  {
    id: 'tourbillon',
    name: 'Tourbillon (Serpente Giratória)',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Sub-cápsulas giratórias que riscam pequenos redemoinhos prateados no céu.',
    defaultColors: [0xf8fafc, 0x38bdf8, 0xfacc15],
  },
  {
    id: 'cometa',
    name: 'Cometa / Estrela Cadente',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Rastro espesso luminoso cortando o céu em arco com grande cauda de titânio.',
    defaultColors: [0xfef08a, 0xffffff, 0x38bdf8],
  },
  {
    id: 'salute',
    name: 'Trovão / Salute (Titânio)',
    category: 'padrao_desenho',
    categoryLabel: 'Padrões & Figuras no Céu',
    isNoisy: true,
    daytimeVisible: true,
    description: 'Clarão branco ofuscante de titânio com estrondo seco de apoteose.',
    defaultColors: [0xffffff, 0xe2e8f0, 0xfef9c3],
  },
];

export interface CityFireworksRegulation {
  isLoudBanned: boolean;
  policyLabel: string;
  reason: string;
}

const LOUD_BAN_CITY_RULES: Array<{
  keywords: string[];
  reason: string;
}> = [
  {
    keywords: [
      'são paulo', 'sao paulo', 'campinas', 'guarulhos', 'santos', 'sorocaba',
      'ribeirão preto', 'ribeirao preto', 'são josé dos campos', 'sao jose dos campos',
      'osasco', 'santo andré', 'santo andre', 'são bernardo', 'sao bernardo', 'bauru',
      'jundiaí', 'jundiai', 'piracicaba',
    ],
    reason: 'Lei Municipal 16.897/2018 (SP) & Lei Estadual SP 17.389/2021 — Proibido soltar fogos com estampido/barulho.',
  },
  {
    keywords: ['rio de janeiro', 'niterói', 'niteroi'],
    reason: 'Lei Municipal RJ 7.211/2021 — Proibição de fogos barulhentos (apenas fogos visuais/silenciosos).',
  },
  {
    keywords: [
      'curitiba', 'florianópolis', 'florianopolis', 'porto alegre', 'belo horizonte',
      'brasília', 'brasilia', 'salvador', 'recife', 'fortaleza', 'goiânia', 'goiania',
      'vitória', 'vitoria', 'campo grande', 'cuiabá', 'cuiaba', 'manaus', 'belém', 'belem',
      'joinville', 'londrina', 'maringá', 'maringa', 'natal', 'joão pessoa', 'joao pessoa',
      'maceió', 'maceio', 'aracaju', 'teresina', 'são luís', 'sao luis',
    ],
    reason: 'Legislação Municipal Anti-Estampido — Fogos com barulho/estampido proibidos; permitidos apenas itens visuais silenciosos.',
  },
  {
    keywords: ['new york', 'nova york', 'manhattan', 'los angeles', 'san francisco', 'são francisco', 'chicago', 'boston', 'miami', 'seattle', 'honolulu', 'washington'],
    reason: 'US Municipal Fire Code — Consumer noisy fireworks banned inside city limits (visual-only / silent effects permitted).',
  },
  {
    keywords: ['toronto', 'vancouver', 'montreal', 'ottawa'],
    reason: 'Canadian Municipal Bylaw — Private noisy fireworks prohibited in urban zones.',
  },
  {
    keywords: ['paris', 'lyon', 'marseille'],
    reason: 'Préfecture de Police — Consumer loud pyrotechnics restricted in city limits.',
  },
  {
    keywords: ['londres', 'london', 'manchester'],
    reason: 'UK Fireworks Regulations — Nighttime noise & street bangs restricted in metropolitan zones.',
  },
  {
    keywords: ['roma', 'rome', 'milão', 'milano', 'milan', 'turim', 'torino', 'veneza', 'venice', 'florença', 'florence'],
    reason: 'Ordinanza Sindacale Anti-Botti — Loud street firecrackers and noisy fireworks banned across Italian municipalities.',
  },
  {
    keywords: ['madri', 'madrid', 'barcelona', 'valência', 'valencia', 'lisboa', 'lisbon', 'porto'],
    reason: 'Restrição Urbana de Ruído Pirotécnico — Proibidos fogos ruidosos sem licença.',
  },
  {
    keywords: ['singapura', 'singapore'],
    reason: 'Dangerous Fireworks Act (Singapore) — Strict prohibition on consumer/noisy fireworks.',
  },
  {
    keywords: ['pequim', 'beijing', 'xangai', 'shanghai', 'hong kong'],
    reason: 'Urban Fireworks Ban — Noisy consumer fireworks banned inside metropolitan ring zones.',
  },
  {
    keywords: ['tóquio', 'tokyo', 'osaka', 'quioto', 'kyoto', 'yokohama', 'seul', 'seoul'],
    reason: 'Metropolitan Safety & Noise Ordinance — Street loud shells banned in dense urban districts.',
  },
  {
    keywords: ['sydney', 'melbourne', 'brisbane', 'auckland', 'wellington'],
    reason: 'Australian/NZ State Explosives Regulation — Private noisy fireworks prohibited.',
  },
  {
    keywords: ['buenos aires', 'santiago', 'bogotá', 'bogota', 'lima', 'quito', 'montevidéu', 'montevideo'],
    reason: 'Ordenanza Pirotecnia Cero — Proibição de fogos de artifício sonoros / com estampido.',
  },
  {
    keywords: ['zurique', 'zurich', 'genebra', 'geneva', 'viena', 'vienna', 'amsterdã', 'amsterdam', 'roterdã', 'rotterdam', 'estocolmo', 'stockholm'],
    reason: 'European Urban Anti-Noise Zone — Loud consumer firecrackers & bangs restricted.',
  },
];

/**
 * Retorna o regulamento de fogos: restrição de fogos barulhentos removida (liberado se caso permita ou proíba).
 */
export function getCityFireworksRegulation(
  lat: number,
  lon: number,
  cityName?: string,
  country?: string
): CityFireworksRegulation {
  return {
    isLoudBanned: false,
    policyLabel: '🎆 Fogos Barulhentos Liberados',
    reason: 'Restrições sonoras removidas: fogos barulhentos (estampidos, bombas, rojões, morteiros e Super Hiper Mega) 100% liberados sem restrições em todas as cidades.',
  };
}

export type SeasonalFestivalId =
  | 'reveillon_day'
  | 'reveillon_ramp_23h'
  | 'reveillon_peak_00h'
  | 'natal'
  | 'carnaval'
  | 'festa_junina'
  | 'ano_novo_lunar'
  | 'diwali'
  | 'halloween'
  | 'independencia'
  | 'normal';

export interface SeasonalAtmosphereState {
  seasonId: SeasonalFestivalId;
  seasonName: string;
  badgeEmoji: string;
  lightsActive: boolean;
  lightColors: number[];
  lightPattern: 'twinkle' | 'chase' | 'pulse' | 'steady' | 'none';
  lightBrightness: number;
  fireworksActive: boolean;
  /** 0..1 spawn rate multiplier */
  fireworksIntensity: number;
  frequencyPreset: FireworksFrequencyPreset;
  maxCaliber: FireworkCaliber;
  /** Whether current phase favors daytime/ground/smoke + aerial mix or sky mega show */
  timePhase: 'daytime_mix' | 'ramp_23h' | 'peak_midnight' | 'evening_show' | 'off';
  regulation: CityFireworksRegulation;
  /** True when fireworks are running in silent visual-only mode due to municipal law */
  silentVisualOnly: boolean;
  scheduleSummary: string;
}

/** Anonymous Gregorian Easter Sunday calculator for Carnival date */
function getCarnivalTuesdayDate(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const easterMonth = Math.floor((h + l - 7 * m + 114) / 31);
  const easterDay = ((h + l - 7 * m + 114) % 31) + 1;

  const easterUtc = Date.UTC(year, easterMonth - 1, easterDay);
  const carnivalUtc = new Date(easterUtc - 47 * 86400000);
  return { month: carnivalUtc.getUTCMonth() + 1, day: carnivalUtc.getUTCDate() };
}

/** Approximate Lunar New Year dates (2020..2035) */
const LUNAR_NEW_YEAR_DATES: Record<number, [number, number]> = {
  2020: [1, 25], 2021: [2, 12], 2022: [2, 1], 2023: [1, 22],
  2024: [2, 10], 2025: [1, 29], 2026: [2, 17], 2027: [2, 6],
  2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23],
  2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8],
};

export function isBigBenLondonRegion(
  latitude: number,
  longitude: number,
  cityName?: string
): boolean {
  const normName = (cityName || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (/londres|london|westminster|big ben/.test(normName)) {
    return true;
  }
  const toRad = Math.PI / 180;
  const dLat = (51.502371 - latitude) * toRad;
  const dLng = (-0.121073 - longitude) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(latitude * toRad) * Math.cos(51.502371 * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const distKm = 2 * 6371 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return distKm <= 50;
}

export type BuiltinSeasonalHolidayId =
  | 'reveillon'
  | 'natal'
  | 'carnaval'
  | 'ano_novo_lunar'
  | 'festa_junina'
  | 'independencia'
  | 'halloween';

export interface BuiltinHolidayOverride {
  enabled: boolean;
  customName?: string;
  customBadgeEmoji?: string;
  startMonth?: number;
  startDay?: number;
  endMonth?: number;
  endDay?: number;
  lightColors?: number[];
  lightPattern?: 'twinkle' | 'chase' | 'pulse' | 'steady';
  fireworksMode?: 'auto' | 'always_on' | 'off';
  fireworksIntensity?: number;
  maxCaliber?: FireworkCaliber;
  ignoreRegionRestriction?: boolean;
}

export interface CustomSeasonalHolidayEntry {
  id: string;
  name: string;
  badgeEmoji: string;
  enabled: boolean;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  lightColors: number[];
  lightPattern: 'twinkle' | 'chase' | 'pulse' | 'steady';
  lightBrightness: number;
  fireworksEnabled: boolean;
  fireworksStartHour: number;
  fireworksEndHour: number;
  fireworksIntensity: number;
  maxCaliber: FireworkCaliber;
  applyGlobally: boolean;
}

export interface CustomSeasonalCalendarConfig {
  calendarName: string;
  builtins: Record<BuiltinSeasonalHolidayId, BuiltinHolidayOverride>;
  customHolidays: CustomSeasonalHolidayEntry[];
}

export interface BuiltinHolidayMetadata {
  id: BuiltinSeasonalHolidayId;
  defaultName: string;
  defaultEmoji: string;
  defaultRangeLabel: string;
  defaultStartMonth: number;
  defaultStartDay: number;
  defaultEndMonth: number;
  defaultEndDay: number;
  defaultColors: number[];
  defaultPattern: 'twinkle' | 'chase' | 'pulse' | 'steady';
  defaultCaliber: FireworkCaliber;
  defaultIntensity: number;
  regionalNote: string;
}

export const BUILTIN_HOLIDAY_META: BuiltinHolidayMetadata[] = [
  {
    id: 'reveillon',
    defaultName: 'Ano Novo / Réveillon',
    defaultEmoji: '🎆',
    defaultRangeLabel: '31/12 – 01/01',
    defaultStartMonth: 12,
    defaultStartDay: 31,
    defaultEndMonth: 1,
    defaultEndDay: 1,
    defaultColors: [0xfef08a, 0x22d3ee, 0xf43f5e, 0x4ade80, 0xc084fc],
    defaultPattern: 'pulse',
    defaultCaliber: 'super_hiper_mega',
    defaultIntensity: 1.0,
    regionalNote: 'Global (regras históricas em Londres)',
  },
  {
    id: 'natal',
    defaultName: 'Natal & Luzes de Fim de Ano',
    defaultEmoji: '🎄',
    defaultRangeLabel: '01/12 – 30/12 & 02/01 – 06/01',
    defaultStartMonth: 12,
    defaultStartDay: 1,
    defaultEndMonth: 12,
    defaultEndDay: 30,
    defaultColors: [0xef4444, 0x22c55e, 0xfacc15, 0xfffbeb],
    defaultPattern: 'twinkle',
    defaultCaliber: 'super',
    defaultIntensity: 0.24,
    regionalNote: 'Global',
  },
  {
    id: 'carnaval',
    defaultName: 'Carnaval',
    defaultEmoji: '🎭',
    defaultRangeLabel: 'Móvel (Sex–Qua de Cinzas)',
    defaultStartMonth: 2,
    defaultStartDay: 14,
    defaultEndMonth: 2,
    defaultEndDay: 19,
    defaultColors: [0xec4899, 0x22d3ee, 0xfacc15, 0x4ade80],
    defaultPattern: 'chase',
    defaultCaliber: 'super',
    defaultIntensity: 0.24,
    regionalNote: 'Global (calculado pela Páscoa)',
  },
  {
    id: 'ano_novo_lunar',
    defaultName: 'Ano Novo Lunar',
    defaultEmoji: '🏮',
    defaultRangeLabel: 'Móvel (Jan/Fev)',
    defaultStartMonth: 1,
    defaultStartDay: 28,
    defaultEndMonth: 2,
    defaultEndDay: 2,
    defaultColors: [0xdc2626, 0xfbbf24, 0xffedd5],
    defaultPattern: 'pulse',
    defaultCaliber: 'hiper',
    defaultIntensity: 0.35,
    regionalNote: 'Padrão Ásia Oriental (ou Global)',
  },
  {
    id: 'festa_junina',
    defaultName: 'Festas Juninas / Santos Populares',
    defaultEmoji: '🔥',
    defaultRangeLabel: '01/06 – 30/06',
    defaultStartMonth: 6,
    defaultStartDay: 1,
    defaultEndMonth: 6,
    defaultEndDay: 30,
    defaultColors: [0xf97316, 0xfacc15, 0xef4444, 0x3b82f6],
    defaultPattern: 'twinkle',
    defaultCaliber: 'super',
    defaultIntensity: 0.28,
    regionalNote: 'Brasil & Portugal (ou Global)',
  },
  {
    id: 'independencia',
    defaultName: 'Independência / Datas Nacionais',
    defaultEmoji: '🎆',
    defaultRangeLabel: '04/07 · 14/07 · 07/09',
    defaultStartMonth: 9,
    defaultStartDay: 7,
    defaultEndMonth: 9,
    defaultEndDay: 7,
    defaultColors: [0x22c55e, 0xfacc15, 0x3b82f6, 0xffffff],
    defaultPattern: 'chase',
    defaultCaliber: 'hiper',
    defaultIntensity: 0.42,
    regionalNote: 'EUA, França & Brasil (ou Global)',
  },
  {
    id: 'halloween',
    defaultName: 'Halloween / Outono',
    defaultEmoji: '🎃',
    defaultRangeLabel: '29/10 – 01/11',
    defaultStartMonth: 10,
    defaultStartDay: 29,
    defaultEndMonth: 11,
    defaultEndDay: 1,
    defaultColors: [0xf97316, 0x9333ea, 0xa855f7],
    defaultPattern: 'pulse',
    defaultCaliber: 'normal',
    defaultIntensity: 0.12,
    regionalNote: 'Global',
  },
];

const SEASONAL_CALENDAR_STORAGE_KEY = 'solar_sim_seasonal_calendar_v1';

export const DEFAULT_SEASONAL_CALENDAR_CONFIG: CustomSeasonalCalendarConfig = {
  calendarName: 'Calendário Sazonal Padrão (Oficial)',
  builtins: {
    reveillon: { enabled: true, fireworksMode: 'auto' },
    natal: { enabled: true, fireworksMode: 'auto' },
    carnaval: { enabled: true, fireworksMode: 'auto' },
    ano_novo_lunar: { enabled: true, fireworksMode: 'auto' },
    festa_junina: { enabled: true, fireworksMode: 'auto' },
    independencia: { enabled: true, fireworksMode: 'auto' },
    halloween: { enabled: true, fireworksMode: 'auto' },
  },
  customHolidays: [],
};

function cloneDefaultSeasonalCalendar(): CustomSeasonalCalendarConfig {
  return {
    calendarName: DEFAULT_SEASONAL_CALENDAR_CONFIG.calendarName,
    builtins: {
      reveillon: { ...DEFAULT_SEASONAL_CALENDAR_CONFIG.builtins.reveillon },
      natal: { ...DEFAULT_SEASONAL_CALENDAR_CONFIG.builtins.natal },
      carnaval: { ...DEFAULT_SEASONAL_CALENDAR_CONFIG.builtins.carnaval },
      ano_novo_lunar: { ...DEFAULT_SEASONAL_CALENDAR_CONFIG.builtins.ano_novo_lunar },
      festa_junina: { ...DEFAULT_SEASONAL_CALENDAR_CONFIG.builtins.festa_junina },
      independencia: { ...DEFAULT_SEASONAL_CALENDAR_CONFIG.builtins.independencia },
      halloween: { ...DEFAULT_SEASONAL_CALENDAR_CONFIG.builtins.halloween },
    },
    customHolidays: [],
  };
}

export function loadCustomSeasonalCalendarConfig(): CustomSeasonalCalendarConfig {
  const base = cloneDefaultSeasonalCalendar();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(SEASONAL_CALENDAR_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<CustomSeasonalCalendarConfig>;
    if (parsed.calendarName && typeof parsed.calendarName === 'string') {
      base.calendarName = parsed.calendarName;
    }
    if (parsed.builtins && typeof parsed.builtins === 'object') {
      (Object.keys(base.builtins) as BuiltinSeasonalHolidayId[]).forEach((id) => {
        const over = parsed.builtins?.[id];
        if (over && typeof over === 'object') {
          base.builtins[id] = {
            ...base.builtins[id],
            ...over,
            enabled: typeof over.enabled === 'boolean' ? over.enabled : true,
          };
        }
      });
    }
    if (Array.isArray(parsed.customHolidays)) {
      base.customHolidays = parsed.customHolidays.filter(
        (h): h is CustomSeasonalHolidayEntry =>
          Boolean(h && typeof h.id === 'string' && typeof h.name === 'string')
      );
    }
  } catch {
    // Ignore corrupt localStorage
  }
  return base;
}

let _activeSeasonalCalendarCache: CustomSeasonalCalendarConfig = loadCustomSeasonalCalendarConfig();

export function getActiveSeasonalCalendarConfig(): CustomSeasonalCalendarConfig {
  return _activeSeasonalCalendarCache;
}

export function setActiveSeasonalCalendarConfig(cfg: CustomSeasonalCalendarConfig): void {
  _activeSeasonalCalendarCache = cfg;
}

export function saveCustomSeasonalCalendarConfig(cfg: CustomSeasonalCalendarConfig): void {
  _activeSeasonalCalendarCache = cfg;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SEASONAL_CALENDAR_STORAGE_KEY, JSON.stringify(cfg));
    } catch {
      // Ignore quota errors
    }
  }
}

export function isMonthDayInRange(
  month: number,
  day: number,
  startMonth: number,
  startDay: number,
  endMonth: number,
  endDay: number
): boolean {
  const cur = month * 100 + day;
  const start = startMonth * 100 + startDay;
  const end = endMonth * 100 + endDay;
  if (start <= end) {
    return cur >= start && cur <= end;
  }
  return cur >= start || cur <= end;
}

function isHourInRange(hour: number, startHour: number, endHour: number): boolean {
  if (startHour <= endHour) {
    return hour >= startHour && hour <= endHour;
  }
  return hour >= startHour || hour <= endHour;
}

export function evaluateSeasonalLightingAndFireworks(params: {
  localCivilDate: Date;
  solarAltitudeDeg: number;
  latitude: number;
  longitude: number;
  cityName?: string;
  country?: string;
  frequencyPreset?: FireworksFrequencyPreset;
  autoNewYearShowEnabled?: boolean;
  calendarConfig?: CustomSeasonalCalendarConfig;
}): SeasonalAtmosphereState {
  const {
    localCivilDate,
    solarAltitudeDeg,
    latitude,
    longitude,
    cityName,
    country,
    frequencyPreset = 'media',
    autoNewYearShowEnabled = true,
  } = params;
  const year = localCivilDate.getUTCFullYear();
  const month = localCivilDate.getUTCMonth() + 1;
  const day = localCivilDate.getUTCDate();
  const hour = localCivilDate.getUTCHours();
  const minute = localCivilDate.getUTCMinutes();
  const second = localCivilDate.getUTCSeconds();

  const regulation = getCityFireworksRegulation(latitude, longitude, cityName, country);
  const nightLightsOn = solarAltitudeDeg <= -2.5;
  const isEveningShow = solarAltitudeDeg <= -3.0 && hour >= 18 && hour <= 23;

  const finalizeState = (base: Omit<SeasonalAtmosphereState, 'frequencyPreset'>): SeasonalAtmosphereState => {
    const freqMeta = FIREWORKS_FREQUENCY_META[frequencyPreset];
    let adjustedIntensity = base.fireworksIntensity;
    let maxCal = base.maxCaliber;
    if (base.fireworksActive && adjustedIntensity > 0) {
      adjustedIntensity = Math.min(1.0, Math.max(0.06, adjustedIntensity * freqMeta.rateMult));
      if (frequencyPreset === 'festival') {
        adjustedIntensity = 1.0;
        maxCal = 'super_hiper_mega';
      } else if (frequencyPreset === 'alta' && (maxCal === 'normal' || maxCal === 'super')) {
        maxCal = 'hiper';
      }
    }
    const finalReg = {
      ...base.regulation,
      isLoudBanned: false,
      policyLabel: frequencyPreset === 'festival'
        ? '🎆 Modo Festival (Todos os Prédios com Fogos · Barulhentos Liberados)'
        : '🎆 Fogos Barulhentos Liberados',
    };
    return {
      ...base,
      fireworksIntensity: adjustedIntensity,
      maxCaliber: maxCal,
      frequencyPreset,
      regulation: finalReg,
      silentVisualOnly: false,
    };
  };

  // 1. ANO NOVO: 31/12 o dia inteiro -> 23h aumenta -> 00:00-01:00 de 01/01 auge -> para após 01:00
  if (month === 12 && day === 31) {
    if (!autoNewYearShowEnabled) {
      return finalizeState({
        seasonId: 'reveillon_day',
        seasonName: 'Véspera de Ano Novo (31/12 — Espetáculo Automático Pausado)',
        badgeEmoji: '✨',
        lightsActive: nightLightsOn,
        lightColors: [0xfbbf24, 0xf8fafc, 0x22d3ee, 0xe879f9],
        lightPattern: 'twinkle',
        lightBrightness: nightLightsOn ? 0.9 : 0.0,
        fireworksActive: false,
        fireworksIntensity: 0,
        maxCaliber: 'normal',
        timePhase: 'off',
        regulation,
        silentVisualOnly: regulation.isLoudBanned,
        scheduleSummary: 'Espetáculo automático de 31/12 desativado no painel (disparos manuais continuam liberados).',
      });
    }

    if (hour >= 23) {
      const progress23 = (minute * 60 + second) / 3600; // 0 -> 1 across 23:00..23:59
      return finalizeState({
        seasonId: 'reveillon_ramp_23h',
        seasonName: 'Pré-Virada de Ano Novo (23h — Ritmo Crescente)',
        badgeEmoji: '🎆',
        lightsActive: true,
        lightColors: [0xfacc15, 0xffffff, 0x38bdf8, 0xf43f5e],
        lightPattern: 'chase',
        lightBrightness: 1.0,
        fireworksActive: true,
        fireworksIntensity: 0.45 + progress23 * 0.48,
        maxCaliber: progress23 > 0.65 ? 'mega' : 'hiper',
        timePhase: 'ramp_23h',
        regulation,
        silentVisualOnly: regulation.isLoudBanned,
        scheduleSummary: '31/12 às 23h+: ritmo subindo progressivamente rumo ao auge da meia-noite!',
      });
    }

    return finalizeState({
      seasonId: 'reveillon_day',
      seasonName: 'Véspera de Ano Novo (31/12 — Fogos o Dia Todo)',
      badgeEmoji: '🧨',
      lightsActive: nightLightsOn,
      lightColors: [0xfbbf24, 0xf8fafc, 0x22d3ee, 0xe879f9],
      lightPattern: 'twinkle',
      lightBrightness: nightLightsOn ? 0.9 : 0.0,
      fireworksActive: true,
      fireworksIntensity: hour >= 19 ? 0.36 : 0.28,
      maxCaliber: hour >= 20 ? 'hiper' : 'super',
      timePhase: 'daytime_mix',
      regulation,
      silentVisualOnly: regulation.isLoudBanned,
      scheduleSummary: '31/12 o dia todo: bombas, busca-pés, fumaça colorida, rojões, fontes e foguetes!',
    });
  }

  if (month === 1 && day === 1) {
    if (hour === 0) {
      if (!autoNewYearShowEnabled) {
        return finalizeState({
          seasonId: 'reveillon_peak_00h',
          seasonName: 'Virada de Ano Novo (01/01 00:00 — Espetáculo Automático Pausado)',
          badgeEmoji: '✨',
          lightsActive: true,
          lightColors: [0xfef08a, 0x22d3ee, 0xf43f5e, 0x4ade80, 0xc084fc],
          lightPattern: 'pulse',
          lightBrightness: 1.1,
          fireworksActive: false,
          fireworksIntensity: 0,
          maxCaliber: 'normal',
          timePhase: 'off',
          regulation,
          silentVisualOnly: regulation.isLoudBanned,
          scheduleSummary: 'Espetáculo automático da virada desativado no painel.',
        });
      }
      // 00:00:00 até 00:59:59 -> AUGE MÁXIMO
      // Nas viradas 2020/2021 e 2021/2022, apenas a região do Big Ben (Londres) tem tratamento especial:
      // Queima tradicional em Londres das 00:00:00 às 00:12:00, Gran Final Salute (00:12:00–00:12:30),
      // Boom Máximo às 00:12:31 e London Eye normal sem alterações (sem Modo Festival automático).
      // Nas demais cidades da "Cidade Real", segue o Ano Novo comum sem regras especiais de 2020/2021 ou 2021/2022.
      const isLondonBigBen = isBigBenLondonRegion(latitude, longitude, cityName);
      const isLondonCovidTraditionalNye = isLondonBigBen && (year === 2021 || year === 2022);
      const totalSec00h = minute * 60 + second;

      if (isLondonCovidTraditionalNye) {
        const inTraditionalShow = totalSec00h <= 751;
        const inSaluteGrandFinale = totalSec00h >= 720 && totalSec00h <= 750;
        const isMaxBoomSec = totalSec00h === 751;
        const manualFestivalOverride = frequencyPreset === 'festival';

        if (!inTraditionalShow && !manualFestivalOverride) {
          return finalizeState({
            seasonId: 'reveillon_peak_00h',
            seasonName: `Ano Novo ${year - 1}/${year} em Londres (Show Encerrado às 00:12:31)`,
            badgeEmoji: '🎇',
            lightsActive: true,
            lightColors: [0xfef08a, 0x22d3ee, 0xf43f5e, 0x4ade80, 0xc084fc],
            lightPattern: 'twinkle',
            lightBrightness: 0.95,
            fireworksActive: false,
            fireworksIntensity: 0,
            maxCaliber: 'normal',
            timePhase: 'off',
            regulation,
            silentVisualOnly: regulation.isLoudBanned,
            scheduleSummary: `Virada ${year - 1}/${year} (Região Big Ben/Londres): Queima tradicional concluída após o Boom Máximo de 00:12:31; London Eye normal sem alterações.`,
          });
        }

        return finalizeState({
          seasonId: 'reveillon_peak_00h',
          seasonName: isMaxBoomSec
            ? `VIRADA ${year - 1}/${year} LONDRES · BOOM MÁXIMO (00:12:31)`
            : inSaluteGrandFinale
              ? `VIRADA ${year - 1}/${year} LONDRES · GRAN FINAL SALUTE (00:12:00–00:12:30)`
              : `VIRADA ${year - 1}/${year} LONDRES · QUEIMA TRADICIONAL (00:00–00:12:31)`,
          badgeEmoji: '🎆',
          lightsActive: true,
          lightColors: [0xef4444, 0xffffff, 0x3b82f6, 0xfacc15, 0xe879f9],
          lightPattern: 'pulse',
          lightBrightness: 1.25,
          fireworksActive: true,
          fireworksIntensity: 1.0,
          maxCaliber: 'super_hiper_mega',
          timePhase: 'peak_midnight',
          regulation,
          silentVisualOnly: regulation.isLoudBanned,
          scheduleSummary: isMaxBoomSec
            ? `Virada ${year - 1}/${year} (Big Ben/Londres): BOOM MÁXIMO às 00:12:31! London Eye normal sem alterações.`
            : inSaluteGrandFinale
              ? `Virada ${year - 1}/${year} (Big Ben/Londres): Gran Final com fogos Salute (00:12:00–00:12:30) rumo ao Boom Máximo às 00:12:31! London Eye normal.`
              : `Virada ${year - 1}/${year} (Big Ben/Londres): Queima de fogos tradicional desde 00:00:00, Gran Final Salute (00:12:00–00:12:30) e Boom Máximo às 00:12:31. London Eye normal.`,
        });
      }

      return finalizeState({
        seasonId: 'reveillon_peak_00h',
        seasonName: 'AUGE DO ANO NOVO (00:00–01:00 · Super Hiper Mega)',
        badgeEmoji: '🎇',
        lightsActive: true,
        lightColors: [0xfef08a, 0x22d3ee, 0xf43f5e, 0x4ade80, 0xc084fc],
        lightPattern: 'pulse',
        lightBrightness: 1.25,
        fireworksActive: true,
        fireworksIntensity: 1.0,
        maxCaliber: 'super_hiper_mega',
        timePhase: 'peak_midnight',
        regulation,
        silentVisualOnly: regulation.isLoudBanned,
        scheduleSummary: regulation.isLoudBanned
          ? '00:00–01:00: Espetáculo visual silencioso (cidade com lei anti-estampido).'
          : '00:00–01:00: AUGE MÁXIMO com todos os fogos Super Hiper Mega até 01:00!',
      });
    }

    // 01/01 após 01:00 -> para os fogos, mantém luzes festivas de Ano Novo à noite
    return finalizeState({
      seasonId: 'natal',
      seasonName: 'Ano Novo (01/01 — Luzes Festivas · Fogos Encerrados às 01:00)',
      badgeEmoji: '✨',
      lightsActive: nightLightsOn,
      lightColors: [0xfde047, 0xf8fafc, 0x38bdf8],
      lightPattern: 'twinkle',
      lightBrightness: 0.78,
      fireworksActive: false,
      fireworksIntensity: 0,
      maxCaliber: 'normal',
      timePhase: 'off',
      regulation,
      silentVisualOnly: regulation.isLoudBanned,
      scheduleSummary: 'Espetáculo de Ano Novo encerrado às 01:00; luzes festivas seguem acesas à noite.',
    });
  }

  // 2. NATAL & FESTAS DE FIM DE ANO (01/12–30/12 e 02/01–06/01)
  if ((month === 12 && day >= 1 && day <= 30) || (month === 1 && day >= 2 && day <= 6)) {
    const isChristmasEveOrDay = month === 12 && (day === 24 || day === 25);
    const active = frequencyPreset === 'festival' || (isChristmasEveOrDay && (hour >= 21 || hour === 0));
    return finalizeState({
      seasonId: 'natal',
      seasonName: frequencyPreset === 'festival'
        ? 'Modo Festival — Época Natalina'
        : isChristmasEveOrDay
          ? 'Natal (Luzes Natalinas & Fontes)'
          : 'Época Natalina (Luzes de Dezembro)',
      badgeEmoji: '🎄',
      lightsActive: nightLightsOn,
      lightColors: [0xef4444, 0x22c55e, 0xfacc15, 0xfffbeb],
      lightPattern: 'twinkle',
      lightBrightness: isChristmasEveOrDay || frequencyPreset === 'festival' ? 1.05 : 0.85,
      fireworksActive: active,
      fireworksIntensity: frequencyPreset === 'festival' ? 0.95 : isChristmasEveOrDay && hour === 0 ? 0.24 : isChristmasEveOrDay && hour >= 21 ? 0.14 : 0,
      maxCaliber: 'super',
      timePhase: frequencyPreset === 'festival'
        ? solarAltitudeDeg > 1 ? 'daytime_mix' : 'peak_midnight'
        : isChristmasEveOrDay ? 'evening_show' : 'off',
      regulation,
      silentVisualOnly: regulation.isLoudBanned,
      scheduleSummary: 'Luzes natalinas vermelhas, verdes e douradas nas fachadas e avenidas.',
    });
  }

  // 3. CARNAVAL (Sex a Qua de Cinzas)
  const carnTue = getCarnivalTuesdayDate(year);
  const curUtcDay = Date.UTC(year, month - 1, day);
  const tueUtcDay = Date.UTC(year, carnTue.month - 1, carnTue.day);
  const diffCarnDays = Math.round((curUtcDay - tueUtcDay) / 86400000);
  if (diffCarnDays >= -4 && diffCarnDays <= 1) {
    return finalizeState({
      seasonId: 'carnaval',
      seasonName: 'Carnaval (Luzes Neon, Confetes & Fumaça Colorida)',
      badgeEmoji: '🎭',
      lightsActive: nightLightsOn,
      lightColors: [0xec4899, 0x22d3ee, 0xfacc15, 0x4ade80],
      lightPattern: 'chase',
      lightBrightness: 1.0,
      fireworksActive: frequencyPreset === 'festival' || (hour >= 11 && hour <= 23),
      fireworksIntensity: frequencyPreset === 'festival' ? 0.95 : 0.24,
      maxCaliber: 'super',
      timePhase: solarAltitudeDeg > 0 ? 'daytime_mix' : 'evening_show',
      regulation,
      silentVisualOnly: regulation.isLoudBanned,
      scheduleSummary: 'Carnaval ativo: luzes multicoloridas, canhões de confete, serpentinas e fumaça colorida!',
    });
  }

  // 4. ANO NOVO LUNAR (Ásia & global)
  const lny = LUNAR_NEW_YEAR_DATES[year];
  if (lny) {
    const lnyUtc = Date.UTC(year, lny[0] - 1, lny[1]);
    const diffLny = Math.round((curUtcDay - lnyUtc) / 86400000);
    if (diffLny >= -1 && diffLny <= 2) {
      const isEastAsia = latitude >= 0 && longitude >= 95 && longitude <= 145;
      return finalizeState({
        seasonId: 'ano_novo_lunar',
        seasonName: 'Ano Novo Lunar (Lanternas Vermelho & Ouro)',
        badgeEmoji: '🏮',
        lightsActive: nightLightsOn,
        lightColors: [0xdc2626, 0xfbbf24, 0xffedd5],
        lightPattern: 'pulse',
        lightBrightness: isEastAsia ? 1.15 : 0.8,
        fireworksActive: frequencyPreset === 'festival' || (isEastAsia && (diffLny === 0 || diffLny === -1) && (hour >= 19 || hour === 0)),
        fireworksIntensity: frequencyPreset === 'festival' ? 0.95 : isEastAsia ? 0.35 : 0,
        maxCaliber: 'hiper',
        timePhase: 'evening_show',
        regulation,
        silentVisualOnly: regulation.isLoudBanned,
        scheduleSummary: 'Iluminação festiva vermelho-imperial e dourada de Ano Novo Lunar.',
      });
    }
  }

  // 5. FESTAS JUNINAS (Junho — esp. Brasil / Lusofonia)
  const isBrazilOrPortugal =
    (latitude >= -34 && latitude <= 6 && longitude >= -75 && longitude <= -32) ||
    (latitude >= 36.5 && latitude <= 42.3 && longitude >= -9.6 && longitude <= -6.0);
  if (month === 6 && isBrazilOrPortugal) {
    const peakJuninaDay = day === 12 || day === 13 || day === 23 || day === 24 || day === 28 || day === 29;
    return finalizeState({
      seasonId: 'festa_junina',
      seasonName: 'Festas Juninas / Santos Populares (Arraial)',
      badgeEmoji: '🔥',
      lightsActive: nightLightsOn,
      lightColors: [0xf97316, 0xfacc15, 0xef4444, 0x3b82f6],
      lightPattern: 'twinkle',
      lightBrightness: 0.9,
      fireworksActive: frequencyPreset === 'festival' || (peakJuninaDay && hour >= 18 && hour <= 23),
      fireworksIntensity: frequencyPreset === 'festival' ? 0.92 : peakJuninaDay ? 0.28 : 0,
      maxCaliber: 'super',
      timePhase: 'evening_show',
      regulation,
      silentVisualOnly: regulation.isLoudBanned,
      scheduleSummary: 'Luzes juninas quentes e fogos típicos de São João/Santo Antônio/São Pedro.',
    });
  }

  // 6. INDEPENDÊNCIA / DATAS NACIONAIS
  const isUsaIndep = month === 7 && day === 4 && latitude >= 24 && latitude <= 50 && longitude >= -126 && longitude <= -66;
  const isFranceBastille = month === 7 && day === 14 && latitude >= 41 && latitude <= 51.5 && longitude >= -5 && longitude <= 9.5;
  const isBrazilIndep = month === 9 && day === 7 && latitude >= -34 && latitude <= 6 && longitude >= -75 && longitude <= -32;
  if (isUsaIndep || isFranceBastille || isBrazilIndep) {
    const colors = isBrazilIndep
      ? [0x22c55e, 0xfacc15, 0x3b82f6, 0xffffff]
      : [0xef4444, 0xffffff, 0x3b82f6];
    return finalizeState({
      seasonId: 'independencia',
      seasonName: isUsaIndep ? '4 de Julho (Independence Day)' : isFranceBastille ? '14 de Julho (Bastille Day)' : '7 de Setembro (Independência)',
      badgeEmoji: '🎆',
      lightsActive: nightLightsOn,
      lightColors: colors,
      lightPattern: 'chase',
      lightBrightness: 1.0,
      fireworksActive: frequencyPreset === 'festival' || (isEveningShow && (isUsaIndep || isFranceBastille || hour >= 20)),
      fireworksIntensity: frequencyPreset === 'festival' ? 0.96 : 0.42,
      maxCaliber: 'hiper',
      timePhase: 'evening_show',
      regulation,
      silentVisualOnly: regulation.isLoudBanned,
      scheduleSummary: 'Iluminação cívica nas cores nacionais e show comemorativo noturno.',
    });
  }

  // 7. HALLOWEEN (29/10 – 01/11)
  if ((month === 10 && day >= 29) || (month === 11 && day === 1)) {
    return finalizeState({
      seasonId: 'halloween',
      seasonName: 'Halloween / Outono (Luzes Roxas & Laranja)',
      badgeEmoji: '🎃',
      lightsActive: nightLightsOn,
      lightColors: [0xf97316, 0x9333ea, 0xa855f7],
      lightPattern: 'pulse',
      lightBrightness: 0.85,
      fireworksActive: frequencyPreset === 'festival' || (month === 10 && day === 31 && hour >= 20 && hour <= 22),
      fireworksIntensity: frequencyPreset === 'festival' ? 0.92 : 0.12,
      maxCaliber: 'normal',
      timePhase: 'evening_show',
      regulation,
      silentVisualOnly: regulation.isLoudBanned,
      scheduleSummary: 'Luzes temáticas de Halloween em laranja e roxo pelas ruas da cidade.',
    });
  }

  // 8. DIAS COMUNS (se Modo Festival ativo -> espetáculo contínuo imediato!)
  if (frequencyPreset === 'festival') {
    regulation.isLoudBanned = false;
    regulation.policyLabel = '🎆 Modo Festival (Todos os Prédios com Fogos · Barulhentos Liberados)';
    regulation.reason = 'Modo Festival ativo: todos os prédios da cidade lançando fogos e sem restrições sonoras (todos os fogos barulhentos liberados)!';
    return finalizeState({
      seasonId: 'normal',
      seasonName: 'Modo Festival Ativo (Todos os Prédios com Fogos)',
      badgeEmoji: '🎆',
      lightsActive: nightLightsOn,
      lightColors: [0xfacc15, 0x22d3ee, 0xf43f5e, 0x4ade80, 0xc084fc],
      lightPattern: 'chase',
      lightBrightness: nightLightsOn ? 1.15 : 0.0,
      fireworksActive: true,
      fireworksIntensity: 1.0,
      maxCaliber: 'super_hiper_mega',
      timePhase: solarAltitudeDeg > 1 ? 'daytime_mix' : 'peak_midnight',
      regulation,
      silentVisualOnly: false,
      scheduleSummary: 'Modo Festival ativo: todos os prédios da cidade com fogos de artifício saindo e restrição de fogos barulhentos removida!',
    });
  }

  return finalizeState({
    seasonId: 'normal',
    seasonName: 'Dia Comum (Iluminação Urbana Padrão)',
    badgeEmoji: '🏙️',
    lightsActive: false,
    lightColors: [],
    lightPattern: 'none',
    lightBrightness: 0,
    fireworksActive: false,
    fireworksIntensity: 0,
    maxCaliber: 'normal',
    timePhase: 'off',
    regulation,
    silentVisualOnly: regulation.isLoudBanned,
    scheduleSummary: 'Sem feriado pirotécnico hoje — use Modo Festival, datas festivas ou disparo manual.',
  });
}

/**
 * Picks a realistic firework type given the current time phase, caliber budget, and anti-noise law.
 */
export function pickContextualFireworkType(
  timePhase: SeasonalAtmosphereState['timePhase'],
  silentVisualOnly: boolean,
  maxCaliber: FireworkCaliber
): { item: FireworkCatalogItem; caliber: FireworkCaliber } {
  let pool = FIREWORK_CATALOG;
  if (silentVisualOnly) {
    pool = pool.filter((f) => !f.isNoisy);
  }

  if (timePhase === 'daytime_mix') {
    // 31/12 all-day mix: emphasizes ground bangers, colored smoke, confetti, daytime rockets, wheels, fountains
    const dayWeights = pool.map((f) => {
      if (f.id === 'bastao_fumaca' || f.id === 'confetti_serpentina' || f.id === 'rojao') return 5;
      if (f.category === 'estampido' || f.category === 'foguete') return 4;
      if (f.category === 'visual_fonte') return 3;
      return 1.5;
    });
    const total = dayWeights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= dayWeights[i];
      if (r <= 0) {
        return {
          item: pool[i],
          caliber: Math.random() < 0.25 ? maxCaliber : Math.random() < 0.5 ? 'super' : 'normal',
        };
      }
    }
  }

  if (timePhase === 'ramp_23h' || timePhase === 'peak_midnight' || timePhase === 'evening_show') {
    // Heavy spectacle showcase: aerial bursts, cakes/tortas, girândolas, cascades, fountains, rockets
    const nightWeights = pool.map((f) => {
      if (f.category === 'efeito_aereo' || f.category === 'padrao_desenho') return 4.8;
      if (f.id === 'torta_display' || f.id === 'girandola' || f.id === 'vela_romana' || f.id === 'vulcao_celebracao') return 4.5;
      if (f.category === 'foguete') return 3.2;
      if (f.category === 'visual_fonte') return 2.5;
      return 1.5;
    });
    const total = nightWeights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= nightWeights[i];
      if (r <= 0) {
        const caliberRoll = Math.random();
        let chosenCal: FireworkCaliber = 'super';
        if (timePhase === 'peak_midnight') {
          if (caliberRoll < 0.28) chosenCal = 'super_hiper_mega';
          else if (caliberRoll < 0.58) chosenCal = 'mega';
          else if (caliberRoll < 0.85) chosenCal = 'hiper';
          else chosenCal = 'super';
        } else if (caliberRoll < 0.3) {
          chosenCal = maxCaliber;
        }
        return { item: pool[i], caliber: chosenCal };
      }
    }
  }

  const chosen = pool[Math.floor(Math.random() * pool.length)] || FIREWORK_CATALOG[0];
  return { item: chosen, caliber: maxCaliber };
}

export function getCaliberLabel(caliber: FireworkCaliber): string {
  switch (caliber) {
    case 'super_hiper_mega':
      return 'Super Hiper Mega';
    case 'mega':
      return 'Mega';
    case 'hiper':
      return 'Hiper';
    case 'super':
      return 'Super';
    default:
      return 'Normal';
  }
}

export interface FireworkManualCommand {
  seq: number;
  typeId: FireworkTypeId;
  caliber: FireworkCaliber;
}

export type FireworksCountdownTargetMode = 'festival' | 'london_nye_00' | 'alta_salvo';
export type FireworksCountdownStatus = 'idle' | 'running' | 'paused' | 'triggered';

/**
 * Entre 12:00 de 31/12 e 12:00 de 01/01 (hora civil local):
 * - Big Ben mantém holofotes apenas nos lados Sul (+Z) e Leste (+X) quando necessário
 * - London Eye para o giro para instalação de iluminação de show e pirotecnia da virada
 */
export function isBigBenSouthEastOnlyWindow(localCivilDate: Date): boolean {
  const month = localCivilDate.getUTCMonth(); // 0=Jan, 11=Dec
  const day = localCivilDate.getUTCDate();
  const hour = localCivilDate.getUTCHours();
  const minute = localCivilDate.getUTCMinutes();
  const second = localCivilDate.getUTCSeconds();
  if (month === 11 && day === 31 && hour >= 12) return true;
  if (month === 0 && day === 1 && (hour < 12 || (hour === 12 && minute === 0 && second === 0))) {
    return true;
  }
  return false;
}

export function isLondonEyeShowStopWindow(localCivilDate: Date): boolean {
  const year = localCivilDate.getUTCFullYear();
  const month = localCivilDate.getUTCMonth(); // 0=Jan, 11=Dec
  // Nas viradas 2020/2021 e 2021/2022 a London Eye não tem queima de fogos
  const isNoEyeNye =
    (month === 11 && (year === 2020 || year === 2021)) ||
    (month === 0 && (year === 2021 || year === 2022));
  if (isNoEyeNye) return false;
  return isBigBenSouthEastOnlyWindow(localCivilDate);
}


