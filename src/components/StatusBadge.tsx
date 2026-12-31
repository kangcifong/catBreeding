import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';

export type BadgeTone = 'safe' | 'info' | 'warning' | 'critical' | 'neutral' | 'male' | 'female' | 'primary';

const TONES: Record<BadgeTone, { bg: string; fg: string }> = {
  safe: { bg: theme.colors.safeTint, fg: theme.colors.safe },
  info: { bg: theme.colors.infoTint, fg: theme.colors.info },
  warning: { bg: theme.colors.warningTint, fg: theme.colors.warning },
  critical: { bg: theme.colors.criticalTint, fg: theme.colors.critical },
  neutral: { bg: '#EFECE6', fg: theme.colors.inkSecondary },
  male: { bg: theme.colors.maleTint, fg: theme.colors.male },
  female: { bg: theme.colors.femaleTint, fg: theme.colors.female },
  primary: { bg: theme.colors.primaryTint, fg: theme.colors.primary },
};

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  compact?: boolean;
}

export function StatusBadge({ label, tone = 'neutral', compact }: StatusBadgeProps) {
  const colors = TONES[tone];
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: colors.bg },
        compact ? styles.compact : styles.regular,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: colors.fg },
          compact ? styles.textCompact : styles.textRegular,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: theme.radius.pill,
    alignSelf: 'flex-start',
  },
  regular: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  compact: {
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  text: {
    fontWeight: '600',
  },
  textRegular: {
    fontSize: 12,
  },
  textCompact: {
    fontSize: 10.5,
  },
});
