import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';
import type { PedigreeNode } from '../engines/pedigree';
import { theme } from '../theme/theme';

interface PedigreeTreeSvgProps {
  root: PedigreeNode | null;
  onSelectCat?: (catId: string) => void;
}

const NODE_W = 148;
const NODE_H = 52;
const COL_GAP = 26;
const PADDING = 12;
const MAX_COLS = 4; // subject + parents + grandparents + great-grandparents
const CANVAS_W = PADDING * 2 + MAX_COLS * NODE_W + (MAX_COLS - 1) * COL_GAP;
const CANVAS_H = 490;

interface PositionedNode {
  node: PedigreeNode | null;
  col: number;
  x: number;
  yCenter: number;
  placeholderLabel?: string;
}

export function PedigreeTreeSvg({ root, onSelectCat }: PedigreeTreeSvgProps) {
  if (!root) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>尚無血統資料</Text>
      </View>
    );
  }

  const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const boxes: PositionedNode[] = [];

  function layout(
    node: PedigreeNode | null,
    col: number,
    yMin: number,
    yMax: number,
    placeholderLabel?: string
  ) {
    const x = PADDING + col * (NODE_W + COL_GAP);
    const yCenter = (yMin + yMax) / 2;
    boxes.push({ node, col, x, yCenter, placeholderLabel });

    if (col < MAX_COLS - 1) {
      const mid = (yMin + yMax) / 2;
      const nextX = PADDING + (col + 1) * (NODE_W + COL_GAP);
      const midX = x + NODE_W + COL_GAP / 2;

      const drawChildren = Boolean(node && (node.sire || node.dam || col < 2));
      if (drawChildren) {
        const sireY = (yMin + mid) / 2;
        const damY = (mid + yMax) / 2;

        // Horizontal stub out of current node
        lines.push({ x1: x + NODE_W, y1: yCenter, x2: midX, y2: yCenter });
        // Vertical connector
        lines.push({ x1: midX, y1: sireY, x2: midX, y2: damY });
        // Horizontal stubs into children
        lines.push({ x1: midX, y1: sireY, x2: nextX, y2: sireY });
        lines.push({ x1: midX, y1: damY, x2: nextX, y2: damY });

        layout(node?.sire ?? null, col + 1, yMin, mid, '父系未建檔');
        layout(node?.dam ?? null, col + 1, mid, yMax, '母系未建檔');
      }
    }
  }

  layout(root, 0, PADDING, CANVAS_H - PADDING);

  function truncate(s: string, maxLen: number): string {
    return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
  }

  return (
    <View>
      <Text style={styles.hint}>左右滑動檢視 4 代血統樹 · 點擊任一祖先可開啟檔案</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.scrollContent}>
        <Svg width={CANVAS_W} height={CANVAS_H}>
          {lines.map((l, idx) => (
            <Line
              key={`ln-${idx}`}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke="#CFC8BC"
              strokeWidth={1.5}
            />
          ))}

          {boxes.map((b, idx) => {
            const topY = b.yCenter - NODE_H / 2;
            if (!b.node) {
              return (
                <G key={`empty-${idx}`}>
                  <Rect
                    x={b.x}
                    y={topY}
                    width={NODE_W}
                    height={NODE_H}
                    rx={10}
                    fill="#FAF8F5"
                    stroke="#E1DBD1"
                    strokeDasharray="4,3"
                    strokeWidth={1}
                  />
                  <SvgText
                    x={b.x + NODE_W / 2}
                    y={b.yCenter + 4}
                    textAnchor="middle"
                    fontSize={11}
                    fill={theme.colors.inkTertiary}
                  >
                    {b.placeholderLabel ?? '未建檔'}
                  </SvgText>
                </G>
              );
            }

            const n = b.node;
            const accent = n.sex === 'male' ? theme.colors.male : theme.colors.female;
            const fillBg =
              b.col === 0
                ? theme.colors.primaryTint
                : n.sex === 'male'
                ? '#F4F8FC'
                : '#FCF5F7';
            const strokeColor = b.col === 0 ? theme.colors.primary : '#DCD5CA';

            return (
              <G
                key={`nd-${n.catId}-${idx}`}
                onPress={onSelectCat && b.col > 0 ? () => onSelectCat(n.catId) : undefined}
              >
                <Rect
                  x={b.x}
                  y={topY}
                  width={NODE_W}
                  height={NODE_H}
                  rx={10}
                  fill={fillBg}
                  stroke={strokeColor}
                  strokeWidth={b.col === 0 ? 1.8 : 1.1}
                />
                <Rect x={b.x} y={topY + 8} width={4} height={NODE_H - 16} rx={2} fill={accent} />
                <SvgText
                  x={b.x + 12}
                  y={topY + 22}
                  fontSize={12}
                  fontWeight="700"
                  fill={theme.colors.ink}
                >
                  {truncate(n.name, 11)}
                </SvgText>
                <SvgText
                  x={b.x + 12}
                  y={topY + 39}
                  fontSize={10.5}
                  fill={theme.colors.inkSecondary}
                >
                  {truncate(`${n.sex === 'male' ? '♂' : '♀'} ${n.emsCode}`, 17)}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingVertical: 4,
  },
  hint: {
    fontSize: 11.5,
    color: theme.colors.inkSecondary,
    marginBottom: 8,
  },
  empty: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.inkTertiary,
  },
});
