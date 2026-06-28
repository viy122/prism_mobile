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
import { MOCK_PROPOSALS, formatCurrency, formatDate } from '@/src/data/mockData';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, STATUS_COLORS, STATUS_LABELS, STATUS_BG, FONTS } from '@/src/theme';
import type { ProposalStatus } from '@/src/types';

const STATUS_FILTERS: { label: string; value: ProposalStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Draft', value: 'draft' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'Endorsed', value: 'endorsed' },
  { label: 'Approved', value: 'approved' },
  { label: 'Returned', value: 'returned' },
];

export default function ProposalsListScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [filter, setFilter] = useState<ProposalStatus | 'all'>('all');
  const [search, setSearch] = useState('');

  let proposals = [...MOCK_PROPOSALS];

  // Role-based filtering
  if (user?.role === 'Office Head / Dean') {
    proposals = proposals.filter((p) => p.office_id === 1);
  } else if (user?.role === 'Finance Office') {
    proposals = proposals.filter((p) => ['submitted', 'endorsed', 'returned'].includes(p.status));
  } else if (user?.role === 'Chancellor') {
    proposals = proposals.filter((p) => ['endorsed', 'approved'].includes(p.status));
  }

  if (filter !== 'all') {
    proposals = proposals.filter((p) => p.status === filter);
  }

  if (search.trim()) {
    const q = search.toLowerCase();
    proposals = proposals.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.office.toLowerCase().includes(q)
    );
  }

  const getActionLabel = (status: string) => {
    if (user?.role === 'Finance Office' && status === 'submitted') return 'Review';
    if (user?.role === 'Chancellor' && status === 'endorsed') return 'Approve';
    if (user?.role === 'Office Head / Dean' && status === 'draft') return 'Submit';
    return 'View';
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Budget Proposals" />
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search proposals..."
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

      {/* Status filter chips */}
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

      {/* Count */}
      <Text style={styles.countText}>{proposals.length} proposal{proposals.length !== 1 ? 's' : ''}</Text>

      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {proposals.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="document-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No proposals found</Text>
          </View>
        ) : (
          proposals.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[styles.card, { borderLeftColor: STATUS_COLORS[p.status] ?? COLORS.border }]}
              onPress={() => router.push(`/proposals/${p.id}`)}
              activeOpacity={0.7}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <Text style={styles.cardCode}>{p.code}</Text>
                  <View style={[styles.badge, { backgroundColor: STATUS_BG[p.status] ?? '#F0F0F0' }]}>
                    <Text style={[styles.badgeText, { color: STATUS_COLORS[p.status] ?? '#666' }]}>
                      {STATUS_LABELS[p.status] ?? p.status}
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
              </View>

              <Text style={styles.cardTitle} numberOfLines={2}>{p.title}</Text>

              <View style={styles.cardMeta}>
                <View style={styles.metaItem}>
                  <Ionicons name="business-outline" size={13} color={COLORS.textMuted} />
                  <Text style={styles.metaText}>{p.office_code}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
                  <Text style={styles.metaText}>FY{p.fiscal_year}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="list-outline" size={13} color={COLORS.textMuted} />
                  <Text style={styles.metaText}>{p.items.length} items</Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <View>
                  <Text style={styles.amountLabel}>Estimated Cost</Text>
                  <Text style={styles.amountValue}>{formatCurrency(p.total_estimated_cost)}</Text>
                </View>
                {p.approved_budget > 0 && (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.amountLabel}>Approved Budget</Text>
                    <Text style={[styles.amountValue, { color: COLORS.success }]}>
                      {formatCurrency(p.approved_budget)}
                    </Text>
                  </View>
                )}
              </View>

              {p.submitted_at && (
                <Text style={styles.dateText}>
                  Submitted {formatDate(p.submitted_at)}
                </Text>
              )}

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => router.push(`/proposals/${p.id}`)}
                >
                  <Text style={styles.actionBtnText}>{getActionLabel(p.status)}</Text>
                  <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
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
  searchInput: {
    flex: 1,
    height: 42,
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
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
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    fontFamily: FONTS.semibold,
  },
  filterChipTextActive: {
    color: COLORS.white,
  },
  countText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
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
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  cardCode: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
    letterSpacing: 0.3,
  },
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
  },
  cardTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
    lineHeight: 20,
  },
  cardMeta: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  amountLabel: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
  },
  amountValue: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  dateText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  actionRow: {
    marginTop: SPACING.sm,
    alignItems: 'flex-end',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primaryFaded,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  actionBtnText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 80,
    gap: SPACING.md,
  },
  emptyText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
  },
});
