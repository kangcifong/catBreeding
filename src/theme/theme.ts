export const theme = {
  colors: {
    background: '#F4F2EE',
    card: '#FFFFFF',
    cardMuted: '#FAF8F5',
    border: '#E6E2DA',
    primary: '#C2654A',
    primaryPressed: '#A95239',
    primaryTint: '#F9ECE7',
    ink: '#1C2128',
    inkSecondary: '#5E6673',
    inkTertiary: '#8C94A0',
    slate: '#3D5A80',
    slateTint: '#EBF0F6',
    male: '#3B6E9C',
    maleTint: '#EAF2F9',
    female: '#B45A76',
    femaleTint: '#F9EDF1',
    safe: '#267354',
    safeTint: '#E8F5EF',
    warning: '#B86E14',
    warningTint: '#FEF4E5',
    critical: '#C43636',
    criticalTint: '#FDECEC',
    info: '#3D5A80',
    infoTint: '#EBF0F6',
    white: '#FFFFFF',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    pill: 999,
  },
  shadow: {
    card: {
      shadowColor: '#1C2128',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 1,
    },
  },
} as const;

export const SEVERITY_STYLES = {
  safe: { bg: theme.colors.safeTint, fg: theme.colors.safe, label: '合規／安全' },
  info: { bg: theme.colors.infoTint, fg: theme.colors.info, label: '提醒' },
  warning: { bg: theme.colors.warningTint, fg: theme.colors.warning, label: '注意' },
  critical: { bg: theme.colors.criticalTint, fg: theme.colors.critical, label: '高危／禁止' },
} as const;

export const VERDICT_STYLES = {
  safe: { bg: theme.colors.safeTint, fg: theme.colors.safe, label: '建議配對 · 低風險' },
  caution: { bg: theme.colors.warningTint, fg: theme.colors.warning, label: '需謹慎評估' },
  high_risk: { bg: theme.colors.criticalTint, fg: theme.colors.critical, label: '高風險配對' },
  prohibited: { bg: theme.colors.criticalTint, fg: theme.colors.critical, label: '法規禁止／阻擋' },
} as const;

export const CAT_STATUS_LABELS: Record<string, string> = {
  active_breeding: '在役種貓',
  retired: '退休',
  kitten: '幼貓',
  neutered: '已絕育',
  transferred: '已移轉',
  deceased: '已離世',
};
