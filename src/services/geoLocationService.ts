import {
  GeoFeatureCategory,
  GeoFeatureId,
  GeoFeatureMeta,
  LiveWeatherTelemetry,
  ResolvedGeoLocationInfo,
} from '../types/solar';

export const GEO_FEATURE_CATEGORIES: Array<{
  id: GeoFeatureCategory;
  label: string;
  shortLabel: string;
  icon: string;
  accentHex: string;
}> = [
  { id: 'litoral_oceanos', label: '1. Litoral e Oceanos', shortLabel: 'Litoral & Oceanos', icon: '🌊', accentHex: '#38bdf8' },
  { id: 'relevo_alto', label: '2. Relevo Alto e Rochoso', shortLabel: 'Relevo Alto & Rochoso', icon: '⛰️', accentHex: '#f59e0b' },
  { id: 'relevo_baixo', label: '3. Relevo Baixo e Plano', shortLabel: 'Relevo Baixo & Plano', icon: '🏜️', accentHex: '#a3e635' },
  { id: 'florestas_biomas', label: '4. Florestas e Vegetação (Biomas)', shortLabel: 'Florestas & Biomas', icon: '🌿', accentHex: '#34d399' },
  { id: 'extremos_secos_gelados', label: '5. Extremos (Secos e Gelados)', shortLabel: 'Extremos Secos/Gelados', icon: '🧊', accentHex: '#e2e8f0' },
  { id: 'aguas_continentais', label: '6. Águas Continentais e Subterrâneas', shortLabel: 'Águas & Subterrâneo', icon: '💧', accentHex: '#22d3ee' },
];

