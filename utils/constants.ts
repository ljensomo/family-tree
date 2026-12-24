import { HighlightCategory } from '@/types/family';

export const AVATAR_PALETTE = [
  '#2563EB', // Royal Blue
  '#0D9488', // Teal
  '#7C3AED', // Violet
  '#DB2777', // Pink
  '#D97706', // Amber
  '#059669', // Emerald
  '#DC2626', // Crimson
  '#4F46E5', // Indigo
];

export const HIGHLIGHT_CATEGORY_META: Record<
  HighlightCategory,
  { label: string; color: string; bg: string; icon: string }
> = {
  birthday: {
    label: 'Birthday',
    color: '#D97706',
    bg: '#FEF3C7',
    icon: 'gift-outline',
  },
  anniversary: {
    label: 'Anniversary',
    color: '#DB2777',
    bg: '#FCE7F3',
    icon: 'heart-outline',
  },
  graduation: {
    label: 'Graduation',
    color: '#2563EB',
    bg: '#DBEAFE',
    icon: 'school-outline',
  },
  memorial: {
    label: 'Memorial',
    color: '#64748B',
    bg: '#F1F5F9',
    icon: 'flower-outline',
  },
  milestone: {
    label: 'Milestone',
    color: '#059669',
    bg: '#D1FAE5',
    icon: 'flag-outline',
  },
  memory: {
    label: 'Memory',
    color: '#7C3AED',
    bg: '#EDE9FE',
    icon: 'sparkles-outline',
  },
  other: {
    label: 'Other',
    color: '#475569',
    bg: '#E2E8F0',
    icon: 'bookmark-outline',
  },
};
