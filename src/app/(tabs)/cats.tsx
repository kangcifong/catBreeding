import React, { useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBadge } from '../../components/StatusBadge';
import { useCattery } from '../../context/CatteryContext';
import { getBreedByCode } from '../../data/breeds';
import { formatCatAge } from '../../engines/calendar';
import { CAT_STATUS_LABELS, theme } from '../../theme/theme';

type FilterMode = 'all' | 'sire' | 'dam' | 'kitten' | 'retired';

const FILTERS: { key: FilterMode; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'sire', label: '種公' },
  { key: 'dam', label: '種母' },
  { key: 'kitten', label: '幼貓' },
  { key: 'retired', label: '退休／其他' },
];

export default function CatsScreen() {
  const router = useRouter();
  const { db, today } = useCattery();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.cats.filter((cat) => {
      if (filter === 'sire' && !(cat.sex === 'male' && cat.status === 'active_breeding')) return false;
      if (filter === 'dam' && !(cat.sex === 'female' && cat.status === 'active_breeding')) return false;
      if (filter === 'kitten' && cat.status !== 'kitten') return false;
      if (filter === 'retired' && cat.status === 'active_breeding') return false;

      if (!q) return true;
      const breed = getBreedByCode(cat.breedCode);
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.emsCode.toLowerCase().includes(q) ||
        (cat.microchipNumber ?? '').toLowerCase().includes(q) ||
        (breed?.nameZh ?? '').toLowerCase().includes(q) ||
        (breed?.nameEn ?? '').toLowerCase().includes(q)
      );
    });
  }, [db.cats, filter, query]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topControls}>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={theme.colors.inkTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="搜尋名稱、EMS 碼、品種或晶片"
              placeholderTextColor={theme.colors.inkTertiary}
              value={query}
              onChangeText={setQuery}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={16} color={theme.colors.inkTertiary} />
              </Pressable>
            )}
          </View>
          <Pressable
            style={styles.addBtn}
            onPress={() => router.push('/cat/form')}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        <Text style={styles.countText}>共 {filtered.length} 隻貓咪</Text>
        {filtered.map((cat) => {
          const breed = getBreedByCode(cat.breedCode);
          const hasCarrier = cat.healthTests.some((t) => t.result === 'carrier');
          const hasAffected = cat.healthTests.some((t) => t.result === 'affected');
          const isTypeB = cat.bloodType.phenotype === 'B';

          return (
            <Pressable
              key={cat.id}
              style={styles.catCard}
              onPress={() => router.push(`/cat/${cat.id}`)}
            >
              <View style={[styles.avatar, { backgroundColor: cat.avatarColor }]}>
                <Text style={styles.avatarText}>{cat.name.slice(0, 1)}</Text>
              </View>

              <View style={styles.info}>
                <View style={styles.titleRow}>
                  <Text style={styles.name} numberOfLines={1}>
                    {cat.name}
                  </Text>
                  <StatusBadge
                    label={cat.sex === 'male' ? '♂ 公' : '♀ 母'}
                    tone={cat.sex === 'male' ? 'male' : 'female'}
                    compact
                  />
                </View>

                <Text style={styles.meta} numberOfLines={1}>
                  {cat.emsCode} · {breed?.nameZh ?? cat.breedCode} · {formatCatAge(cat.birthDate, today)}
                </Text>

                <View style={styles.badges}>
                  <StatusBadge
                    label={`血型 ${cat.bloodType.phenotype === 'unknown' ? '未檢' : cat.bloodType.phenotype}`}
                    tone={isTypeB ? 'warning' : cat.bloodType.phenotype === 'unknown' ? 'neutral' : 'safe'}
                    compact
                  />
                  {hasAffected ? (
                    <StatusBadge label="遺傳病陽性" tone="critical" compact />
                  ) : hasCarrier ? (
                    <StatusBadge label="隱性帶因" tone="info" compact />
                  ) : cat.healthTests.length > 0 ? (
                    <StatusBadge label="DNA 陰性" tone="safe" compact />
                  ) : (
                    <StatusBadge label="待補檢" tone="neutral" compact />
                  )}
                  <StatusBadge
                    label={CAT_STATUS_LABELS[cat.status] ?? cat.status}
                    tone={cat.status === 'active_breeding' ? 'primary' : 'neutral'}
                    compact
                  />
                  {cat.microchipRegistered && (
                    <Ionicons name="hardware-chip-outline" size={14} color={theme.colors.safe} />
                  )}
                </View>
              </View>

              <Ionicons name="chevron-forward" size={18} color={theme.colors.inkTertiary} />
            </Pressable>
          );
        })}

        {filtered.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>沒有符合條件的貓咪檔案</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topControls: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 10,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.ink,
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: theme.colors.inkSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  list: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 28,
    gap: 10,
  },
  countText: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    paddingLeft: 4,
  },
  catCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 13,
    gap: 12,
    ...theme.shadow.card,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.ink,
    flexShrink: 1,
  },
  meta: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  empty: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: theme.colors.inkTertiary,
    fontSize: 14,
  },
});
