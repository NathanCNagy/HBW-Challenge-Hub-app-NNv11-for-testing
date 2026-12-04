/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Leaf, Activity, Heart, Bot, LucideIcon } from 'lucide-react';
import { Category } from '../types';

export interface PillarThemeConfig {
  category: Category;
  shortLabel: string;
  icon: LucideIcon;
  accentHex: string;
  skyLightBg: string;
  skyLightOverlay: string;
  skyDarkOverlay: string;
  stageLightBorder: string;
  softBgLight: string;
  softBgDark: string;
  activeBorderLight: string;
  activeBorderDark: string;
}

export const PILLAR_THEMES: Record<Category, PillarThemeConfig> = {
  'Environment': {
    category: 'Environment',
    shortLabel: 'Environment',
    icon: Leaf,
    accentHex: '#10B981',
    skyLightBg: 'bg-gradient-to-b from-[#F5FBF8] via-[#EFF8F3] to-[#E5F3EC]',
    skyLightOverlay: 'from-emerald-500/8 via-teal-400/4 to-transparent',
    skyDarkOverlay: 'from-emerald-500/24 via-teal-900/15 to-transparent',
    stageLightBorder: 'border-[#D0EAD9]',
    softBgLight: 'bg-emerald-500/10',
    softBgDark: 'bg-emerald-500/15',
    activeBorderLight: 'border-emerald-500/50',
    activeBorderDark: 'border-emerald-500/50'
  },
  'Well-Being': {
    category: 'Well-Being',
    shortLabel: 'Well-Being',
    icon: Activity,
    accentHex: '#6366F1',
    skyLightBg: 'bg-gradient-to-b from-[#EEF2FF] via-[#E4EAFF] to-[#D7E0FE]',
    skyLightOverlay: 'from-indigo-500/18 via-sky-400/10 to-transparent',
    skyDarkOverlay: 'from-indigo-500/25 via-slate-900/15 to-transparent',
    stageLightBorder: 'border-[#C7D2FE]',
    softBgLight: 'bg-indigo-500/10',
    softBgDark: 'bg-indigo-500/15',
    activeBorderLight: 'border-indigo-500/50',
    activeBorderDark: 'border-indigo-500/50'
  },
  'Compassion': {
    category: 'Compassion',
    shortLabel: 'Kindness',
    icon: Heart,
    accentHex: '#F43F5E',
    skyLightBg: 'bg-gradient-to-b from-[#FFF1F3] via-[#FFE5EA] to-[#FFD6DF]',
    skyLightOverlay: 'from-rose-500/18 via-amber-400/10 to-transparent',
    skyDarkOverlay: 'from-rose-500/24 via-amber-900/12 to-transparent',
    stageLightBorder: 'border-[#FECDD3]',
    softBgLight: 'bg-rose-500/10',
    softBgDark: 'bg-rose-500/15',
    activeBorderLight: 'border-rose-500/50',
    activeBorderDark: 'border-rose-500/50'
  },
  'Responsible AI': {
    category: 'Responsible AI',
    shortLabel: 'Mindful AI',
    icon: Bot,
    accentHex: '#0891B2',
    skyLightBg: 'bg-gradient-to-b from-[#ECFEFF] via-[#DCF8FC] to-[#C8EFF6]',
    skyLightOverlay: 'from-cyan-500/18 via-sky-400/10 to-transparent',
    skyDarkOverlay: 'from-cyan-500/24 via-teal-950/15 to-transparent',
    stageLightBorder: 'border-[#A5F3FC]',
    softBgLight: 'bg-cyan-500/10',
    softBgDark: 'bg-cyan-500/15',
    activeBorderLight: 'border-cyan-500/50',
    activeBorderDark: 'border-cyan-500/50'
  }
};

export function getPillarTheme(category: Category): PillarThemeConfig {
  return PILLAR_THEMES[category] || PILLAR_THEMES['Environment'];
}
