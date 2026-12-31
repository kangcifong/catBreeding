import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { theme } from '../theme/theme';

interface SectionCardProps {
  title?: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
  children: React.ReactNode;
  style?: ViewStyle;
  noPadding?: boolean;
}

export function SectionCard({
  title,
  subtitle,
  rightElement,
  children,
  style,
  noPadding,
}: SectionCardProps) {
  return (
    <View style={[styles.wrapper, style]}>
      {(title || rightElement) && (
        <View style={styles.header}>
          <View style={styles.headerText}>
            {title ? <Text style={styles.title}>{title}</Text> : null}
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {rightElement}
        </View>
      )}
      <View style={[styles.card, noPadding ? styles.noPad : styles.pad]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: theme.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
    paddingHorizontal: 4,
    gap: 8,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.ink,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.card,
  },
  pad: {
    padding: theme.spacing.lg,
  },
  noPad: {
    overflow: 'hidden',
  },
});
