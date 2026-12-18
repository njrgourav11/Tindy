export const brand = {
  mint: '#98F5C8',
  pink: '#FF8FC7',
  /** Text colour on mint or pink surfaces. Always this. */
  onAccent: '#0A0A0A',
  veg: '#0F8A3C',
  nonVeg: '#B3261E',
} as const;

export interface Palette {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textDim: string;
  textFaint: string;
  mint: string;
  pink: string;
  onAccent: string;
  mintSoft: string;
  pinkSoft: string;
  danger: string;
  dangerSoft: string;
  warn: string;
  warnSoft: string;
  veg: string;
  nonVeg: string;
  overlay: string;
  map: { bg: string; block: string; road: string; water: string; park: string; route: string };
}

export const darkPalette: Palette = {
  bg: '#0A0A0A',
  card: '#1A1A1A',
  cardAlt: '#242424',
  border: '#2C2C2C',
  text: '#FFFFFF',
  textDim: '#B4B4B4',
  textFaint: '#7A7A7A',
  mint: brand.mint,
  pink: brand.pink,
  onAccent: brand.onAccent,
  mintSoft: 'rgba(152,245,200,0.12)',
  pinkSoft: 'rgba(255,143,199,0.12)',
  danger: '#FF6B6B',
  dangerSoft: 'rgba(255,107,107,0.12)',
  warn: '#FFD27A',
  warnSoft: 'rgba(255,210,122,0.12)',
  veg: '#2DB35F',
  nonVeg: '#E5483D',
  overlay: 'rgba(0,0,0,0.7)',
  map: { bg: '#121212', block: '#1C1C1C', road: '#2E2E2E', water: '#10283A', park: '#14271D', route: brand.mint },
};

/** Light palette used by the Rider role (outdoor readability). */
export const lightPalette: Palette = {
  bg: '#F4F5F7',
  card: '#FFFFFF',
  cardAlt: '#EEF0F3',
  border: '#E0E3E8',
  text: '#0A0A0A',
  textDim: '#4F5560',
  textFaint: '#8A909A',
  mint: brand.mint,
  pink: brand.pink,
  onAccent: brand.onAccent,
  mintSoft: '#DDFBEC',
  pinkSoft: '#FFE6F2',
  danger: '#C62828',
  dangerSoft: '#FDECEC',
  warn: '#9A6700',
  warnSoft: '#FFF4D6',
  veg: brand.veg,
  nonVeg: brand.nonVeg,
  overlay: 'rgba(10,10,10,0.55)',
  map: { bg: '#E9EDF1', block: '#F7F8FA', road: '#FFFFFF', water: '#C9E3F5', park: '#D7F0DF', route: '#0A0A0A' },
};
