import { WeatherConditionId } from '../types/solar';

// ============================================================================
// COMPLETE CATALOG OF MEN'S & WOMEN'S WARDROBE FOR CIDADE REAL
// ============================================================================

export type MaleTopId =
  | 'camiseta_basica'
  | 'camiseta_estampada'
  | 'camisa_polo'
  | 'camisa_social'
  | 'regata'
  | 'sueter'
  | 'moletom'
  | 'blusa_frio';

export type MaleBottomId =
  | 'calca_jeans'
  | 'calca_alfaiataria'
  | 'calca_cargo'
  | 'calca_jogger'
  | 'bermuda_jeans'
  | 'bermuda_sarja'
  | 'bermuda_esportiva';

export type MaleOuterwearId =
  | 'none'
  | 'jaqueta_jeans'
  | 'jaqueta_couro'
  | 'blazer'
  | 'parka'
  | 'corta_vento';

export type MaleIntimateBeachId = 'cueca' | 'meia' | 'sunga' | 'samba_cancao';

export type MaleFootwearId =
  | 'tenis_casual'
  | 'tenis_esportivo'
  | 'mocassim'
  | 'coturno'
  | 'chinelo'
  | 'sandalia';

export type FemaleTopId =
  | 'blusa_manga_curta'
  | 'blusa_manga_longa'
  | 'blusa_cropped'
  | 'blusa_gola_alta'
  | 'blusa_ombro_a_ombro'
  | 'camiseta'
  | 'regata'
  | 'top'
  | 'camisa_social'
  | 'body';

export type FemaleBottomId =
  | 'calca_jeans'
  | 'calca_alfaiataria'
  | 'calca_legging'
  | 'calca_flare'
  | 'saia_curta'
  | 'saia_midi'
  | 'saia_longa'
  | 'short'
  | 'bermuda';

export type FemaleOnePieceId =
  | 'none'
  | 'vestido_curto'
  | 'vestido_midi'
  | 'vestido_longo'
  | 'vestido_festa'
  | 'macacao'
  | 'macaquinho';

export type FemaleOuterwearId =
  | 'none'
  | 'blazer'
  | 'cardigan'
  | 'sueter'
  | 'moletom'
  | 'jaqueta'
  | 'trench_coat'
  | 'casaco';

export type FemaleIntimateSleepBeachId =
  | 'calcinha'
  | 'sutia'
  | 'meia_calca'
  | 'pijama'
  | 'camisola'
  | 'roupao'
  | 'biquini'
  | 'maio';

export type FemaleFootwearId =
  | 'tenis'
  | 'rasteirinha'
  | 'sandalia'
  | 'salto_alto'
  | 'bota'
  | 'chinelo';

export interface GarmentMeta {
  id: string;
  label: string;
  gender: 'M' | 'F';
  category: string;
  sleeveKind: 'none' | 'short' | 'long';
  skirtKind?: 'none' | 'short' | 'midi' | 'long';
  lowerCoverage: 'full' | 'shorts' | 'bare';
  coatPuffiness: number; // 0..1 thickness modifier for 3D torso
  minComfortC: number;
  maxComfortC: number;
}

export const MALE_WARDROBE_CATALOG: {
  tops: GarmentMeta[];
  bottoms: GarmentMeta[];
  outerwear: GarmentMeta[];
  intimateBeach: GarmentMeta[];
  footwear: GarmentMeta[];
} = {
  tops: [
    { id: 'camiseta_basica', label: 'Camiseta Básica', gender: 'M', category: 'Parte de cima', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 18, maxComfortC: 45 },
    { id: 'camiseta_estampada', label: 'Camiseta Estampada', gender: 'M', category: 'Parte de cima', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 18, maxComfortC: 45 },
    { id: 'camisa_polo', label: 'Camisa Polo', gender: 'M', category: 'Parte de cima', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.05, minComfortC: 17, maxComfortC: 38 },
    { id: 'camisa_social', label: 'Camisa Social', gender: 'M', category: 'Parte de cima', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.05, minComfortC: 12, maxComfortC: 32 },
    { id: 'regata', label: 'Regata', gender: 'M', category: 'Parte de cima', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 25, maxComfortC: 55 },
    { id: 'sueter', label: 'Suéter', gender: 'M', category: 'Parte de cima', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.25, minComfortC: -15, maxComfortC: 20 },
    { id: 'moletom', label: 'Moletom', gender: 'M', category: 'Parte de cima', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.36, minComfortC: -20, maxComfortC: 19 },
    { id: 'blusa_frio', label: 'Blusa de Frio', gender: 'M', category: 'Parte de cima', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.4, minComfortC: -35, maxComfortC: 16 },
  ],
  bottoms: [
    { id: 'calca_jeans', label: 'Calça Jeans', gender: 'M', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -35, maxComfortC: 29 },
    { id: 'calca_alfaiataria', label: 'Calça de Alfaiataria', gender: 'M', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -20, maxComfortC: 30 },
    { id: 'calca_cargo', label: 'Calça Cargo', gender: 'M', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -25, maxComfortC: 28 },
    { id: 'calca_jogger', label: 'Calça Jogger', gender: 'M', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -25, maxComfortC: 26 },
    { id: 'bermuda_jeans', label: 'Bermuda Jeans', gender: 'M', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 22, maxComfortC: 55 },
    { id: 'bermuda_sarja', label: 'Bermuda de Sarja', gender: 'M', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 22, maxComfortC: 55 },
    { id: 'bermuda_esportiva', label: 'Bermuda Esportiva', gender: 'M', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 23, maxComfortC: 55 },
  ],
  outerwear: [
    { id: 'jaqueta_jeans', label: 'Jaqueta Jeans', gender: 'M', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.35, minComfortC: 5, maxComfortC: 21 },
    { id: 'jaqueta_couro', label: 'Jaqueta de Couro', gender: 'M', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.42, minComfortC: -12, maxComfortC: 19 },
    { id: 'blazer', label: 'Blazer', gender: 'M', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.28, minComfortC: 10, maxComfortC: 25 },
    { id: 'parka', label: 'Parka', gender: 'M', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'midi', lowerCoverage: 'full', coatPuffiness: 0.72, minComfortC: -55, maxComfortC: 13 },
    { id: 'corta_vento', label: 'Corta-Vento', gender: 'M', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.3, minComfortC: 2, maxComfortC: 22 },
  ],
  intimateBeach: [
    { id: 'cueca', label: 'Cueca', gender: 'M', category: 'Íntimas e praia', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: -50, maxComfortC: 60 },
    { id: 'meia', label: 'Meia', gender: 'M', category: 'Íntimas e praia', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -50, maxComfortC: 35 },
    { id: 'sunga', label: 'Sunga', gender: 'M', category: 'Íntimas e praia', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: 27, maxComfortC: 60 },
    { id: 'samba_cancao', label: 'Samba-Canção', gender: 'M', category: 'Íntimas e praia', sleeveKind: 'none', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 24, maxComfortC: 60 },
  ],
  footwear: [
    { id: 'tenis_casual', label: 'Tênis Casual', gender: 'M', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -15, maxComfortC: 42 },
    { id: 'tenis_esportivo', label: 'Tênis Esportivo', gender: 'M', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -15, maxComfortC: 45 },
    { id: 'mocassim', label: 'Mocassim', gender: 'M', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 10, maxComfortC: 35 },
    { id: 'coturno', label: 'Coturno', gender: 'M', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -55, maxComfortC: 22 },
    { id: 'chinelo', label: 'Chinelo', gender: 'M', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: 24, maxComfortC: 60 },
    { id: 'sandalia', label: 'Sandália', gender: 'M', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: 23, maxComfortC: 60 },
  ],
};