export const ALL_GEO_FEATURES: GeoFeatureMeta[] = [
  // =========================================================================
  // 1. Litoral e Oceanos (19)
  // =========================================================================
  {
    id: 'praias',
    name: 'Praias',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🏖️',
    examplePlace: 'Copacabana / Cancún',
    representativeLat: -22.9711,
    representativeLon: -43.1822,
    houseStyleLabel: 'Casas de Praia & Quiosques Tropicais',
    description: 'Faixa de areia dourada banhada por ondas do oceano com coqueiros e casas litorâneas.',
  },
  {
    id: 'falesias',
    name: 'Falésias',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🪨',
    examplePlace: 'Praia da Pipa / Étretat',
    representativeLat: -6.2286,
    representativeLon: -35.0488,
    houseStyleLabel: 'Vilas Mediterrâneas no Topo da Falésia',
    description: 'Paredões costeiros esculpidos pela erosão marinha com moradias panorâmicas no platô superior.',
  },
  {
    id: 'fiordes',
    name: 'Fiordes',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🏔️',
    examplePlace: 'Geirangerfjord, Noruega',
    representativeLat: 62.1008,
    representativeLon: 7.0942,
    houseStyleLabel: 'Chalés Nórdicos de Madeira Colorida',
    description: 'Braço de mar profundo encaixado entre paredões glaciais íngremes e cascatas com vilarejo nórdico.',
  },
  {
    id: 'atois',
    name: 'Atóis',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🏝️',
    examplePlace: 'Bora Bora / Maldivas',
    representativeLat: -16.5004,
    representativeLon: -151.7415,
    houseStyleLabel: 'Bangalôs Polinésios Sobre a Água',
    description: 'Anel recifal circular envolvendo lagoa azul-turquesa cristalina com palafitas de palha.',
  },
  {
    id: 'recifes_coral',
    name: 'Recifes de coral',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🪸',
    examplePlace: 'Grande Barreira de Coral / Maragogi',
    representativeLat: -9.0122,
    representativeLon: -35.2225,
    houseStyleLabel: 'Casas Tropicais Sobre Píer de Madeira',
    description: 'Bancos submersos de corais coloridos visíveis na maré transparente e vilarejo costeiro.',
  },
  {
    id: 'manguezais',
    name: 'Manguezais',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🦀',
    examplePlace: 'Guaraqueçaba / Everglades',
    representativeLat: -25.3069,
    representativeLon: -48.3289,
    houseStyleLabel: 'Palafitas Caiçaras de Madeira',
    description: 'Ecossistema de transição salobra com raízes-escora aéreas, lamaçal fértil e palafitas sobre estacas.',
  },
  {
    id: 'estuarios',
    name: 'Estuários',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🌊',
    examplePlace: 'Estuário do Rio da Prata / Tejo',
    representativeLat: 38.6916,
    representativeLon: -9.1665,
    houseStyleLabel: 'Casas Ribeirinhas de Porto e Cais',
    description: 'Encontro largo das águas doces do rio com o mar aberto, bancos de areia e casario portuário.',
  },
  {
    id: 'ilhas',
    name: 'Ilhas',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🏝️',
    examplePlace: 'Fernando de Noronha, Brasil',
    representativeLat: -3.8549,
    representativeLon: -32.4233,
    houseStyleLabel: 'Vila Insular & Farol Costeiro',
    description: 'Porção de terra cercada inteiramente pelo mar azul, morro verdejante e vilarejo na enseada.',
  },
  {
    id: 'arquipelagos',
    name: 'Arquipélagos',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🗺️',
    examplePlace: 'Ilhabela / Açores / Cíclades',
    representativeLat: 37.7412,
    representativeLon: -25.6756,
    houseStyleLabel: 'Vilas Conectadas por Pontes e Barcos',
    description: 'Conjunto de múltiplas ilhas oceânicas próximas, interligadas por cais, barcos e casas coloridas.',
  },
  {
    id: 'peninsulas',
    name: 'Penínsulas',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🧭',
    examplePlace: 'Búzios / Península Ibérica',
    representativeLat: -22.7469,
    representativeLon: -41.8817,
    houseStyleLabel: 'Casarões Litorâneos no Istmo',
    description: 'Extensão de terra cercada de água por três lados, ligada ao continente e povoada por casas costeiras.',
  },
  {
    id: 'cabos',
    name: 'Cabos',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🗼',
    examplePlace: 'Cabo da Roca / Cabo Frio',
    representativeLat: 38.7804,
    representativeLon: -9.4989,
    houseStyleLabel: 'Casa do Faroleiro & Chalés no Promontório',
    description: 'Promontório rochoso avançando mar adentro, enfrentando ondas fortes e ostentando farol e moradias.',
  },
  {
    id: 'baias',
    name: 'Baías',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '⛵',
    examplePlace: 'Baía de Guanabara / Todos os Santos',
    representativeLat: -22.9068,
    representativeLon: -43.1729,
    houseStyleLabel: 'Casas à Beira da Baía & Trapiche',
    description: 'Grande reentrância costeira de águas calmas em formato de arco cercada por morros e bairros.',
  },
  {
    id: 'enseadas',
    name: 'Enseadas',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '⚓',
    examplePlace: 'Enseada de Búzios / Lagoa Azul',
    representativeLat: -23.1456,
    representativeLon: -44.2347,
    houseStyleLabel: 'Casas de Pescadores na Praia Abrigada',
    description: 'Pequena baía abrigada entre dois pontais rochosos com águas calmas e barcos atracados.',
  },
  {
    id: 'golfos',
    name: 'Golfos',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🌅',
    examplePlace: 'Golfo do México / Golfo de Nápoles',
    representativeLat: 40.7618,
    representativeLon: 14.2681,
    houseStyleLabel: 'Vila Costeira Ampla de Porto Marítimo',
    description: 'Vasta abertura marítima adentrando o continente, com longa orla urbanizada e embarcações.',
  },
  {
    id: 'restingas',
    name: 'Restingas',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🌾',
    examplePlace: 'Restinga da Marambaia, RJ',
    representativeLat: -23.0488,
    representativeLon: -43.9522,
    houseStyleLabel: 'Casas Rústicas Entre Duna e Lagoa',
    description: 'Estreita língua arenosa costeira com vegetação rasteira que separa uma laguna calma do oceano.',
  },
  {
    id: 'lagoas_costeiras',
    name: 'Lagoas costeiras',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🏞️',
    examplePlace: 'Lagoa Rodrigo de Freitas / Araruama',
    representativeLat: -22.8744,
    representativeLon: -42.3422,
    houseStyleLabel: 'Casas à Margem da Laguna Salobra',
    description: 'Corpo d’água costeiro separado do mar por faixa de areia, com deck e casas ribeirinhas.',
  },
  {
    id: 'istmos',
    name: 'Istmos',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🌉',
    examplePlace: 'Istmo do Panamá / Istmo de Suez',
    representativeLat: 9.0820,
    representativeLon: -79.6800,
    houseStyleLabel: 'Vila na Estreita Faixa Entre Dois Mares',
    description: 'Estreita faixa de terra firme ligando duas massas maiores, cercada por dois oceanos em lados opostos.',
  },
  {
    id: 'estreitos',
    name: 'Estreitos',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🚢',
    examplePlace: 'Estreito de Gibraltar / Magalhães',
    representativeLat: 35.9970,
    representativeLon: -5.6090,
    houseStyleLabel: 'Casas em Ambos os Lados do Canal Marinho',
    description: 'Canal marítimo natural estreito entre duas margens montanhosas ligando dois mares.',
  },
  {
    id: 'dunas_costeiras',
    name: 'Dunas costeiras',
    category: 'litoral_oceanos',
    categoryLabel: 'Litoral e Oceanos',
    icon: '🏜️',
    examplePlace: 'Lençóis Maranhenses / Genipabu',
    representativeLat: -2.4859,
    representativeLon: -43.1284,
    houseStyleLabel: 'Casas de Barro e Palha Junto às Lagoas',
    description: 'Ondulações altas de areia clara moldadas pelo vento oceânico intercaladas com poças pluviais e povoado.',
  },

  // =========================================================================
  // 2. Relevo Alto e Rochoso (16)
  // =========================================================================
  {
    id: 'montanhas',
    name: 'Montanhas',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🏔️',
    examplePlace: 'Alpes Suíços / Serra da Mantiqueira',
    representativeLat: 46.0207,
    representativeLon: 7.7491,
    houseStyleLabel: 'Chalés Alpinos de Pedra e Madeira',
    description: 'Grande elevação natural do terreno acima de 300 m, com encostas arborizadas, pico nevado e chalés.',
  },
  {
    id: 'cordilheiras',
    name: 'Cordilheiras',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '⛰️',
    examplePlace: 'Cordilheira dos Andes / Himalaia',
    representativeLat: -32.6532,
    representativeLon: -70.0109,
    houseStyleLabel: 'Refúgios Andinos e Casas de Pedra',
    description: 'Cadeia contínua de altas montanhas alinhadas com neves eternas e vilarejo no vale intermediário.',
  },
  {
    id: 'picos',
    name: 'Picos',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🗻',
    examplePlace: 'Pico da Neblina / Matterhorn',
    representativeLat: 45.9766,
    representativeLon: 7.6585,
    houseStyleLabel: 'Abrigo Alpino de Alta Montanha',
    description: 'Cume piramidal agudo e rochoso que rompe as nuvens, com refúgio habitado na base rochosa.',
  },
  {
    id: 'colinas',
    name: 'Colinas',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🌿',
    examplePlace: 'Toscana / Campos do Jordão',
    representativeLat: 43.3188,
    representativeLon: 11.3308,
    houseStyleLabel: 'Casas de Campo em Topo de Colina',
    description: 'Elevações suaves e arredondadas cobertas por pastos verdes, ciprestes e casarios rurais.',
  },
  {
    id: 'morros',
    name: 'Morros',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🪨',
    examplePlace: 'Pão de Açúcar / Morro do Pai Inácio',
    representativeLat: -22.9492,
    representativeLon: -43.1545,
    houseStyleLabel: 'Casas Escalonadas na Encosta do Morro',
    description: 'Elevação de granito arredondada de vertentes íngremes com bairro residencial na base e encosta.',
  },
  {
    id: 'serras',
    name: 'Serras',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🌲',
    examplePlace: 'Serra Gaúcha / Serra do Mar',
    representativeLat: -29.3746,
    representativeLon: -50.8764,
    houseStyleLabel: 'Casas Enxaimel & Chalés Serranos',
    description: 'Conjunto de cristas serranas recobertas por mata e neblina matinal, com povoado tradicional.',
  },
  {
    id: 'vulcoes',
    name: 'Vulcões',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🌋',
    examplePlace: 'Monte Etna / Vulcão Arenal / Fuji',
    representativeLat: 37.7510,
    representativeLon: 14.9934,
    houseStyleLabel: 'Casas de Pedra Basáltica no Sopé Vulcânico',
    description: 'Estratovulcão cônico com lava incandescente na cratera, fumaça e vilarejo fértil em seu sopé.',
  },
  {
    id: 'caldeiras_vulcanicas',
    name: 'Caldeiras vulcânicas',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '♨️',
    examplePlace: 'Sete Cidades / Santorini / Crater Lake',
    representativeLat: 37.8576,
    representativeLon: -25.7889,
    houseStyleLabel: 'Casas Brancas na Borda da Caldeira',
    description: 'Imensa cratera afundada preenchida por lago vulcânico azul-esmeralda e casas na borda escarpada.',
  },
  {
    id: 'planaltos',
    name: 'Planaltos',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🏞️',
    examplePlace: 'Planalto Central / Tibete',
    representativeLat: -15.7975,
    representativeLon: -47.8919,
    houseStyleLabel: 'Casas em Platô Elevado e Ventoso',
    description: 'Superfície extensa e relativamente plana situada em grande altitude, delimitada por escarpas.',
  },
  {
    id: 'chapadas',
    name: 'Chapadas',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🌄',
    examplePlace: 'Chapada Diamantina / Veadeiros',
    representativeLat: -12.5594,
    representativeLon: -41.3894,
    houseStyleLabel: 'Casario Colonial de Pedra na Chapada',
    description: 'Formação tabular de topo plano com paredes avermelhadas verticais, cachoeiras e vila histórica.',
  },
  {
    id: 'mesas_tepuis',
    name: 'Mesas (ou Tepuis)',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🪨',
    examplePlace: 'Monte Roraima / Monument Valley',
    representativeLat: 5.1433,
    representativeLon: -60.7625,
    houseStyleLabel: 'Aldeia & Refúgio na Base do Tepui',
    description: 'Montanha monumental de topo rigorosamente plano e paredes verticais milenares acima da savana.',
  },
  {
    id: 'canions',
    name: 'Cânions',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🏜️',
    examplePlace: 'Grand Canyon / Cânion Itaimbezinho',
    representativeLat: 36.1069,
    representativeLon: -112.1129,
    houseStyleLabel: 'Casas de Madeira na Borda do Cânion',
    description: 'Garganta monumental em camadas sedimentares escavada por rio sinuoso, com mirante e chalés na borda.',
  },
  {
    id: 'desfiladeiros',
    name: 'Desfiladeiros',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '⛰️',
    examplePlace: 'Desfiladeiro de Garganta do Diabo',
    representativeLat: 42.6580,
    representativeLon: -0.0560,
    houseStyleLabel: 'Casas de Pedra Encravadas na Garganta',
    description: 'Passagem estreita e profunda entre paredões verticais escuros com ponte de pedra e casario.',
  },
  {
    id: 'ravinas',
    name: 'Ravinas',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🪨',
    examplePlace: 'Ravinas de Badlands / Nordeste',
    representativeLat: 43.8554,
    representativeLon: -102.3397,
    houseStyleLabel: 'Casas Rurais na Margem da Ravina',
    description: 'Sulco profundo escavado pela enxurrada e erosão fluvial em solo argiloso e pedregoso.',
  },
  {
    id: 'penhascos',
    name: 'Penhascos',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '🪨',
    examplePlace: 'Preikestolen / Moher / Serra',
    representativeLat: 58.9864,
    representativeLon: 6.1904,
    houseStyleLabel: 'Casa Isolada Sobre Abismo Rochoso',
    description: 'Paredão rochoso quase vertical despencando para o vale ou água, com moradia segura na crista.',
  },
  {
    id: 'escarpas',
    name: 'Escarpas',
    category: 'relevo_alto',
    categoryLabel: 'Relevo Alto e Rochoso',
    icon: '⛰️',
    examplePlace: 'Serra Geral / Escarpa Devoniana',
    representativeLat: -25.1342,
    representativeLon: -49.8458,
    houseStyleLabel: 'Sítio e Casas no Degrau da Escarpa',
    description: 'Degrau abrupto e contínuo que separa um planalto elevado da planície inferior.',
  },

  // =========================================================================
  // 3. Relevo Baixo e Plano (5)
  // =========================================================================
  {
    id: 'planicies',
    name: 'Planícies',
    category: 'relevo_baixo',
    categoryLabel: 'Relevo Baixo e Plano',
    icon: '🌾',
    examplePlace: 'Planície Amazônica / Grandes Planícies',
    representativeLat: -3.1190,
    representativeLon: -60.0217,
    houseStyleLabel: 'Casas Térreas em Horizonte Amplo',
    description: 'Terreno vasto, baixo e plano formado por deposição sedimentar com rio lento e vilarejo rural.',
  },
  {
    id: 'vales',
    name: 'Vales',
    category: 'relevo_baixo',
    categoryLabel: 'Relevo Baixo e Plano',
    icon: '🏞️',
    examplePlace: 'Vale do Douro / Vale do Paraíba',
    representativeLat: 41.1617,
    representativeLon: -7.7897,
    houseStyleLabel: 'Vila Aconchegante no Fundo do Vale',
    description: 'Depressão alongada entre duas encostas verdes por onde corre um rio ladeado por casas e campos.',
  },
  {
    id: 'depressoes',
    name: 'Depressões',
    category: 'relevo_baixo',
    categoryLabel: 'Relevo Baixo e Plano',
    icon: '🕳️',
    examplePlace: 'Vale da Morte / Depressão Sertaneja',
    representativeLat: 36.5054,
    representativeLon: -117.0794,
    houseStyleLabel: 'Casas Baixas no Fundo da Bacia Árida',
    description: 'Área rebaixada em relação às terras e planaltos vizinhos, com leito seco e assentamento.',
  },
  {
    id: 'bacias_sedimentares',
    name: 'Bacias sedimentares',
    category: 'relevo_baixo',
    categoryLabel: 'Relevo Baixo e Plano',
    icon: '🪨',
    examplePlace: 'Bacia do Paraná / Bacia do Recôncavo',
    representativeLat: -22.5000,
    representativeLon: -51.5000,
    houseStyleLabel: 'Estância e Casas em Camadas de Arenito',
    description: 'Grande depressão geológica preenchida por camadas estratificadas de sedimentos férteis e moradias.',
  },
  {
    id: 'oasis',
    name: 'Oásis',
    category: 'relevo_baixo',
    categoryLabel: 'Relevo Baixo e Plano',
    icon: '🌴',
    examplePlace: 'Oásis de Siwa / Huacachina',
    representativeLat: -14.0875,
    representativeLon: -75.7626,
    houseStyleLabel: 'Casas de Adobe & Pátio Árabe Sob Tamareiras',
    description: 'Nascente fértil de água fresca no meio das dunas desérticas, rodeada de palmeiras e casas de adobe.',
  },

  // =========================================================================
  // 4. Florestas e Vegetação (Biomas) (15)
  // =========================================================================
  {
    id: 'florestas_tropicais',
    name: 'Florestas tropicais',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌴',
    examplePlace: 'Floresta da Tijuca / Costa Rica',
    representativeLat: 10.4806,
    representativeLon: -84.0220,
    houseStyleLabel: 'Bangalôs Ecológicos de Madeira na Mata',
    description: 'Dossel denso multiestratificado com samambaias gigantes, cipós, umidade alta e casas sobre deck.',
  },
  {
    id: 'florestas_equatoriais',
    name: 'Florestas equatoriais',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌳',
    examplePlace: 'Amazônia / Bacia do Congo',
    representativeLat: -3.4653,
    representativeLon: -62.2159,
    houseStyleLabel: 'Palafitas Ribeirinhas Amazônicas',
    description: 'Floresta latifoliada densíssima e chuvosa às margens de rio barrento com comunidade ribeirinha.',
  },
  {
    id: 'florestas_temperadas',
    name: 'Florestas temperadas',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🍂',
    examplePlace: 'Floresta Negra / Nova Inglaterra',
    representativeLat: 48.2000,
    representativeLon: 8.2000,
    houseStyleLabel: 'Chalés de Madeira Entre Carvalhos e Bordos',
    description: 'Mata caducifólia com folhagens douradas, alaranjadas e verdes, trilhas e chalés aconchegantes.',
  },
  {
    id: 'florestas_boreais',
    name: 'Florestas boreais (Taiga)',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌲',
    examplePlace: 'Taiga Siberiana / Yukon Canadá',
    representativeLat: 62.0355,
    representativeLon: 129.6755,
    houseStyleLabel: 'Cabanas de Troncos (Izba) com Chaminé',
    description: 'Vasta floresta fria de coníferas (pinheiros e abetos) sobre musgos e neve sazonal com cabanas.',
  },
  {
    id: 'florestas_araucarias',
    name: 'Florestas de araucárias',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌲',
    examplePlace: 'Campos do Jordão / Planalto Sul',
    representativeLat: -26.2295,
    representativeLon: -51.0872,
    houseStyleLabel: 'Casas Sulistas de Madeira & Pinheiro',
    description: 'Pinheiros-do-paraná em formato de candelabro erguendo-se em relevo subtropical com casas rurais.',
  },
  {
    id: 'mata_atlantica',
    name: 'Mata Atlântica',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌺',
    examplePlace: 'Serra do Mar / Paraty',
    representativeLat: -23.2178,
    representativeLon: -44.7131,
    houseStyleLabel: 'Casarões Coloniais & Casas na Serra Úmida',
    description: 'Serra verdejante repleta de bromélias, embaúbas, ipês, riachos cristalinos e casario tradicional.',
  },
  {
    id: 'florestas_nubladas',
    name: 'Florestas nubladas',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌫️',
    examplePlace: 'Monteverde / Itatiaia Alto',
    representativeLat: 10.3009,
    representativeLon: -84.8255,
    houseStyleLabel: 'Cabanas de Altitude Envoltas em Neblina',
    description: 'Mata montana tropical constantemente banhada por nuvens baixas, musgos epífitos e passarelas.',
  },
  {
    id: 'savanas',
    name: 'Savanas',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🦒',
    examplePlace: 'Serengeti / Okavango',
    representativeLat: -2.3333,
    representativeLon: 34.8333,
    houseStyleLabel: 'Casas Circulares de Colmo & Lodges',
    description: 'Extensos campos dourados com acácias de copa aberta em guarda-chuva, baobás e aldeia tradicional.',
  },
  {
    id: 'cerrados',
    name: 'Cerrados',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌾',
    examplePlace: 'Pirenópolis / Chapada dos Guimarães',
    representativeLat: -15.8519,
    representativeLon: -48.9589,
    houseStyleLabel: 'Casas de Fazenda do Planalto Central',
    description: 'Árvores de troncos retorcidos e casca grossa (ipês, pequi) sobre capim dourado e solo avermelhado.',
  },
  {
    id: 'estepes',
    name: 'Estepes',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🐎',
    examplePlace: 'Estepe da Mongólia / Cazaquistão',
    representativeLat: 47.9189,
    representativeLon: 106.9176,
    houseStyleLabel: 'Yurts Nômades & Casas Baixas de Estepe',
    description: 'Planície semiárida interminável de gramíneas secas sob céu aberto com tendas yurts e casas simples.',
  },
  {
    id: 'pradarias',
    name: 'Pradarias',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌻',
    examplePlace: 'Pradarias Norte-Americanas (Kansas)',
    representativeLat: 38.8000,
    representativeLon: -98.0000,
    houseStyleLabel: 'Casas de Madeira com Varanda e Celeiro',
    description: 'Mar ondulante de gramíneas altas e flores silvestres em relevo suave com fazenda habitada.',
  },
  {
    id: 'pampas',
    name: 'Pampas',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🐄',
    examplePlace: 'Campanha Gaúcha / Uruguai',
    representativeLat: -31.3308,
    representativeLon: -54.1067,
    houseStyleLabel: 'Estância Gaúcha & Galpão Campeiro',
    description: 'Coxilhas verdes suaves sem fim no sul sul-americano com cerca de campo, ombu e estância.',
  },
  {
    id: 'campos_rupestres',
    name: 'Campos rupestres',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🪷',
    examplePlace: 'Serra do Cipó / Diamantina',
    representativeLat: -19.3489,
    representativeLon: -43.6197,
    houseStyleLabel: 'Casas de Pedra Quartzito na Altitude',
    description: 'Afloramentos de quartzito acima de 900 m com sempre-vivas, canelas-de-ema e casas de pedra.',
  },
  {
    id: 'caatinga',
    name: 'Caatinga',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🌵',
    examplePlace: 'Sertão do Cariri / Serra da Capivara',
    representativeLat: -8.8389,
    representativeLon: -42.5503,
    houseStyleLabel: 'Casas Sertanejas de Taipa, Reboco e Cisterna',
    description: 'Vegetação branca xerófita com mandacarus, xique-xiques, solo pedregoso e casa sertaneja com cisterna.',
  },
  {
    id: 'chaparral',
    name: 'Chaparral (Vegetação mediterrânea)',
    category: 'florestas_biomas',
    categoryLabel: 'Florestas e Vegetação',
    icon: '🫒',
    examplePlace: 'Califórnia / Provença / Algarve',
    representativeLat: 34.4208,
    representativeLon: -119.6982,
    houseStyleLabel: 'Vilas de Estuque Claro & Telhado Terracota',
    description: 'Arbustos aromáticos, oliveiras e ciprestes sob verões quentes e secos com vila mediterrânea.',
  },

  // =========================================================================
  // 5. Extremos (Secos e Gelados) (10)
  // =========================================================================
  {
    id: 'desertos_areia',
    name: 'Desertos de areia (Erg)',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '🐪',
    examplePlace: 'Saara (Erg Chebbi) / Rub al-Khali',
    representativeLat: 31.1494,
    representativeLon: -3.9708,
    houseStyleLabel: 'Kasbah de Barro Vermelho & Tendas',
    description: 'Oceano de grandes dunas alaranjadas moldadas pelo vento com fortaleza habitada de barro e poço.',
  },
  {
    id: 'desertos_pedregosos',
    name: 'Desertos pedregosos (Reg)',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '🪨',
    examplePlace: 'Deserto do Atacama / Hamada',
    representativeLat: -23.8634,
    representativeLon: -69.1328,
    houseStyleLabel: 'Casas de Adobe Andino e Pedra Seca',
    description: 'Planície desértica árida coberta por cascalho, seixos escuros e afloramentos rochosos secos.',
  },
  {
    id: 'desertos_sal',
    name: 'Desertos de sal (Salares)',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '🧂',
    examplePlace: 'Salar de Uyuni, Bolívia / Bonneville',
    representativeLat: -20.1338,
    representativeLon: -67.4891,
    houseStyleLabel: 'Hotel & Casas Construídas com Blocos de Sal',
    description: 'Imensa crosta branca poligonal de sal cristalizado refletindo o céu e moradias de blocos de sal.',
  },
  {
    id: 'desertos_polares',
    name: 'Desertos polares',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '❄️',
    examplePlace: 'Vales Secos McMurdo / Svalbard Norte',
    representativeLat: -77.5500,
    representativeLon: 162.1500,
    houseStyleLabel: 'Módulos Polares Isolados sobre Estacas',
    description: 'Deserto gélido de baixíssima precipitação, solo rochoso gelado e estação/habitação polar.',
  },
  {
    id: 'calotas_polares',
    name: 'Calotas polares',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '🌐',
    examplePlace: 'Planalto da Antártida / Groenlândia',
    representativeLat: -75.0000,
    representativeLon: 0.0000,
    houseStyleLabel: 'Iglus Tradicionais & Base Científica Polar',
    description: 'Manto contínuo e espesso de gelo milenar até o horizonte com domos habitacionais e iglus.',
  },
  {
    id: 'geleiras',
    name: 'Geleiras (Glaciares)',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '🧊',
    examplePlace: 'Perito Moreno, Patagônia / Vatnajökull',
    representativeLat: -50.4967,
    representativeLon: -73.1376,
    houseStyleLabel: 'Refúgio Glaciológico & Chalé de Madeira',
    description: 'Rio gigantesco de gelo azulado comprimido descendo a montanha até a lagoa glacial.',
  },
  {
    id: 'icebergs',
    name: 'Icebergs',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '🧊',
    examplePlace: 'Ilulissat Icefjord, Groenlândia',
    representativeLat: 69.2198,
    representativeLon: -51.0986,
    houseStyleLabel: 'Vila Ártica Colorida em Frente aos Icebergs',
    description: 'Torres colossais de gelo azul e branco flutuando em mar polar escuro observadas por vila costeira ártica.',
  },
  {
    id: 'campos_gelo',
    name: 'Campos de gelo',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '🏔️',
    examplePlace: 'Campo de Gelo Patagônico Sul',
    representativeLat: -49.5000,
    representativeLon: -73.5000,
    houseStyleLabel: 'Abrigos Montanhosos em Borda de Gelo',
    description: 'Extensa massa glacial alimentando vários glaciares entre picos escuros (nunataks).',
  },
  {
    id: 'tundra',
    name: 'Tundra',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '🦌',
    examplePlace: 'Tundra do Alasca / Lapônia',
    representativeLat: 69.6492,
    representativeLon: 18.9553,
    houseStyleLabel: 'Tendas Sámi (Lavvu) & Casas Térmicas',
    description: 'Planície subpolar sem árvores altas, coberta por líquens, musgos, arbustos anões e neve parcial.',
  },
  {
    id: 'permafrost',
    name: 'Permafrost',
    category: 'extremos_secos_gelados',
    categoryLabel: 'Extremos (Secos e Gelados)',
    icon: '❄️',
    examplePlace: 'Yakutsk / Norilsk, Sibéria',
    representativeLat: 62.0281,
    representativeLon: 129.7326,
    houseStyleLabel: 'Casas Elevadas Sobre Pilares Anti-Degelo',
    description: 'Solo permanentemente congelado em polígonos de gelo com casas construídas sobre palafitas térmicas.',
  },

  // =========================================================================
  // 6. Águas Continentais e Subterrâneas (15)
  // =========================================================================
  {
    id: 'rios',
    name: 'Rios',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🏞️',
    examplePlace: 'Rio Amazonas / São Francisco / Reno',
    representativeLat: -3.1319,
    representativeLon: -59.9825,
    houseStyleLabel: 'Casas Ribeirinhas, Píer & Ponte sobre o Rio',
    description: 'Curso d’água largo e contínuo serpenteando por várzeas verdes com ponte, barcos e vilarejo na margem.',
  },
  {
    id: 'riachos_corregos',
    name: 'Riachos e córregos',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '💧',
    examplePlace: 'Serra da Canastra / Córrego Alpino',
    representativeLat: -20.2333,
    representativeLon: -46.4167,
    houseStyleLabel: 'Chalé e Moinho d’Água à Beira do Riacho',
    description: 'Curso d’água estreito, raso e cristalino correndo sobre pedras roladas com pontezinha e moinho.',
  },
  {
    id: 'cachoeiras_cataratas',
    name: 'Cachoeiras e cataratas',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '💦',
    examplePlace: 'Cataratas do Iguaçu / Salto Ángel',
    representativeLat: -25.6953,
    representativeLon: -54.4367,
    houseStyleLabel: 'Pousada Panorâmica & Passarela da Queda',
    description: 'Queda d’água monumental despencando de paredão rochoso com névoa erguida e casas mirantes.',
  },
  {
    id: 'lagos',
    name: 'Lagos',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🛶',
    examplePlace: 'Lago Titicaca / Lago Como / Nahuel Huapi',
    representativeLat: 45.9889,
    representativeLon: 9.2572,
    houseStyleLabel: 'Chalés Lacustres com Trapiche e Barco',
    description: 'Grande massa de água doce calma rodeada por colinas verdes e casas com trapiche privado.',
  },
  {
    id: 'lagoas',
    name: 'Lagoas',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🦆',
    examplePlace: 'Lagoa da Conceição / Lagoa Santa',
    representativeLat: -19.6269,
    representativeLon: -43.8903,
    houseStyleLabel: 'Casas Baixas & Quiosques na Margem',
    description: 'Espelho d’água menor e raso cercado por taboas, várzea e casas aconchegantes à beira-d’água.',
  },
  {
    id: 'deltas',
    name: 'Deltas',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🌿',
    examplePlace: 'Delta do Parnaíba / Delta do Nilo',
    representativeLat: -2.7850,
    representativeLon: -41.8250,
    houseStyleLabel: 'Palafitas & Casas em Ilhas Sedimentares',
    description: 'Foz em leque onde o rio se ramifica em vários braços entre ilhas aluviais verdes e moradias.',
  },
  {
    id: 'pantanos',
    name: 'Pântanos',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🐊',
    examplePlace: 'Bayou da Louisiana / Okefenokee',
    representativeLat: 29.9511,
    representativeLon: -90.0715,
    houseStyleLabel: 'Cabanas sobre Palafitas entre Ciprestes',
    description: 'Área alagada permanente com ciprestes-dos-pântanos, barbas-de-velho, águas paradas e palafitas.',
  },
  {
    id: 'brejos',
    name: 'Brejos',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🌾',
    examplePlace: 'Brejo de Taboas / Várzea Úmida',
    representativeLat: -21.2500,
    representativeLon: -45.0000,
    houseStyleLabel: 'Casas Rurais na Borda Alta do Brejo',
    description: 'Terreno encharcado dominado por taboas, juncos e capim aquático com passarela de madeira e sítio.',
  },
  {
    id: 'turfeiras',
    name: 'Turfeiras',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🌱',
    examplePlace: 'Turfeiras da Escócia / Terra do Fogo',
    representativeLat: 57.5000,
    representativeLon: -4.2000,
    houseStyleLabel: 'Cottages Escoceses de Pedra na Charneca',
    description: 'Solo esponjoso rico em musgo Sphagnum e matéria orgânica escura com poças frias e casas de pedra.',
  },
  {
    id: 'areas_alagadas',
    name: 'Áreas alagadas (como o Pantanal)',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🦜',
    examplePlace: 'Pantanal Matogrossense, Brasil',
    representativeLat: -17.7167,
    representativeLon: -57.3833,
    houseStyleLabel: 'Fazenda Pantaneira em Cordilheira Seca & Palafitas',
    description: 'Planície de inundação sazonal com corixos, vitórias-régias, ipês, capões elevados e fazenda pantaneira.',
  },
  {
    id: 'cavernas',
    name: 'Cavernas',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🦇',
    examplePlace: 'Cavernas de Petar / Capadócia',
    representativeLat: -24.5392,
    representativeLon: -48.6989,
    houseStyleLabel: 'Moradias Trogloditas & Chalé na Boca da Caverna',
    description: 'Grande cavidade subterrânea rochosa com estalactites, estalagmites, lanternas quentes e habitação escavada.',
  },
  {
    id: 'grutas',
    name: 'Grutas',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '💎',
    examplePlace: 'Gruta do Lago Azul, Bonito',
    representativeLat: -21.1450,
    representativeLon: -56.5911,
    houseStyleLabel: 'Centro de Visitantes & Casas na Entrada da Gruta',
    description: 'Abóbada calcária ornamentada por espeleotemas acima de um lago subterrâneo azul luminoso.',
  },
  {
    id: 'dolinas',
    name: 'Dolinas (sumidouros)',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '🕳️',
    examplePlace: 'Cenote Ik Kil / Buraco das Araras',
    representativeLat: 20.6606,
    representativeLon: -88.5503,
    houseStyleLabel: 'Casas na Borda Verdejante da Dolina / Cenote',
    description: 'Depressão circular cárstica por colapso de teto calcário revelando poço d’água azul e vegetação pendente.',
  },
  {
    id: 'geiseres',
    name: 'Gêiseres',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '💨',
    examplePlace: 'Old Faithful Yellowstone / El Tatio',
    representativeLat: 44.4605,
    representativeLon: -110.8281,
    houseStyleLabel: 'Cabanas Geotérmicas com Passarela Segura',
    description: 'Cone mineral sílico que irrompe jatos periódicos de água quente e vapor branco próximo a chalés.',
  },
  {
    id: 'fontes_termais',
    name: 'Fontes termais',
    category: 'aguas_continentais',
    categoryLabel: 'Águas Continentais e Subterrâneas',
    icon: '♨️',
    examplePlace: 'Grand Prismatic / Caldas Novas / Beppu',
    representativeLat: 44.5250,
    representativeLon: -110.8381,
    houseStyleLabel: 'Casas & Estância Termal de Madeira (Onsen)',
    description: 'Piscinas naturais fumegantes de águas minerais multicoloridas aquecidas por geotermia com balneário.',
  },
];

