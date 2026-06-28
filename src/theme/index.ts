// PRISM brand colors — derived from the web app (resources/css & blade views)
export const COLORS = {
  // Crimson brand
  primary: '#8B1A1C',
  primaryDark: '#5C1011',
  primaryMid: '#7A1113',
  primaryLight: '#C0393B',
  primaryFaded: '#F5EEEE',
  primaryBorder: 'rgba(139,26,28,0.15)',

  // Gold accent
  gold: '#C9A84C',
  goldDark: '#B89B5E',
  goldLight: '#F5EDD4',

  // Page backgrounds
  background: '#F5EEEE',
  backgroundAlt: '#F0E9E9',

  // Surface
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',

  // Text
  text: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  textDisabled: '#94A3B8',

  // Borders
  border: '#E2E8F0',
  borderLight: '#F1F5F9',

  // Semantic — matching web app status badge colors
  success: '#16A34A',
  successLight: '#F0FDF4',
  successText: '#15803D',

  warning: '#D97706',
  warningLight: '#FFFBEB',
  warningText: '#B45309',

  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  dangerText: '#B91C1C',

  info: '#2563EB',
  infoLight: '#EFF6FF',
  infoText: '#1D4ED8',

  purple: '#7C3AED',
  purpleLight: '#F5F3FF',
  purpleText: '#6D28D9',

  amber: '#D97706',
  amberLight: '#FFFBEB',

  white: '#FFFFFF',
  black: '#000000',
};

export const STATUS_COLORS: Record<string, string> = {
  draft: '#475569',
  submitted: '#2563EB',
  endorsed: '#7C3AED',
  approved: '#16A34A',
  returned: '#DC2626',
  pending: '#D97706',
  in_progress: '#2563EB',
  completed: '#16A34A',
  delayed: '#DC2626',
  for_review: '#2563EB',
  on_track: '#16A34A',
  at_risk: '#D97706',
  critical: '#DC2626',
};

export const STATUS_BG: Record<string, string> = {
  draft: '#F1F5F9',
  submitted: '#EFF6FF',
  endorsed: '#F5F3FF',
  approved: '#F0FDF4',
  returned: '#FEF2F2',
  pending: '#FFFBEB',
  in_progress: '#EFF6FF',
  completed: '#F0FDF4',
  delayed: '#FEF2F2',
  for_review: '#EFF6FF',
  on_track: '#F0FDF4',
  at_risk: '#FFFBEB',
  critical: '#FEF2F2',
};

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  endorsed: 'Endorsed',
  approved: 'Approved',
  returned: 'Returned',
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  delayed: 'Delayed',
  for_review: 'For Review',
  on_track: 'On Track',
  at_risk: 'At Risk',
  critical: 'Critical',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const FONT_SIZE = {
  xs: 11,
  sm: 12,
  md: 14,
  base: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 28,
};

export const FONTS = {
  regular:   'Inter_400Regular',
  medium:    'Inter_500Medium',
  semibold:  'Inter_600SemiBold',
  bold:      'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  black:     'Inter_900Black',
};

export const SHADOW = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  lg: {
    shadowColor: '#681012',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 8,
  },
};