export const FEMALE_WARDROBE_CATALOG: {
  tops: GarmentMeta[];
  bottoms: GarmentMeta[];
  onePieces: GarmentMeta[];
  outerwear: GarmentMeta[];
  intimateSleepBeach: GarmentMeta[];
  footwear: GarmentMeta[];
} = {
  tops: [
    { id: 'blusa_manga_curta', label: 'Blusa Manga Curta', gender: 'F', category: 'Parte de cima', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 19, maxComfortC: 44 },
    { id: 'blusa_manga_longa', label: 'Blusa Manga Longa', gender: 'F', category: 'Parte de cima', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.1, minComfortC: 5, maxComfortC: 24 },
    { id: 'blusa_cropped', label: 'Blusa Cropped', gender: 'F', category: 'Parte de cima', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 24, maxComfortC: 55 },
    { id: 'blusa_gola_alta', label: 'Blusa Gola Alta', gender: 'F', category: 'Parte de cima', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.22, minComfortC: -25, maxComfortC: 18 },
    { id: 'blusa_ombro_a_ombro', label: 'Blusa Ombro a Ombro', gender: 'F', category: 'Parte de cima', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 22, maxComfortC: 45 },
    { id: 'camiseta', label: 'Camiseta', gender: 'F', category: 'Parte de cima', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 18, maxComfortC: 45 },
    { id: 'regata', label: 'Regata', gender: 'F', category: 'Parte de cima', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 25, maxComfortC: 55 },
    { id: 'top', label: 'Top', gender: 'F', category: 'Parte de cima', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 26, maxComfortC: 60 },
    { id: 'camisa_social', label: 'Camisa Social', gender: 'F', category: 'Parte de cima', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.05, minComfortC: 13, maxComfortC: 32 },
    { id: 'body', label: 'Body', gender: 'F', category: 'Parte de cima', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 21, maxComfortC: 45 },
  ],
  bottoms: [
    { id: 'calca_jeans', label: 'Calça Jeans', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -35, maxComfortC: 29 },
    { id: 'calca_alfaiataria', label: 'Calça de Alfaiataria', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -20, maxComfortC: 30 },
    { id: 'calca_legging', label: 'Calça Legging', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -25, maxComfortC: 28 },
    { id: 'calca_flare', label: 'Calça Flare', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -15, maxComfortC: 28 },
    { id: 'saia_curta', label: 'Saia Curta', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', skirtKind: 'short', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 22, maxComfortC: 55 },
    { id: 'saia_midi', label: 'Saia Mídi', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', skirtKind: 'midi', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 15, maxComfortC: 42 },
    { id: 'saia_longa', label: 'Saia Longa', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', skirtKind: 'long', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 8, maxComfortC: 38 },
    { id: 'short', label: 'Short', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 24, maxComfortC: 60 },
    { id: 'bermuda', label: 'Bermuda', gender: 'F', category: 'Parte de baixo', sleeveKind: 'short', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 22, maxComfortC: 55 },
  ],
  onePieces: [
    { id: 'vestido_curto', label: 'Vestido Curto', gender: 'F', category: 'Peças únicas', sleeveKind: 'none', skirtKind: 'short', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 23, maxComfortC: 55 },
    { id: 'vestido_midi', label: 'Vestido Mídi', gender: 'F', category: 'Peças únicas', sleeveKind: 'short', skirtKind: 'midi', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 16, maxComfortC: 42 },
    { id: 'vestido_longo', label: 'Vestido Longo', gender: 'F', category: 'Peças únicas', sleeveKind: 'short', skirtKind: 'long', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 12, maxComfortC: 38 },
    { id: 'vestido_festa', label: 'Vestido de Festa', gender: 'F', category: 'Peças únicas', sleeveKind: 'none', skirtKind: 'long', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 15, maxComfortC: 36 },
    { id: 'macacao', label: 'Macacão', gender: 'F', category: 'Peças únicas', sleeveKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.05, minComfortC: 12, maxComfortC: 34 },
    { id: 'macaquinho', label: 'Macaquinho', gender: 'F', category: 'Peças únicas', sleeveKind: 'none', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 24, maxComfortC: 55 },
  ],
  outerwear: [
    { id: 'blazer', label: 'Blazer', gender: 'F', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.25, minComfortC: 11, maxComfortC: 24 },
    { id: 'cardigan', label: 'Cardigan', gender: 'F', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.3, minComfortC: 8, maxComfortC: 22 },
    { id: 'sueter', label: 'Suéter', gender: 'F', category: 'Casacos e externas', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.28, minComfortC: -15, maxComfortC: 20 },
    { id: 'moletom', label: 'Moletom', gender: 'F', category: 'Casacos e externas', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.38, minComfortC: -25, maxComfortC: 19 },
    { id: 'jaqueta', label: 'Jaqueta', gender: 'F', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'short', lowerCoverage: 'full', coatPuffiness: 0.45, minComfortC: -15, maxComfortC: 19 },
    { id: 'trench_coat', label: 'Trench Coat', gender: 'F', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'midi', lowerCoverage: 'full', coatPuffiness: 0.52, minComfortC: -25, maxComfortC: 17 },
    { id: 'casaco', label: 'Casaco Pesado', gender: 'F', category: 'Casacos e externas', sleeveKind: 'long', skirtKind: 'midi', lowerCoverage: 'full', coatPuffiness: 0.72, minComfortC: -55, maxComfortC: 13 },
  ],
  intimateSleepBeach: [
    { id: 'calcinha', label: 'Calcinha', gender: 'F', category: 'Íntimas, dormir e praia', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: -50, maxComfortC: 60 },
    { id: 'sutia', label: 'Sutiã', gender: 'F', category: 'Íntimas, dormir e praia', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -50, maxComfortC: 60 },
    { id: 'meia_calca', label: 'Meia-Calça', gender: 'F', category: 'Íntimas, dormir e praia', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -35, maxComfortC: 20 },
    { id: 'pijama', label: 'Pijama', gender: 'F', category: 'Íntimas, dormir e praia', sleeveKind: 'long', lowerCoverage: 'full', coatPuffiness: 0.15, minComfortC: -10, maxComfortC: 27 },
    { id: 'camisola', label: 'Camisola', gender: 'F', category: 'Íntimas, dormir e praia', sleeveKind: 'none', skirtKind: 'midi', lowerCoverage: 'shorts', coatPuffiness: 0, minComfortC: 18, maxComfortC: 42 },
    { id: 'roupao', label: 'Roupão', gender: 'F', category: 'Íntimas, dormir e praia', sleeveKind: 'long', skirtKind: 'midi', lowerCoverage: 'full', coatPuffiness: 0.45, minComfortC: 5, maxComfortC: 25 },
    { id: 'biquini', label: 'Biquíni', gender: 'F', category: 'Íntimas, dormir e praia', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: 27, maxComfortC: 60 },
    { id: 'maio', label: 'Maiô', gender: 'F', category: 'Íntimas, dormir e praia', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: 25, maxComfortC: 60 },
  ],
  footwear: [
    { id: 'tenis', label: 'Tênis', gender: 'F', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -15, maxComfortC: 45 },
    { id: 'rasteirinha', label: 'Rasteirinha', gender: 'F', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: 23, maxComfortC: 60 },
    { id: 'sandalia', label: 'Sandália', gender: 'F', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: 21, maxComfortC: 55 },
    { id: 'salto_alto', label: 'Salto Alto', gender: 'F', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: 10, maxComfortC: 36 },
    { id: 'bota', label: 'Bota', gender: 'F', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'full', coatPuffiness: 0, minComfortC: -55, maxComfortC: 20 },
    { id: 'chinelo', label: 'Chinelo', gender: 'F', category: 'Calçados', sleeveKind: 'none', lowerCoverage: 'bare', coatPuffiness: 0, minComfortC: 24, maxComfortC: 60 },
  ],
};

// ============================================================================
// AGE SPECTRUM (0 TO 120 YEARS) & PREGNANCY (0 TO 9 MONTHS, NORMAL & MULTIPLE)
// ============================================================================

export type CitizenAgeStage =
  | 'infant_carried' // 0 anos (no colo)
  | 'toddler'        // 1..4 anos
  | 'child'          // 5..12 anos
  | 'teen'           // 13..17 anos
  | 'adult'          // 18..59 anos
  | 'senior'         // 60..89 anos
  | 'centenarian';   // 90..120 anos

export interface CitizenDemographicProfile {
  id: number;
  gender: 'M' | 'F';
  ageYears: number; // Exact 0..120
  ageStage: CitizenAgeStage;
  isCarriedBaby: boolean; // True when ageYears === 0 (0 anos no colo!)
  heightScale: number; // 0.35 (baby) .. 1.07 (tall adult) .. 0.88 (centenarian)
  widthScale: number;
  walkSpeedMult: number;
  stoopRad: number; // Elderly / centenarian natural forward posture
  hasCane: boolean; // Seniors / centenarians up to 120
  skinColorHex: number;
  hairColorHex: number;
  hairStyle: 'short' | 'long' | 'bun' | 'cap';
  // Pregnancy (Women ~18..45 yrs: 0..9 months, 1 fetus = Normal, >=2 = Multiple unlimited!)
  isPregnant: boolean;
  gestationMonths: number; // 0..9
  fetusCount: number; // 1 = normal, 2,3,4,5,8,12... = multiple without upper limit!
  pregnancyLabel: string;
  // Caregiver carries a 0-year-old infant
  carriesInfant: boolean;
  infantSkinHex: number;
  infantOutfitStyleSeed: number;
}

export interface RealCityClimateCrowdContext {
  temperatureC: number;
  feelsLikeC: number;
  conditionId: Exclude<WeatherConditionId, 'real'>;
  precipKind: 'none' | 'drizzle' | 'rain' | 'heavy_rain' | 'snow' | 'hail' | 'sand';
  windSpeedKmh: number;
  localHourFraction: number;
  hasFrost: boolean;
  isCoastalOrWaterfront: boolean;
  /** Allows inspecting or boosting multiple pregnancies (no upper limit!) */
  multipleGestationBoost?: number;
}

export interface Resolved3DOutfit {
  topLabel: string;
  bottomLabel: string;
  outerLabel: string;
  footwearLabel: string;
  intimateBeachLabel: string;
  summaryLabel: string;
  torsoColorHex: number;
  lowerLegColorHex: number;
  upperLegColorHex: number;
  armColorHex: number;
  outerCoatHex: number;
  shoeColorHex: number;
  skirtKind: 'none' | 'short' | 'midi' | 'long';
  skirtColorHex: number;
  coatPuffiness: number;
  hasUmbrella: boolean;
  umbrellaColorHex: number;
  wearsWinterCap: boolean;
}

export interface RealCityPopulationSnapshot {
  totalActive: number;
  carriedBabies0Years: number;
  childrenYouth1To17: number;
  adults18To59: number;
  seniors60To120: number;
  maxAgeObserved: number;
  pregnantCount: number;
  pregnantNormalCount: number;
  pregnantMultipleCount: number;
  maxFetusCountObserved: number;
  thermalBandLabel: string;
  activeMalePieces: string[];
  activeFemalePieces: string[];
  sampleProfiles: Array<{
    ageYears: number;
    gender: 'M' | 'F';
    stageLabel: string;
    outfitSummary: string;
    pregnancyLabel?: string;
    carriesBaby?: boolean;
  }>;
}

const SKIN_TONES = [0xffdbac, 0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xf5cba7];
const HAIR_TONES_YOUNG = [0x1c1917, 0x3b2314, 0x713f12, 0xb45309, 0xd97706, 0x0f172a];
const HAIR_TONES_ELDER = [0xd1d5db, 0xe5e7eb, 0xf3f4f6, 0x9ca3af];

const FABRIC_TOP_COLORS = [
  0xf8fafc, 0x0f172a, 0x2563eb, 0xe11d48, 0x16a34a, 0xd97706, 0x7c3aed, 0x0d9488, 0xf43f5e, 0x0284c7, 0xfbbf24,
];
const FABRIC_BOTTOM_COLORS = [0x1e3a8a, 0x1e293b, 0x334155, 0x0f172a, 0x57534e, 0x78350f, 0x475569, 0x71717a];
const COAT_COLORS = [0x1e293b, 0x292524, 0x451a03, 0x1e3a8a, 0x3f6212, 0x7f1d1d, 0xb45309, 0x374151];
const TRENCH_COLORS = [0xd6b88e, 0xa89171, 0x334155, 0x1e293b];
const DRESS_COLORS = [0xe11d48, 0x7c3aed, 0x0284c7, 0x059669, 0xf43f5e, 0xf59e0b, 0x1e293b, 0xfdf2f8];
const BEACH_COLORS = [0x0ea5e9, 0xf43f5e, 0xfacc15, 0x10b981, 0xec4899, 0xf97316, 0x1e293b];
const UMBRELLA_COLORS = [0x1e293b, 0x2563eb, 0xe11d48, 0x059669, 0x7c3aed, 0xf59e0b];

function seeded(n: number): number {
  const x = Math.sin(n * 91.731 + 17.39) * 43758.5453;
  return x - Math.floor(x);
}

export function formatGestationLabel(months: number, fetusCount: number): string {
  const mStr = `${months.toFixed(1).replace('.0', '')}m`;
  if (fetusCount <= 1) return `Grávida ${mStr} (Normal · 1 feto)`;
  if (fetusCount === 2) return `Grávida ${mStr} (Gêmeos · 2 fetos)`;
  if (fetusCount === 3) return `Grávida ${mStr} (Trigêmeos · 3 fetos)`;
  if (fetusCount === 4) return `Grávida ${mStr} (Quadrigêmeos · 4 fetos)`;
  if (fetusCount === 5) return `Grávida ${mStr} (Quíntuplos · 5 fetos)`;
  return `Grávida ${mStr} (Múltipla · ${fetusCount} fetos)`;
}

/**
 * Deterministically assigns realistic age (0..120), carried baby (0 yrs), mobility,
 * and pregnancy state (0..9m, normal 1 fetus & unlimited multiple gestations) to each citizen pool slot.
 */
export function buildCitizenDemographicProfile(
  poolIdx: number,
  multipleGestationBoost = 0
): CitizenDemographicProfile {
  const r1 = seeded(poolIdx * 3.17 + 1);
  const r2 = seeded(poolIdx * 7.43 + 5);
  const r3 = seeded(poolIdx * 11.89 + 13);
  const r4 = seeded(poolIdx * 19.23 + 29);

  const gender: 'M' | 'F' = r1 < 0.51 ? 'F' : 'M';

  // Full 0..120 year spectrum! (Note: 0-year babies ride "no colo" with adult caregivers!)
  let ageYears: number;
  if (r2 < 0.08) {
    // Toddlers & Children 1..12
    ageYears = 1 + Math.floor(r3 * 12);
  } else if (r2 < 0.16) {
    // Teens 13..17
    ageYears = 13 + Math.floor(r3 * 5);
  } else if (r2 < 0.72) {
    // Active Adults 18..59
    ageYears = 18 + Math.floor(r3 * 42);
  } else if (r2 < 0.92) {
    // Seniors 60..89
    ageYears = 60 + Math.floor(r3 * 30);
  } else {
    // Super-elderly & Centenarians 90..120! (Guarantee up to 120 explicitly)
    ageYears = poolIdx % 25 === 0 ? 120 : 90 + Math.floor(r3 * 31);
  }

  let ageStage: CitizenAgeStage = 'adult';
  let heightScale = 0.97 + r4 * 0.12;
  let widthScale = 0.94 + r3 * 0.14;
  let walkSpeedMult = 0.95 + r4 * 0.25;
  let stoopRad = 0;
  let hasCane = false;

  if (ageYears <= 4) {
    ageStage = 'toddler';
    heightScale = 0.52 + (ageYears / 4) * 0.14;
    widthScale = 0.72;
    walkSpeedMult = 0.65;
  } else if (ageYears <= 12) {
    ageStage = 'child';
    heightScale = 0.66 + ((ageYears - 5) / 7) * 0.22;
    widthScale = 0.8 + ((ageYears - 5) / 7) * 0.1;
    walkSpeedMult = 0.88;
  } else if (ageYears <= 17) {
    ageStage = 'teen';
    heightScale = 0.88 + ((ageYears - 13) / 4) * 0.1;
    widthScale = 0.9;
    walkSpeedMult = 1.06;
  } else if (ageYears <= 59) {
    ageStage = 'adult';
    heightScale = (gender === 'M' ? 0.98 : 0.93) + r4 * 0.09;
    widthScale = (gender === 'M' ? 1.0 : 0.92) + r3 * 0.12;
    walkSpeedMult = 1.0 + (r4 - 0.5) * 0.22;
  } else if (ageYears <= 89) {
    ageStage = 'senior';
    heightScale = (gender === 'M' ? 0.94 : 0.89) + r4 * 0.06;
    widthScale = 0.96;
    walkSpeedMult = 0.72 - ((ageYears - 60) / 30) * 0.22;
    stoopRad = 0.06 + ((ageYears - 60) / 30) * 0.1;
    hasCane = ageYears >= 74 || r4 > 0.62;
  } else {
    ageStage = 'centenarian';
    heightScale = (gender === 'M' ? 0.88 : 0.84) + r4 * 0.04;
    widthScale = 0.88;
    walkSpeedMult = Math.max(0.32, 0.5 - ((ageYears - 90) / 30) * 0.18);
    stoopRad = 0.16 + ((ageYears - 90) / 30) * 0.12;
    hasCane = true;
  }

  // Pregnancy assignment: adult women aged 19..44, gestation 0..9 months, Normal (1) + Multiple (2,3,4,5... unlimited)
  let isPregnant = false;
  let gestationMonths = 0;
  let fetusCount = 1;
  let pregnancyLabel = '';

  if (gender === 'F' && ageYears >= 19 && ageYears <= 44 && r4 < 0.22) {
    isPregnant = true;
    gestationMonths = Math.round(seeded(poolIdx * 23.1 + 7) * 9 * 10) / 10; // 0.0 .. 9.0 months
    const rMult = seeded(poolIdx * 31.7 + 11);
    if (multipleGestationBoost > 1 && poolIdx % 4 === 0) {
      fetusCount = Math.max(2, Math.round(multipleGestationBoost));
    } else if (rMult < 0.62) {
      fetusCount = 1; // Normal
    } else if (rMult < 0.83) {
      fetusCount = 2; // Gêmeos
    } else if (rMult < 0.93) {
      fetusCount = 3; // Trigêmeos
    } else if (rMult < 0.97) {
      fetusCount = 4; // Quadrigêmeos
    } else {
      // Múltipla sem limite (5, 6, 7, 8... ou mais conforme boost!)
      fetusCount = 5 + Math.floor(seeded(poolIdx * 41.3) * 4) + Math.max(0, Math.round(multipleGestationBoost));
    }
    pregnancyLabel = formatGestationLabel(gestationMonths, fetusCount);
    walkSpeedMult *= Math.max(0.55, 0.92 - (gestationMonths / 9) * 0.2 - Math.min(0.2, (fetusCount - 1) * 0.03));
  }

  // Carried 0-year-old infants ("0 anos no colo") held by non-heavily-pregnant adults (18..55)
  const carriesInfant =
    ageStage === 'adult' &&
    ageYears >= 20 &&
    ageYears <= 52 &&
    (!isPregnant || gestationMonths < 4) &&
    seeded(poolIdx * 17.9 + 3) < 0.14;

  const skinColorHex = SKIN_TONES[Math.floor(seeded(poolIdx * 5.3) * SKIN_TONES.length)];
  const hairColorHex =
    ageYears >= 65
      ? HAIR_TONES_ELDER[Math.floor(seeded(poolIdx * 6.1) * HAIR_TONES_ELDER.length)]
      : HAIR_TONES_YOUNG[Math.floor(seeded(poolIdx * 6.1) * HAIR_TONES_YOUNG.length)];

  const hairStyle: CitizenDemographicProfile['hairStyle'] =
    gender === 'F' ? (r3 < 0.68 ? 'long' : 'bun') : 'short';

  return {
    id: poolIdx,
    gender,
    ageYears,
    ageStage,
    isCarriedBaby: false,
    heightScale,
    widthScale,
    walkSpeedMult,
    stoopRad,
    hasCane,
    skinColorHex,
    hairColorHex,
    hairStyle,
    isPregnant,
    gestationMonths,
    fetusCount,
    pregnancyLabel,
    carriesInfant,
    infantSkinHex: skinColorHex,
    infantOutfitStyleSeed: poolIdx * 13 + 7,
  };
}

/**
 * Selects exact Men's / Women's wardrobe adapted to Temperature, Feels-Like,
 * Precipitation, Wind, Night/Day Hour, Beach/Coastal zone, and Age/Pregnancy.
 */
export function resolveOutfitForClimate(
  citizen: CitizenDemographicProfile,
  ctx: RealCityClimateCrowdContext
): Resolved3DOutfit {
  const { feelsLikeC, conditionId, precipKind, windSpeedKmh, localHourFraction, hasFrost, isCoastalOrWaterfront } = ctx;
  const seedA = seeded(citizen.id * 13.7 + 1);
  const seedB = seeded(citizen.id * 19.1 + 3);
  const seedC = seeded(citizen.id * 29.3 + 7);
  const seedD = seeded(citizen.id * 37.9 + 11);

  const isRaining =
    precipKind === 'rain' || precipKind === 'heavy_rain' || precipKind === 'drizzle' || precipKind === 'hail';
  const isSnowingOrFreezing =
    precipKind === 'snow' || hasFrost || conditionId === 'snow' || conditionId === 'frost' || feelsLikeC <= 3;
  const isWindy = windSpeedKmh >= 32 || conditionId === 'wind' || conditionId === 'sandstorm';
  const isLateNight = localHourFraction >= 23.2 || localHourFraction < 5.5;
  const isEvening = localHourFraction >= 19.0 && localHourFraction < 23.2;
  const isBeachHeat =
    (isCoastalOrWaterfront || conditionId === 'heatwave') && feelsLikeC >= 27.5 && !isRaining && !isLateNight;

  const wearsWinterCap = isSnowingOrFreezing && feelsLikeC <= 4 && seedD > 0.35;
  const hasUmbrella = isRaining && seedC > 0.15;
  const umbrellaColorHex = UMBRELLA_COLORS[Math.floor(seedD * UMBRELLA_COLORS.length)];

  if (citizen.gender === 'M') {
    let top = MALE_WARDROBE_CATALOG.tops[0];
    let bottom = MALE_WARDROBE_CATALOG.bottoms[0];
    let outer: GarmentMeta | null = null;
    let intimate = MALE_WARDROBE_CATALOG.intimateBeach[0]; // cueca
    let footwear = MALE_WARDROBE_CATALOG.footwear[0];

    let torsoHex = FABRIC_TOP_COLORS[Math.floor(seedA * FABRIC_TOP_COLORS.length)];
    let legHex = FABRIC_BOTTOM_COLORS[Math.floor(seedB * FABRIC_BOTTOM_COLORS.length)];
    let outerHex = COAT_COLORS[Math.floor(seedC * COAT_COLORS.length)];

    if (feelsLikeC >= 28.5 && !isSnowingOrFreezing) {
      // Calor intenso / Praia
      if (isBeachHeat && seedA < 0.32) {
        intimate = seedB < 0.55 ? MALE_WARDROBE_CATALOG.intimateBeach[2] : MALE_WARDROBE_CATALOG.intimateBeach[3]; // sunga / samba-canção
        top = MALE_WARDROBE_CATALOG.tops[4]; // regata
        bottom = MALE_WARDROBE_CATALOG.bottoms[6]; // bermuda esportiva
        torsoHex = seedA < 0.16 ? citizen.skinColorHex : BEACH_COLORS[Math.floor(seedA * BEACH_COLORS.length)];
        legHex = BEACH_COLORS[Math.floor(seedB * BEACH_COLORS.length)];
        footwear = MALE_WARDROBE_CATALOG.footwear[4]; // chinelo
      } else {
        const hotTops = [0, 1, 2, 4]; // basica, estampada, polo, regata
        top = MALE_WARDROBE_CATALOG.tops[hotTops[Math.floor(seedA * hotTops.length)]];
        const hotBots = [4, 5, 6]; // bermuda jeans, sarja, esportiva
        bottom = MALE_WARDROBE_CATALOG.bottoms[hotBots[Math.floor(seedB * hotBots.length)]];
        footwear = MALE_WARDROBE_CATALOG.footwear[seedC < 0.55 ? 4 : seedC < 0.8 ? 5 : 1]; // chinelo, sandália, tênis esportivo
      }
      if (isRaining) {
        outer = MALE_WARDROBE_CATALOG.outerwear[4]; // corta-vento leve
        outerHex = 0x0ea5e9;
      }
    } else if (feelsLikeC >= 20) {
      // Quente a Agradável
      if (isLateNight && seedD < 0.18) {
        intimate = MALE_WARDROBE_CATALOG.intimateBeach[3]; // samba-canção
        top = MALE_WARDROBE_CATALOG.tops[0];
        bottom = MALE_WARDROBE_CATALOG.bottoms[6];
        footwear = MALE_WARDROBE_CATALOG.footwear[4]; // chinelo
      } else if (isEvening && seedC < 0.35) {
        top = MALE_WARDROBE_CATALOG.tops[3]; // camisa social
        bottom = MALE_WARDROBE_CATALOG.bottoms[1]; // calça alfaiataria
        outer = seedB < 0.5 ? MALE_WARDROBE_CATALOG.outerwear[2] : null; // blazer
        footwear = MALE_WARDROBE_CATALOG.footwear[2]; // mocassim
      } else {
        const midTops = [0, 1, 2, 3];
        top = MALE_WARDROBE_CATALOG.tops[midTops[Math.floor(seedA * midTops.length)]];
        const midBots = feelsLikeC >= 24 ? [0, 2, 3, 4, 5] : [0, 1, 2, 3];
        bottom = MALE_WARDROBE_CATALOG.bottoms[midBots[Math.floor(seedB * midBots.length)]];
        footwear = MALE_WARDROBE_CATALOG.footwear[seedC < 0.5 ? 0 : seedC < 0.82 ? 1 : 2];
      }
      if (isRaining || isWindy) {
        outer = MALE_WARDROBE_CATALOG.outerwear[4]; // corta-vento
      }
    } else if (feelsLikeC >= 12) {
      // Fresco / Vento / Chuva
      const coolTops = [3, 5, 6, 0]; // camisa social, suéter, moletom, camiseta sob jaqueta
      top = MALE_WARDROBE_CATALOG.tops[coolTops[Math.floor(seedA * coolTops.length)]];
      bottom = MALE_WARDROBE_CATALOG.bottoms[Math.floor(seedB * 4)]; // jeans, alfaiataria, cargo, jogger
      const coolOuterIdx = isRaining || isWindy ? 4 : Math.floor(seedC * 4); // corta-vento, jaqueta jeans/couro, blazer
      outer = MALE_WARDROBE_CATALOG.outerwear[coolOuterIdx];
      footwear = MALE_WARDROBE_CATALOG.footwear[seedD < 0.55 ? 0 : seedD < 0.82 ? 1 : 3];
      intimate = MALE_WARDROBE_CATALOG.intimateBeach[1]; // meia + cueca
    } else {
      // Frio / Geada / Neve (< 12°C)
      const coldTops = [5, 6, 7]; // suéter, moletom, blusa de frio
      top = MALE_WARDROBE_CATALOG.tops[coldTops[Math.floor(seedA * coldTops.length)]];
      bottom = MALE_WARDROBE_CATALOG.bottoms[Math.floor(seedB * 4)]; // calça jeans/alfaiataria/cargo/jogger
      outer =
        feelsLikeC <= 5
          ? MALE_WARDROBE_CATALOG.outerwear[seedC < 0.65 ? 3 : 1] // parka ou jaqueta couro
          : MALE_WARDROBE_CATALOG.outerwear[seedC < 0.4 ? 3 : seedC < 0.7 ? 1 : 0];
      footwear = MALE_WARDROBE_CATALOG.footwear[feelsLikeC <= 4 ? 3 : seedD < 0.6 ? 3 : 0]; // coturno / tênis casual
      intimate = MALE_WARDROBE_CATALOG.intimateBeach[1]; // meia
      outerHex = COAT_COLORS[Math.floor(seedC * COAT_COLORS.length)];
    }

    const activeUpper = outer || top;
    const isSleeveless = activeUpper.sleeveKind === 'none';
    const isShorts = bottom.lowerCoverage === 'shorts' || bottom.lowerCoverage === 'bare';
    const lowerLegColorHex = isShorts ? citizen.skinColorHex : legHex;
    const shoeColors: Record<string, number> = {
      tenis_casual: 0xf1f5f9,
      tenis_esportivo: 0x38bdf8,
      mocassim: 0x451a03,
      coturno: 0x1c1917,
      chinelo: 0x0ea5e9,
      sandalia: 0x78350f,
    };

    const parts = [top.label, bottom.label];
    if (outer) parts.unshift(outer.label);
    parts.push(footwear.label);

    return {
      topLabel: top.label,
      bottomLabel: bottom.label,
      outerLabel: outer ? outer.label : 'Sem casaco',
      footwearLabel: footwear.label,
      intimateBeachLabel: intimate.label,
      summaryLabel: parts.join(' + '),
      torsoColorHex: outer ? outerHex : torsoHex,
      upperLegColorHex: legHex,
      lowerLegColorHex,
      armColorHex: isSleeveless ? citizen.skinColorHex : outer ? outerHex : torsoHex,
      outerCoatHex: outerHex,
      shoeColorHex: shoeColors[footwear.id] ?? 0x1e293b,
      skirtKind: outer?.skirtKind || 'none',
      skirtColorHex: outer ? outerHex : legHex,
      coatPuffiness: outer ? outer.coatPuffiness : top.coatPuffiness,
      hasUmbrella,
      umbrellaColorHex,
      wearsWinterCap,
    };
  }

  // FEMALE WARDROBE
  let top: GarmentMeta | null = FEMALE_WARDROBE_CATALOG.tops[0];
  let bottom: GarmentMeta | null = FEMALE_WARDROBE_CATALOG.bottoms[0];
  let onePiece: GarmentMeta | null = null;
  let outer: GarmentMeta | null = null;
  let intimate = FEMALE_WARDROBE_CATALOG.intimateSleepBeach[0]; // calcinha/sutiã base
  let footwear = FEMALE_WARDROBE_CATALOG.footwear[0];

  let torsoHex = FABRIC_TOP_COLORS[Math.floor(seedA * FABRIC_TOP_COLORS.length)];
  let legHex = FABRIC_BOTTOM_COLORS[Math.floor(seedB * FABRIC_BOTTOM_COLORS.length)];
  let outerHex = COAT_COLORS[Math.floor(seedC * COAT_COLORS.length)];

  if (feelsLikeC >= 28.5 && !isSnowingOrFreezing) {
    if (isBeachHeat && seedA < 0.34) {
      // Praia / Calor extremo: Biquíni ou Maiô + Rasteirinha / Chinelo
      intimate = FEMALE_WARDROBE_CATALOG.intimateSleepBeach[seedB < 0.62 ? 6 : 7]; // biquini / maio
      onePiece = intimate;
      top = null;
      bottom = null;
      torsoHex = BEACH_COLORS[Math.floor(seedA * BEACH_COLORS.length)];
      legHex = torsoHex;
      footwear = FEMALE_WARDROBE_CATALOG.footwear[seedC < 0.55 ? 5 : 1]; // chinelo / rasteirinha
    } else if (seedA < 0.42) {
      // Vestido curto / mídi / macaquinho
      const opChoices = [0, 1, 5];
      onePiece = FEMALE_WARDROBE_CATALOG.onePieces[opChoices[Math.floor(seedB * opChoices.length)]];
      top = null;
      bottom = null;
      torsoHex = DRESS_COLORS[Math.floor(seedA * DRESS_COLORS.length)];
      legHex = torsoHex;
      footwear = FEMALE_WARDROBE_CATALOG.footwear[seedC < 0.45 ? 1 : seedC < 0.8 ? 2 : 5]; // rasteirinha / sandalia / chinelo
    } else {
      const hotTops = [2, 4, 6, 7, 9]; // cropped, ombro a ombro, regata, top, body
      top = FEMALE_WARDROBE_CATALOG.tops[hotTops[Math.floor(seedA * hotTops.length)]];
      const hotBots = [4, 7, 8]; // saia curta, short, bermuda
      bottom = FEMALE_WARDROBE_CATALOG.bottoms[hotBots[Math.floor(seedB * hotBots.length)]];
      footwear = FEMALE_WARDROBE_CATALOG.footwear[seedC < 0.4 ? 1 : seedC < 0.75 ? 2 : 5];
    }
    if (isRaining) {
      outer = FEMALE_WARDROBE_CATALOG.outerwear[4]; // jaqueta leve chuva
    }
  } else if (feelsLikeC >= 20) {
    if (isLateNight && seedD < 0.16) {
      intimate = FEMALE_WARDROBE_CATALOG.intimateSleepBeach[seedA < 0.5 ? 4 : 3]; // camisola ou pijama
      onePiece = intimate;
      top = null;
      bottom = null;
      footwear = FEMALE_WARDROBE_CATALOG.footwear[5]; // chinelo
    } else if (isEvening && seedC < 0.38) {
      onePiece = FEMALE_WARDROBE_CATALOG.onePieces[seedB < 0.55 ? 3 : 1]; // vestido de festa / mídi
      top = null;
      bottom = null;
      torsoHex = DRESS_COLORS[Math.floor(seedA * DRESS_COLORS.length)];
      legHex = torsoHex;
      outer = seedD < 0.45 ? FEMALE_WARDROBE_CATALOG.outerwear[0] : null; // blazer
      footwear = FEMALE_WARDROBE_CATALOG.footwear[3]; // salto alto
    } else if (seedA < 0.36) {
      const midOps = [1, 2, 4, 5]; // vestido midi, longo, macacao, macaquinho
      onePiece = FEMALE_WARDROBE_CATALOG.onePieces[midOps[Math.floor(seedB * midOps.length)]];
      top = null;
      bottom = null;
      torsoHex = DRESS_COLORS[Math.floor(seedA * DRESS_COLORS.length)];
      legHex = torsoHex;
      footwear = FEMALE_WARDROBE_CATALOG.footwear[seedC < 0.5 ? 2 : seedC < 0.8 ? 0 : 3];
    } else {
      const midTops = [0, 4, 5, 8, 9]; // manga curta, ombro a ombro, camiseta, camisa social, body
      top = FEMALE_WARDROBE_CATALOG.tops[midTops[Math.floor(seedA * midTops.length)]];
      const midBots = [0, 1, 2, 3, 5, 6]; // jeans, alfaiataria, legging, flare, saia midi, saia longa
      bottom = FEMALE_WARDROBE_CATALOG.bottoms[midBots[Math.floor(seedB * midBots.length)]];
      footwear = FEMALE_WARDROBE_CATALOG.footwear[seedC < 0.45 ? 0 : seedC < 0.78 ? 2 : 3];
    }
    if (isRaining || isWindy) {
      outer = FEMALE_WARDROBE_CATALOG.outerwear[seedD < 0.5 ? 1 : 4]; // cardigan / jaqueta
    }
  } else if (feelsLikeC >= 12) {
    if (seedA < 0.25) {
      onePiece = FEMALE_WARDROBE_CATALOG.onePieces[seedB < 0.5 ? 2 : 4]; // vestido longo / macacão
      top = null;
      bottom = null;
      torsoHex = DRESS_COLORS[Math.floor(seedA * DRESS_COLORS.length)];
      legHex = torsoHex;
    } else {
      const coolTops = [1, 3, 5, 8]; // manga longa, gola alta, camiseta, camisa social
      top = FEMALE_WARDROBE_CATALOG.tops[coolTops[Math.floor(seedA * coolTops.length)]];
      const coolBots = [0, 1, 2, 3, 5, 6];
      bottom = FEMALE_WARDROBE_CATALOG.bottoms[coolBots[Math.floor(seedB * coolBots.length)]];
    }
    const coolOuters = isRaining ? [4, 5] : [0, 1, 2, 3, 4]; // blazer, cardigan, suéter, moletom, jaqueta, trench coat
    outer = FEMALE_WARDROBE_CATALOG.outerwear[coolOuters[Math.floor(seedC * coolOuters.length)]];
    if (outer.id === 'trench_coat') outerHex = TRENCH_COLORS[Math.floor(seedC * TRENCH_COLORS.length)];
    if (bottom && (bottom.id === 'saia_midi' || bottom.id === 'saia_curta')) {
      intimate = FEMALE_WARDROBE_CATALOG.intimateSleepBeach[2]; // meia-calça
    }
    footwear = FEMALE_WARDROBE_CATALOG.footwear[seedD < 0.55 ? 0 : seedD < 0.8 ? 4 : 3]; // tênis / bota / salto alto
  } else {
    // Frio / Geada / Neve (< 12°C)
    if (isLateNight && seedD < 0.14) {
      intimate = FEMALE_WARDROBE_CATALOG.intimateSleepBeach[5]; // roupão sobre pijama
      top = FEMALE_WARDROBE_CATALOG.tops[3];
      bottom = FEMALE_WARDROBE_CATALOG.bottoms[2];
      outer = FEMALE_WARDROBE_CATALOG.outerwear[6];
      footwear = FEMALE_WARDROBE_CATALOG.footwear[4];
    } else {
      const coldTops = [1, 3]; // blusa manga longa, gola alta
      top = FEMALE_WARDROBE_CATALOG.tops[coldTops[Math.floor(seedA * coldTops.length)]];
      bottom = FEMALE_WARDROBE_CATALOG.bottoms[Math.floor(seedB * 4)]; // jeans, alfaiataria, legging, flare
      intimate = FEMALE_WARDROBE_CATALOG.intimateSleepBeach[2]; // meia-calça térmica
      const coldOuters = feelsLikeC <= 5 ? [5, 6, 3] : [2, 3, 4, 5, 6]; // suéter, moletom, jaqueta, trench coat, casaco
      outer = FEMALE_WARDROBE_CATALOG.outerwear[coldOuters[Math.floor(seedC * coldOuters.length)]];
      outerHex =
        outer.id === 'trench_coat'
          ? TRENCH_COLORS[Math.floor(seedC * TRENCH_COLORS.length)]
          : COAT_COLORS[Math.floor(seedC * COAT_COLORS.length)];
      footwear = FEMALE_WARDROBE_CATALOG.footwear[feelsLikeC <= 5 || seedD < 0.7 ? 4 : 0]; // bota / tênis
    }
  }

  const activeTop = outer || onePiece || top || FEMALE_WARDROBE_CATALOG.tops[0];
  const isSleeveless = activeTop.sleeveKind === 'none';
  const skirtKind: Resolved3DOutfit['skirtKind'] =
    outer?.skirtKind && outer.skirtKind !== 'none'
      ? outer.skirtKind
      : onePiece?.skirtKind && onePiece.skirtKind !== 'none'
        ? onePiece.skirtKind
        : bottom?.skirtKind && bottom.skirtKind !== 'none'
          ? bottom.skirtKind
          : 'none';

  const wearsTights = intimate.id === 'meia_calca';
  const lowerCovered =
    wearsTights ||
    (bottom ? bottom.lowerCoverage === 'full' : onePiece ? onePiece.lowerCoverage === 'full' : false);
  const lowerLegColorHex = wearsTights
    ? 0x1e293b
    : lowerCovered
      ? legHex
      : citizen.skinColorHex;

  const shoeColors: Record<string, number> = {
    tenis: 0xf8fafc,
    rasteirinha: 0xd97706,
    sandalia: 0xeab308,
    salto_alto: 0x991b1b,
    bota: 0x292524,
    chinelo: 0xf43f5e,
  };

  const parts: string[] = [];
  if (outer) parts.push(outer.label);
  if (onePiece) parts.push(onePiece.label);
  else if (top && bottom) parts.push(top.label, bottom.label);
  if (wearsTights) parts.push('Meia-Calça');
  parts.push(footwear.label);

  return {
    topLabel: onePiece ? onePiece.label : top?.label || 'Blusa',
    bottomLabel: onePiece ? onePiece.label : bottom?.label || 'Calça',
    outerLabel: outer ? outer.label : 'Sem casaco',
    footwearLabel: footwear.label,
    intimateBeachLabel: intimate.label,
    summaryLabel: parts.join(' + '),
    torsoColorHex: outer ? outerHex : torsoHex,
    upperLegColorHex: onePiece?.id === 'biquini' ? torsoHex : legHex,
    lowerLegColorHex,
    armColorHex: isSleeveless ? citizen.skinColorHex : outer ? outerHex : torsoHex,
    outerCoatHex: outerHex,
    shoeColorHex: shoeColors[footwear.id] ?? 0x1e293b,
    skirtKind,
    skirtColorHex: outer?.skirtKind && outer.skirtKind !== 'none' ? outerHex : legHex,
    coatPuffiness: outer ? outer.coatPuffiness : onePiece?.coatPuffiness ?? top?.coatPuffiness ?? 0,
    hasUmbrella,
    umbrellaColorHex,
    wearsWinterCap,
  };
}

export function describeThermalWardrobeBand(feelsLikeC: number, ctx: RealCityClimateCrowdContext): string {
  if (ctx.precipKind === 'snow' || ctx.hasFrost || feelsLikeC <= 4) {
    return '❄️ Frio / Neve / Geada — Parkas, Casacos, Trench Coats, Blusas de Frio, Gola Alta, Suéteres, Moletom, Meia-Calça, Coturnos, Botas e Bebês agasalhados no colo';
  }
  if (feelsLikeC < 14) {
    return '🧥 Frio Moderado — Jaquetas, Blazers, Cardigans, Moletom, Trench Coats, Calças Jeans/Cargo/Alfaiataria, Tênis e Botas';
  }
  if (feelsLikeC < 22) {
    return '🌤️ Fresco / Ameno — Camisas Sociais, Polos, Suéter leve, Corta-Vento, Vestidos Mídi/Longos, Macacões, Blazers e Tênis';
  }
  if (feelsLikeC < 28.5) {
    return '☀️ Quente — Camisetas, Blusas Manga Curta/Cropped/Ombro a Ombro, Saias, Bermudas, Shorts, Vestidos e Sandálias';
  }
  return ctx.isCoastalOrWaterfront || ctx.conditionId === 'heatwave'
    ? '🔥 Calor Extremo / Praia — Regatas, Tops, Biquínis, Maiôs, Sungas, Samba-Canção, Shorts, Vestidos Curtos, Macaquinhos e Chinelos'
    : '🔥 Calor Forte — Regatas, Tops, Croppeds, Camisetas, Bermudas, Shorts, Saias Curtas, Vestidos Leves, Rasteirinhas e Chinelos';
}