const FEATURE_MAP = new Map<GeoFeatureId, GeoFeatureMeta>(
  ALL_GEO_FEATURES.map((f) => [f.id, f])
);

export function getGeoFeatureMeta(id: GeoFeatureId): GeoFeatureMeta {
  return FEATURE_MAP.get(id) ?? ALL_GEO_FEATURES[0];
}

/**
 * Resolve deterministic real-world Geographic Feature matching exact (lat, lon) on Earth.
 * Covers iconic landmarks, major biomes, mountain chains, coastlines, islands, glaciers & deserts.
 */
export function resolveAutomaticGeoFeature(
  lat: number,
  lon: number,
  liveWeather?: LiveWeatherTelemetry,
  cityNameHint?: string
): ResolvedGeoLocationInfo {
  const hint = (cityNameHint || '').toLowerCase();

  // 0. Strong explicit keyword matching if cityNameHint describes the place
  if (hint) {
    if (hint.includes('fiord') || hint.includes('fjord') || hint.includes('geiranger')) {
      return { featureId: 'fiordes', mode: 'auto', source: 'geo-model', reason: 'Região de fiorde detectada' };
    }
    if (hint.includes('uyuni') || hint.includes('salar')) {
      return { featureId: 'desertos_sal', mode: 'auto', source: 'geo-model', reason: 'Salar detectado na localidade' };
    }
    if (hint.includes('pantanal') || hint.includes('poconé') || hint.includes('corumbá')) {
      return { featureId: 'areas_alagadas', mode: 'auto', source: 'geo-model', reason: 'Planície alagada do Pantanal' };
    }
    if (hint.includes('iguaçu') || hint.includes('iguazu') || hint.includes('cataratas') || hint.includes('niagara')) {
      return { featureId: 'cachoeiras_cataratas', mode: 'auto', source: 'geo-model', reason: 'Grandes cataratas na região' };
    }
    if (hint.includes('yellowstone') || hint.includes('geysir') || hint.includes('el tatio')) {
      return { featureId: 'geiseres', mode: 'auto', source: 'geo-model', reason: 'Campo geotérmico de gêiseres' };
    }
    if (hint.includes('chapada')) {
      return { featureId: 'chapadas', mode: 'auto', source: 'geo-model', reason: 'Formação de Chapada detectada' };
    }
    if (hint.includes('roraima') || hint.includes('tepui')) {
      return { featureId: 'mesas_tepuis', mode: 'auto', source: 'geo-model', reason: 'Tepui / Mesa tabular' };
    }
    if (hint.includes('etna') || hint.includes('vesuv') || hint.includes('fuji') || hint.includes('krakatoa')) {
      return { featureId: 'vulcoes', mode: 'auto', source: 'geo-model', reason: 'Área vulcânica ativa' };
    }
    if (hint.includes('bora bora') || hint.includes('maldiv') || hint.includes('atol')) {
      return { featureId: 'atois', mode: 'auto', source: 'geo-model', reason: 'Atol oceânico coralino' };
    }
    if (hint.includes('noronha')) {
      return { featureId: 'ilhas', mode: 'auto', source: 'geo-model', reason: 'Ilha oceânica brasileira' };
    }
    if (hint.includes('lençóis') || hint.includes('genipabu')) {
      return { featureId: 'dunas_costeiras', mode: 'auto', source: 'geo-model', reason: 'Campo de dunas costeiras' };
    }
    if (hint.includes('bonito')) {
      return { featureId: 'grutas', mode: 'auto', source: 'geo-model', reason: 'Grutas calcárias cristalinas' };
    }
  }

  // 1. Extreme Polar Regions
  if (lat <= -65) {
    return {
      featureId: lat <= -72 ? 'calotas_polares' : 'icebergs',
      mode: 'auto',
      source: 'geo-model',
      reason: `Latitude Antártica (${lat.toFixed(1)}°): ${lat <= -72 ? 'Calota Polar' : 'Zona de Icebergs'}`,
    };
  }
  if (lat >= 74) {
    return {
      featureId: lon >= -55 && lon <= -20 ? 'calotas_polares' : 'desertos_polares',
      mode: 'auto',
      source: 'geo-model',
      reason: `Latitude Ártica (${lat.toFixed(1)}°)`,
    };
  }

  // 2. Iconic World Landmarks & Specific Geography Zones
  // Greenland coast -> Icebergs
  if (lat >= 60 && lat < 74 && lon >= -56 && lon <= -20) {
    return {
      featureId: Math.abs(lon + 40) < 10 && lat > 67 ? 'calotas_polares' : 'icebergs',
      mode: 'auto',
      source: 'geo-model',
      reason: 'Groenlândia: geleiras e icebergs',
    };
  }
  // Iceland -> Geisers / Vulcoes / Geleiras
  if (lat >= 63 && lat <= 67 && lon >= -25 && lon <= -13) {
    return { featureId: 'geiseres', mode: 'auto', source: 'geo-model', reason: 'Islândia: atividade geotérmica e gêiseres' };
  }
  // Norwegian Fjords
  if (lat >= 58.5 && lat <= 71.5 && lon >= 4.0 && lon <= 19.5) {
    return { featureId: 'fiordes', mode: 'auto', source: 'geo-model', reason: 'Costa recortada de Fiordes Noruegueses' };
  }
  // Svalbard / Northern Tundra & Permafrost
  if (lat >= 64 && lat < 74) {
    if (lon >= 60 && lon <= 170) {
      return { featureId: 'permafrost', mode: 'auto', source: 'geo-model', reason: 'Sibéria Norte: solo Permafrost' };
    }
    return { featureId: 'tundra', mode: 'auto', source: 'geo-model', reason: 'Faixa Subpolar de Tundra' };
  }
  // Boreal Taiga Belt
  if (lat >= 55 && lat < 64 && ((lon >= -165 && lon <= -55) || (lon >= 18 && lon <= 165))) {
    return { featureId: 'florestas_boreais', mode: 'auto', source: 'geo-model', reason: 'Cinturão Boreal da Taiga' };
  }

  // Maldives & French Polynesia (Atolls)
  if ((lat >= -1 && lat <= 8 && lon >= 72 && lon <= 74.5) || (lat >= -22 && lat <= -14 && lon >= -155 && lon <= -138)) {
    return { featureId: 'atois', mode: 'auto', source: 'geo-model', reason: 'Atol oceânico coralino' };
  }
  // Great Barrier Reef / Maragogi Coral Coast
  if ((lat >= -23 && lat <= -10 && lon >= 143 && lon <= 153) || (lat >= -10 && lat <= -8.4 && lon >= -36 && lon <= -34.8)) {
    return { featureId: 'recifes_coral', mode: 'auto', source: 'geo-model', reason: 'Faixa de Recifes de Coral' };
  }
  // Grand Canyon
  if (lat >= 35.6 && lat <= 36.8 && lon >= -113.8 && lon <= -111.2) {
    return { featureId: 'canions', mode: 'auto', source: 'geo-model', reason: 'Região do Grand Canyon' };
  }
  // Yellowstone
  if (lat >= 44.0 && lat <= 45.2 && lon >= -111.3 && lon <= -109.7) {
    return { featureId: 'geiseres', mode: 'auto', source: 'geo-model', reason: 'Bacia Geotérmica de Yellowstone' };
  }
  // Scottish Highlands (Turfeiras)
  if (lat >= 56 && lat <= 59 && lon >= -7 && lon <= -2) {
    return { featureId: 'turfeiras', mode: 'auto', source: 'geo-model', reason: 'Terras Altas & Turfeiras da Escócia' };
  }

  // South America High-Resolution Zones
  if (lat >= -56 && lat <= 13 && lon >= -82 && lon <= -32) {
    // Monte Roraima Tepui
    if (lat >= 4.2 && lat <= 6.2 && lon >= -62.5 && lon <= -59.5) {
      return { featureId: 'mesas_tepuis', mode: 'auto', source: 'geo-model', reason: 'Planalto dos Tepuis (Monte Roraima)' };
    }
    // Uyuni & Atacama Salares
    if (lat >= -25 && lat <= -18.5 && lon >= -70.5 && lon <= -65.5) {
      return {
        featureId: lon > -68.5 ? 'desertos_sal' : 'desertos_pedregosos',
        mode: 'auto',
        source: 'geo-model',
        reason: 'Altiplano: Salares e Deserto do Atacama',
      };
    }
    // Patagonian Glaciers / Icefields
    if (lat <= -46 && lat >= -55 && lon >= -76 && lon <= -70.5) {
      return { featureId: 'geleiras', mode: 'auto', source: 'geo-model', reason: 'Glaciares da Patagônia' };
    }
    // Foz do Iguaçu
    if (lat >= -26.2 && lat <= -25.1 && lon >= -55.1 && lon <= -53.9) {
      return { featureId: 'cachoeiras_cataratas', mode: 'auto', source: 'geo-model', reason: 'Cataratas do Iguaçu' };
    }
    // Fernando de Noronha
    if (lat >= -4.2 && lat <= -3.5 && lon >= -33.0 && lon <= -31.9) {
      return { featureId: 'ilhas', mode: 'auto', source: 'geo-model', reason: 'Arquipélago/Ilha Fernando de Noronha' };
    }
    // Lençóis Maranhenses & Delta do Parnaíba
    if (lat >= -3.3 && lat <= -2.1 && lon >= -43.8 && lon <= -41.5) {
      return {
        featureId: lon < -42.4 ? 'dunas_costeiras' : 'deltas',
        mode: 'auto',
        source: 'geo-model',
        reason: lon < -42.4 ? 'Lençóis Maranhenses (Dunas Costeiras)' : 'Delta do Parnaíba',
      };
    }
    // Pantanal
    if (lat >= -21.8 && lat <= -15.5 && lon >= -58.6 && lon <= -55.0) {
      return { featureId: 'areas_alagadas', mode: 'auto', source: 'geo-model', reason: 'Planície Alagável do Pantanal' };
    }
    // Rio de Janeiro coast -> Baías / Praias / Mata Atlântica
    if (lat >= -23.3 && lat <= -22.5 && lon >= -43.9 && lon <= -42.7) {
      return { featureId: 'baias', mode: 'auto', source: 'geo-model', reason: 'Baía de Guanabara & Costa Carioca' };
    }
    // Amazônia Equatorial
    if (lat >= -10 && lat <= 3.5 && lon >= -74 && lon <= -48) {
      if (lat >= -2 && lat <= 1 && lon >= -52 && lon <= -48) {
        return { featureId: 'deltas', mode: 'auto', source: 'geo-model', reason: 'Foz e Delta do Amazonas' };
      }
      return { featureId: 'florestas_equatoriais', mode: 'auto', source: 'geo-model', reason: 'Bioma Floresta Equatorial Amazônica' };
    }
    // Caatinga Sertão
    if (lat >= -15.5 && lat <= -3.2 && lon >= -44.8 && lon <= -36.0) {
      if (lat >= -13.5 && lat <= -11.5 && lon >= -42.2 && lon <= -40.8) {
        return { featureId: 'chapadas', mode: 'auto', source: 'geo-model', reason: 'Chapada Diamantina' };
      }
      if (lon > -35.8) {
        return { featureId: 'falesias', mode: 'auto', source: 'geo-model', reason: 'Litoral Nordestino com Falésias' };
      }
      return { featureId: 'caatinga', mode: 'auto', source: 'geo-model', reason: 'Semiárido Brasileiro (Caatinga)' };
    }
    // Araucárias Sul
    if (lat >= -29.2 && lat <= -24.2 && lon >= -53.2 && lon <= -48.6) {
      return { featureId: 'florestas_araucarias', mode: 'auto', source: 'geo-model', reason: 'Planalto Sul com Floresta de Araucárias' };
    }
    // Mata Atlântica Leste
    if (lat >= -26.5 && lat <= -13.5 && lon >= -48.6 && lon <= -38.5) {
      return { featureId: 'mata_atlantica', mode: 'auto', source: 'geo-model', reason: 'Serra e Bioma da Mata Atlântica' };
    }
    // Pampas
    if (lat >= -37.5 && lat <= -29.2 && lon >= -62 && lon <= -52.5) {
      return { featureId: 'pampas', mode: 'auto', source: 'geo-model', reason: 'Bioma dos Pampas Sul-Americanos' };
    }
    // Cerrado Planalto Central
    if (lat >= -21.5 && lat <= -7.5 && lon >= -54.5 && lon <= -44.8) {
      return { featureId: 'cerrados', mode: 'auto', source: 'geo-model', reason: 'Bioma Cerrado do Planalto Central' };
    }
    // Cordilheira dos Andes
    if (lon <= -66.5 && lat >= -46 && lat <= 9) {
      return { featureId: 'cordilheiras', mode: 'auto', source: 'geo-model', reason: 'Cordilheira dos Andes' };
    }
  }

  // Major Old World & North American Zones
  // Sahara & Arabian Sand Deserts
  if (lat >= 15 && lat <= 33 && lon >= -16 && lon <= 59) {
    if (Math.abs(lon - 31.2) < 1.2 && lat > 29.5) {
      return { featureId: 'deltas', mode: 'auto', source: 'geo-model', reason: 'Delta do Rio Nilo' };
    }
    return { featureId: 'desertos_areia', mode: 'auto', source: 'geo-model', reason: 'Cinturão Desértico Saara / Arábia' };
  }
  // Himalayan & Tibetan Plateau
  if (lat >= 26.5 && lat <= 37.5 && lon >= 73 && lon <= 102) {
    return {
      featureId: lat < 30.5 ? 'cordilheiras' : 'planaltos',
      mode: 'auto',
      source: 'geo-model',
      reason: lat < 30.5 ? 'Cordilheira do Himalaia' : 'Planalto do Tibete',
    };
  }
  // Japan / Mount Fuji / Islands
  if (lat >= 30 && lat <= 45.5 && lon >= 129 && lon <= 146) {
    return { featureId: lat < 36 ? 'vulcoes' : 'ilhas', mode: 'auto', source: 'geo-model', reason: 'Arquipélago Vulcânico do Japão' };
  }
  // Central Asian Steppe
  if (lat >= 41 && lat <= 54 && lon >= 48 && lon <= 118) {
    return { featureId: 'estepes', mode: 'auto', source: 'geo-model', reason: 'Grande Estepe Eurasiática' };
  }
  // Mediterranean Basin & California Chaparral
  if (
    (lat >= 34 && lat <= 44.5 && lon >= -9.5 && lon <= 29) ||
    (lat >= 32 && lat <= 39 && lon >= -123 && lon <= -116)
  ) {
    return { featureId: 'chaparral', mode: 'auto', source: 'geo-model', reason: 'Clima & Vegetação Mediterrânea (Chaparral)' };
  }
  // African Savanna
  if (lat >= -24 && lat <= 13 && lon >= 13 && lon <= 45) {
    if (lat >= -5 && lat <= 5 && lon >= 13 && lon <= 29) {
      return { featureId: 'florestas_equatoriais', mode: 'auto', source: 'geo-model', reason: 'Floresta Equatorial do Congo' };
    }
    return { featureId: 'savanas', mode: 'auto', source: 'geo-model', reason: 'Bioma de Savana Africana' };
  }
  // Australian Interior Outback
  if (lat >= -31 && lat <= -17 && lon >= 115 && lon <= 143) {
    return { featureId: 'desertos_pedregosos', mode: 'auto', source: 'geo-model', reason: 'Deserto Pedregoso do Outback' };
  }
  // North American Prairies
  if (lat >= 33 && lat <= 49 && lon >= -105 && lon <= -88) {
    return { featureId: 'pradarias', mode: 'auto', source: 'geo-model', reason: 'Grandes Pradarias Norte-Americanas' };
  }
  // Rocky Mountains
  if (lat >= 35 && lat <= 57 && lon >= -124 && lon <= -105.5) {
    return { featureId: 'montanhas', mode: 'auto', source: 'geo-model', reason: 'Montanhas Rochosas' };
  }
  // Alps & Pyrenees
  if (lat >= 45 && lat <= 48 && lon >= 5.5 && lon <= 16.5) {
    return { featureId: 'montanhas', mode: 'auto', source: 'geo-model', reason: 'Região Alpina Europeia' };
  }

  // Fallback guided by weather & latitude
  if (liveWeather && liveWeather.temperatureC <= -8) {
    return { featureId: 'tundra', mode: 'auto', source: 'geo-model', reason: `Clima gélido (${liveWeather.temperatureC.toFixed(0)}°C)` };
  }
  if (Math.abs(lat) <= 12) {
    return { featureId: 'florestas_tropicais', mode: 'auto', source: 'geo-model', reason: 'Zona Tropical Úmida' };
  }
  if (Math.abs(lat) <= 32) {
    return { featureId: 'savanas', mode: 'auto', source: 'geo-model', reason: 'Zona Subtropical / Campos Abertos' };
  }
  if (Math.abs(lat) <= 55) {
    return { featureId: 'florestas_temperadas', mode: 'auto', source: 'geo-model', reason: 'Zona Temperada' };
  }
  return { featureId: 'florestas_boreais', mode: 'auto', source: 'geo-model', reason: 'Alta Latitude Fria' };
}

