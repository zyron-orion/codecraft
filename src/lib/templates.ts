import type { QrTemplate, StyleConfig } from '../types';

export const DEFAULT_STYLE: StyleConfig = {
  fg: '#0B0B0C',
  fg2: '#D6A84F',
  gradient: false,
  gradientType: 'linear',
  gradientRotation: 45,
  bg: '#FFFFFF',
  transparent: false,
  dotsType: 'square',
  cornerSquare: 'square',
  cornerDot: 'square',
  logo: null,
  logoSize: 0.35,
  logoMargin: 6,
  margin: 12,
  ecl: 'M',
  size: 512,
};

const s = (patch: Partial<StyleConfig>): StyleConfig => ({ ...DEFAULT_STYLE, ...patch });

export const BUILTIN_TEMPLATES: QrTemplate[] = [
  {
    id: 'classic-black',
    name: 'Classic Black',
    builtin: true,
    style: s({ fg: '#0B0B0C', bg: '#FFFFFF', dotsType: 'square', cornerSquare: 'square', cornerDot: 'square', margin: 10 }),
  },
  {
    id: 'champagne-gold',
    name: 'Champagne Gold',
    builtin: true,
    style: s({ fg: '#D6A84F', bg: '#0B0B0C', dotsType: 'rounded', cornerSquare: 'extra-rounded', cornerDot: 'square', margin: 12 }),
  },
  {
    id: 'cream-minimal',
    name: 'Cream Minimal',
    builtin: true,
    style: s({ fg: '#2B2620', bg: '#F6EFE2', dotsType: 'dots', cornerSquare: 'extra-rounded', cornerDot: 'dot', margin: 14 }),
  },
  {
    id: 'business',
    name: 'Business',
    builtin: true,
    style: s({ fg: '#1B2A41', bg: '#FFFFFF', dotsType: 'square', cornerSquare: 'square', cornerDot: 'square', margin: 8 }),
  },
  {
    id: 'elegant',
    name: 'Elegant',
    builtin: true,
    style: s({
      fg: '#D6A84F',
      fg2: '#8E682A',
      gradient: true,
      gradientType: 'linear',
      gradientRotation: 35,
      bg: '#FFFDF7',
      dotsType: 'extra-rounded',
      cornerSquare: 'extra-rounded',
      cornerDot: 'dot',
      margin: 12,
    }),
  },
  {
    id: 'wifi-card',
    name: 'Wi-Fi Card',
    builtin: true,
    style: s({ fg: '#F2D18A', bg: '#161512', dotsType: 'dots', cornerSquare: 'dot', cornerDot: 'dot', margin: 14 }),
  },
  {
    id: 'product-label',
    name: 'Product Label',
    builtin: true,
    style: s({ fg: '#101010', bg: '#FFFFFF', dotsType: 'square', cornerSquare: 'square', cornerDot: 'square', margin: 4 }),
  },
  {
    id: 'social-media',
    name: 'Social Media',
    builtin: true,
    style: s({
      fg: '#F2D18A',
      fg2: '#D6A84F',
      gradient: true,
      gradientType: 'radial',
      bg: '#121214',
      dotsType: 'rounded',
      cornerSquare: 'extra-rounded',
      cornerDot: 'dot',
      margin: 12,
    }),
  },
  {
    id: 'contact-card',
    name: 'Contact Card',
    builtin: true,
    style: s({ fg: '#24303F', bg: '#F7F4EE', dotsType: 'classy', cornerSquare: 'extra-rounded', cornerDot: 'square', margin: 12 }),
  },
  {
    id: 'modern-monochrome',
    name: 'Modern Monochrome',
    builtin: true,
    style: s({ fg: '#3A3A3C', bg: '#EDEDEA', dotsType: 'classy-rounded', cornerSquare: 'dot', cornerDot: 'dot', margin: 12 }),
  },
];

export function cloneStyle(style: StyleConfig): StyleConfig {
  return { ...style };
}
