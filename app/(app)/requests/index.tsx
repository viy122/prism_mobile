import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { MOCK_PURCHASE_REQUESTS, formatCurrency, formatDate } from '@/src/data/mockData';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, STATUS_COLORS, STATUS_LABELS, STATUS_BG, FONTS } from '@/src/theme';
import type { PRStatus } from '@/src/types';

const STATUS_FILTERS: { label: string; value: PRStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
  { label: 'Delayed', value: 'delayed' },
];

const STATUS_ICONS: Record<string, any> = {
  draft: 'create-outline',
  pending: 'time-outline',
  in_progress: 'sync-outline',
  completed: 'checkmark-circle-outline',
  delayed: 'warning-outline',
};

export default function RequestsListScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [filter, setFilter] = useState<PRStatus | 'all'>('all');
  const [search, setSearch] = useState('');

  let requests = [...MOCK_PURCHASE_REQUESTS];

  if (user?.role === 'Office Head / Dean') {
    requests = requests.filter((r) => r.office_id === 1);
  }

  if (filter !== 'all') {
    requests = requests.filter((r) => r.status === filter);
  }

  if (search.trim()) {
    const q = search.toLowerCase();
    requests = requests.filter(
      (r) =>
        r.number.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.office_code.toLowerCase().includes(q)
    );
  }

  const totalAmount = requests.reduce((s, r) => s + r.total_amount, 0);

  return (
    <View style={styles.screen}>
      <AppHeader title="Purchase Requests" />
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search purchase requests..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContainer}
      >
        {STATUS_FILTERS.map((f) => (
          <TouchableOpacity
            key={f.value}
            style={[styles.filterChip, filter === f.value && styles.filterChipActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.filterChipText, filter === f.value && styles.filterChipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.summaryRow}>
        <Text style={styles.countText}>{requests.length} request{requests.length !== 1 ? 's' : ''}</Text>
        <Text style={styles.totalText}>Total: {formatCurrency(totalAmount)}</Text>
      </View>

      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {requests.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No purchase requests found</Text>
          </View>
        ) : (
          requests.map((pr) => {
            const latestUpdate = pr.status_updates[pr.status_updates.length - 1];
            return (
              <TouchableOpacity
                key={pr.id}
                style={[styles.card, { borderLeftColor: STATUS_COLORS[pr.status] ?? COLORS.border }]}
                onPress={() => router.push(`/requests/${pr.id}`)}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={[styles.statusIcon, { backgroundColor: STATUS_BG[pr.status] ?? '#F0F0F0' }]}>
                      <Ionicons
                        name={STATUS_ICONS[pr.status] ?? 'receipt-outline'}
                        size={16}
                        color={STATUS_COLORS[pr.status] ?? COLORS.textMuted}
                      />
                    </View>
                    <Text style={styles.prNumber}>{pr.number}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: STATUS_BG[pr.status] ?? '#F0F0F0' }]}>
                    <Text style={[styles.badgeText, { color: STATUS_COLORS[pr.status] ?? '#666' }]}>
                      {STATUS_LABELS[pr.status] ?? pr.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.prTitle} numberOfLines={2}>{pr.title}</Text>

                <View style={styles.prMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons name="business-outline" size={12} color={COLORS.textMuted} />
                    <Text style={styles.metaText}>{pr.office_code}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="calendar-outline" size={12} color={COLORS.textMuted} />
                    <Text style={styles.metaText}>FY{pr.fiscal_year}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="list-outline" size={12} color={COLORS.textMuted} />
                    <Text style={styles.metaText}>{pr.items.length} item{pr.items.length !== 1 ? 's' : ''}</Text>
                  </View>
                </View>

                <View style={styles.prFooter}>
                  <View>
                    <Text style={styles.amountLabel}>Total Amount</Text>
                    <Text style={styles.amountValue}>{formatCurrency(pr.total_amount)}</Text>
                  </View>
                  {pr.submitted_at && (
                    <Text style={styles.dateText}>Submitted {formatDate(pr.submitted_at)}</Text>
                  )}
                </View>

                {latestUpdate && (
                  <View style={styles.latestUpdate}>
                    <Ionicons name="chatbubble-ellipses-outline" size={12} color={COLORS.textMuted} />
                    <Text style={styles.latestUpdateText} numberOfLines={1}>{latestUpdate.remarks}</Text>
                  </View>
                )}

                {pr.status === 'delayed' && pr.remarks && (
                  <View style={styles.delayedBanner}>
                    <Ionicons name="warning-outline" size={12} color={COLORS.danger} />
                    <Text style={styles.delayedText} numberOfLines={1}>{pr.remarks}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        )}
        <View style={{ height: SPACING.xl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    margin: SPACING.md,
    marginBottom: SPACING.sm,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: { flex: 1, height: 42, fontSize: FONT_SIZE.md, fontFamily: FONTS.regular, color: COLORS.text },
  filterScroll: { maxHeight: 44 },
  filterContainer: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  filterChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipText: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, fontFamily: FONTS.semibold },
  filterChipTextActive: { color: COLORS.white },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  countText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  totalText: { fontSize: FONT_SIZE.xs, color: COLORS.primary, fontFamily: FONTS.bold },
  list: { flex: 1 },
  card: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    ...SHADOW.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  cardHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  statusIcon: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prNumber: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted, letterSpacing: 0.3 },
  badge: { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  badgeText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold },
  prTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
    lineHeight: 20,
  },
  prMeta: { flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.sm },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary },
  prFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  amountLabel: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  amountValue: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.primary },
  dateText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  latestUpdate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    padding: SPACING.xs,
  },
  latestUpdateText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary, flex: 1 },
  delayedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.sm,
    padding: SPACING.xs,
  },
  delayedText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.danger, flex: 1 },
  empty: { alignItems: 'center', paddingTop: 80, gap: SPACING.md },
  emptyText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.regular, color: COLORS.textMuted },
});