/**
 * Optional live OpenStreetMap Overpass / Nominatim query to refine Automatic mode
 * against actual real-world terrain tags (beach, cliff, volcano, glacier, peak, cave, waterfall, island, etc.).
 */
export async function fetchAutomaticGeoFeatureFromWeb(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<ResolvedGeoLocationInfo | null> {
  try {
    // 1. Query OpenStreetMap Overpass around 2.5km radius for natural landform tags
    const query = `[out:json][timeout:4];(
      node(around:3000,${lat.toFixed(5)},${lon.toFixed(5)})["natural"];
      way(around:3000,${lat.toFixed(5)},${lon.toFixed(5)})["natural"];
      node(around:3000,${lat.toFixed(5)},${lon.toFixed(5)})["waterway"="waterfall"];
      way(around:3000,${lat.toFixed(5)},${lon.toFixed(5)})["waterway"="river"];
    );out tags 25;`;

    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const elements: Array<{ tags?: Record<string, string> }> = data?.elements || [];

    const counts = new Map<GeoFeatureId, number>();
    const addScore = (id: GeoFeatureId, weight: number) => {
      counts.set(id, (counts.get(id) || 0) + weight);
    };

    for (const el of elements) {
      const t = el.tags || {};
      const nat = t.natural || '';
      const wat = t.water || '';
      const ww = t.waterway || '';
      const wet = t.wetland || '';

      if (nat === 'geyser') addScore('geiseres', 12);
      if (nat === 'hot_spring') addScore('fontes_termais', 11);
      if (nat === 'volcano') addScore('vulcoes', 12);
      if (nat === 'glacier') addScore('geleiras', 11);
      if (nat === 'cave_entrance') addScore('cavernas', 10);
      if (nat === 'sinkhole') addScore('dolinas', 10);
      if (ww === 'waterfall' || t.waterfall) addScore('cachoeiras_cataratas', 11);
      if (nat === 'beach') addScore('praias', 8);
      if (nat === 'cliff') addScore('falesias', 7);
      if (nat === 'cape') addScore('cabos', 9);
      if (nat === 'peninsula') addScore('peninsulas', 9);
      if (nat === 'isthmus') addScore('istmos', 9);
      if (nat === 'strait') addScore('estreitos', 9);
      if (nat === 'bay') addScore('baias', 7);
      if (nat === 'fjord') addScore('fiordes', 11);
      if (nat === 'reef') addScore('recifes_coral', 10);
      if (nat === 'dune' || nat === 'sand') addScore(Math.abs(lat) < 28 ? 'desertos_areia' : 'dunas_costeiras', 6);
      if (nat === 'peak') addScore('picos', 6);
      if (nat === 'ridge') addScore('serras', 6);
      if (nat === 'valley') addScore('vales', 6);
      if (nat === 'gorge' || nat === 'canyon') addScore('canions', 9);
      if (wet === 'mangrove') addScore('manguezais', 10);
      if (wet === 'bog') addScore('turfeiras', 9);
      if (wet === 'marsh' || wet === 'reedbed') addScore('brejos', 8);
      if (wet === 'swamp') addScore('pantanos', 9);
      if (nat === 'wetland') addScore('areas_alagadas', 6);
      if (wat === 'lagoon') addScore('lagoas_costeiras', 8);
      if (wat === 'lake' || wat === 'reservoir') addScore('lagos', 6);
      if (wat === 'river' || ww === 'river') addScore('rios', 5);
      if (ww === 'stream') addScore('riachos_corregos', 6);
    }

    let bestId: GeoFeatureId | null = null;
    let bestScore = 0;
    for (const [id, score] of counts.entries()) {
      if (score > bestScore) {
        bestScore = score;
        bestId = id;
      }
    }

    if (bestId && bestScore >= 6) {
      const meta = getGeoFeatureMeta(bestId);
      return {
        featureId: bestId,
        mode: 'auto',
        source: 'osm-live',
        reason: `Detectado no OpenStreetMap ao redor da coordenada (${meta.name})`,
      };
    }
    return null;
  } catch {
    return null;
  }
}
