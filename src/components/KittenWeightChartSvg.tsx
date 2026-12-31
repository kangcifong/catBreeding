import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { calculateAgeInDays } from '../engines/calendar';
import type { KittenRecord } from '../types/models';
import { theme } from '../theme/theme';

interface KittenWeightChartSvgProps {
  birthDate: string;
  kittens: KittenRecord[];
}

const SERIES_COLORS = ['#C2654A', '#3B6E9C', '#267354', '#B86E14', '#7C5295', '#5E6673'];

export function KittenWeightChartSvg({ birthDate, kittens }: KittenWeightChartSvgProps) {
  const width = 330;
  const height = 210;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allPoints = kittens.flatMap((k) =>
    k.weights.map((w) => ({
      day: Math.max(0, calculateAgeInDays(birthDate, w.date)),
      grams: w.weightGrams,
    }))
  );

  if (allPoints.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>尚無幼貓體重紀錄</Text>
      </View>
    );
  }

  const maxDay = Math.max(14, ...allPoints.map((p) => p.day));
  const maxGrams = Math.max(200, Math.ceil(Math.max(...allPoints.map((p) => p.grams)) / 100) * 100);

  const xOf = (d: number) => padL + (d / maxDay) * plotW;
  const yOf = (g: number) => padT + plotH - (g / maxGrams) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxGrams * r));
  const xTicks = [0, Math.round(maxDay / 2), maxDay];

  return (
    <View>
      <View style={styles.svgWrap}>
        <Svg width="100%" viewBox={`0 0 ${width} ${height}`} height={height}>
          {yTicks.map((val) => {
            const y = yOf(val);
            return (
              <React.Fragment key={`yt-${val}`}>
                <Line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#EAE5DC"
                  strokeWidth={1}
                />
                <SvgText
                  x={padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fontSize={10}
                  fill={theme.colors.inkTertiary}
                >
                  {val}g
                </SvgText>
              </React.Fragment>
            );
          })}

          {xTicks.map((day) => {
            const x = xOf(day);
            return (
              <SvgText
                key={`xt-${day}`}
                x={x}
                y={height - 10}
                textAnchor="middle"
                fontSize={10}
                fill={theme.colors.inkTertiary}
              >
                {day}天
              </SvgText>
            );
          })}

          {kittens.map((k, idx) => {
            const color = SERIES_COLORS[idx % SERIES_COLORS.length];
            const pts = k.weights
              .map((w) => ({
                day: Math.max(0, calculateAgeInDays(birthDate, w.date)),
                grams: w.weightGrams,
              }))
              .sort((a, b) => a.day - b.day);
            if (pts.length === 0) return null;
            const polyline = pts.map((p) => `${xOf(p.day)},${yOf(p.grams)}`).join(' ');
            return (
              <React.Fragment key={k.id}>
                <Polyline
                  points={polyline}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                />
                {pts.map((p, pi) => (
                  <Circle
                    key={`${k.id}-${pi}`}
                    cx={xOf(p.day)}
                    cy={yOf(p.grams)}
                    r={3.2}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth={1}
                  />
                ))}
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <View style={styles.legend}>
        {kittens.map((k, idx) => {
          const color = SERIES_COLORS[idx % SERIES_COLORS.length];
          const latest = k.weights[k.weights.length - 1];
          return (
            <View key={k.id} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={styles.legendText}>
                {k.name}
                {latest ? ` (${latest.weightGrams}g)` : ''}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  svgWrap: {
    width: '100%',
  },
  empty: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.inkTertiary,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    fontWeight: '500',
  },
});
