import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { API_BASE_URL } from '@/src/config/api';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';

// ── Types ─────────────────────────────────────────────────────────────────────

interface TrackItem {
  docType: string;
  id: number;
  number: string;
  title: string;
  office: string;
  signatory_stage: string;
  stage_label: string;
  total_amount: number;
  last_activity: string | null;
  last_actor: string | null;
}

// ── Stage colours ─────────────────────────────────────────────────────────────

const STAGE_COLOR: Record<string, string> = {
  draft:              '#64748B',
  at_end_user:        '#D97706',
  at_vice_chancellor: '#2563EB',
  at_third_sign:      '#7C3AED',
  at_fourth_sign:     '#7C3AED',
  at_chancellor:      '#4338CA',
  fully_signed:       '#16A34A',
  // AOC stages
  at_bac_member:      '#0891B2',
  at_bac_vice_chair:  '#0891B2',
  at_bac_chair:       '#0891B2',
  at_vc_countersign:  '#2563EB',
  at_audit:           '#64748B',
  // PO stages
  at_budget_ors:      '#D97706',
  at_accounting:      '#7C3AED',
  at_vc_review:       '#2563EB',
  at_supplier:        '#EA580C',
};

const STAGE_BG: Record<string, string> = {
  draft:              '#F1F5F9',
  at_end_user:        '#FFFBEB',
  at_vice_chancellor: '#EFF6FF',
  at_third_sign:      '#F5F3FF',
  at_fourth_sign:     '#F5F3FF',
  at_chancellor:      '#EEF2FF',
  fully_signed:       '#F0FDF4',
  // AOC stages
  at_bac_member:      '#ECFEFF',
  at_bac_vice_chair:  '#ECFEFF',
  at_bac_chair:       '#ECFEFF',
  at_vc_countersign:  '#EFF6FF',
  at_audit:           '#F1F5F9',
  // PO stages
  at_budget_ors:      '#FFFBEB',
  at_accounting:      '#F5F3FF',
  at_vc_review:       '#EFF6FF',
  at_supplier:        '#FFF7ED',
};

function stageColor(stage: string) { return STAGE_COLOR[stage] ?? '#64748B'; }
function stageBg(stage: string)    { return STAGE_BG[stage]    ?? '#F1F5F9'; }

function relativeTime(iso: string | null): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

function fmt(n: number) {
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StageBadge({ stage, label }: { stage: string; label: string }) {
  return (
    <View style={[styles.stageBadge, { backgroundColor: stageBg(stage) }]}>
      <View style={[styles.stageDot, { backgroundColor: stageColor(stage) }]} />
      <Text style={[styles.stageBadgeText, { color: stageColor(stage) }]}>{label}</Text>
    </View>
  );
}

function DocCard({ item, onPress }: { item: TrackItem; onPress: () => void }) {
  const color = stageColor(item.signatory_stage);
  return (
    <TouchableOpacity style={[styles.card, { borderLeftColor: color }]} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.cardTop}>
        <View style={styles.cardInfo}>
          <Text style={styles.cardNumber}>{item.number}</Text>
          <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
          <View style={styles.cardMeta}>
            <Ionicons name="business-outline" size={11} color={COLORS.textMuted} />
            <Text style={styles.cardMetaText}>{item.office}</Text>
          </View>
        </View>
        <View style={styles.cardRight}>
          <Text style={[styles.cardAmount, { color }]}>{fmt(item.total_amount)}</Text>
          <Ionicons name="chevron-forward-outline" size={16} color={COLORS.textMuted} />
        </View>
      </View>
      <View style={styles.cardBottom}>
        <StageBadge stage={item.signatory_stage} label={item.stage_label} />
        <View style={styles.cardActivity}>
          {!!item.last_actor && (
            <Text style={styles.cardActor} numberOfLines={1}>{item.last_actor}</Text>
          )}
          <Text style={styles.cardTime}>{relativeTime(item.last_activity)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyBox}>
      <Ionicons name="pulse-outline" size={48} color={COLORS.primaryLight} />
      <Text style={styles.emptyTitle}>No documents yet</Text>
      <Text style={styles.emptyMsg}>Documents you create or sign will appear here.</Text>
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function TrackScreen() {
  const { token } = useAuth();
  const router    = useRouter();

  const [items, setItems]       = useState<TrackItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const fetchDocs = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else           setLoading(true);
    setError(null);

    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 10000);

    try {
      const res  = await fetch(`${API_BASE_URL}/my-documents`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal:  controller.signal,
      });
      clearTimeout(timeout);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Failed to load');
      setItems(data.items ?? []);
    } catch (err) {
      clearTimeout(timeout);
      setError(
        err instanceof Error && err.name === 'AbortError'
          ? 'Request timed out.'
          : (err instanceof Error ? err.message : 'Could not load documents'),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { fetchDocs(); }, [fetchDocs]));

  const openDoc = (item: TrackItem) => {
    router.push({
      pathname: '/(app)/signatures/document',
      params: { docType: item.docType, id: String(item.id) },
    });
  };

  const inProgress = items.filter((i) => i.signatory_stage !== 'fully_signed').length;
  const done       = items.filter((i) => i.signatory_stage === 'fully_signed').length;

  return (
    <View style={styles.screen}>
      <AppHeader title="My Documents" subtitle="Procurement tracker" />

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading documents…</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.danger} />
          <Text style={styles.errorTitle}>Could not load</Text>
          <Text style={styles.errorMsg}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchDocs()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchDocs(true)} tintColor={COLORS.primary} />}
        >
          {/* Summary pills */}
          {items.length > 0 && (
            <View style={styles.summaryRow}>
              <View style={[styles.summaryPill, { backgroundColor: COLORS.warningLight }]}>
                <Text style={[styles.summaryNum, { color: COLORS.warning }]}>{inProgress}</Text>
                <Text style={[styles.summaryLabel, { color: COLORS.warning }]}>In Progress</Text>
              </View>
              <View style={[styles.summaryPill, { backgroundColor: COLORS.successLight }]}>
                <Text style={[styles.summaryNum, { color: COLORS.success }]}>{done}</Text>
                <Text style={[styles.summaryLabel, { color: COLORS.success }]}>Completed</Text>
              </View>
              <View style={[styles.summaryPill, { backgroundColor: COLORS.primaryFaded }]}>
                <Text style={[styles.summaryNum, { color: COLORS.primary }]}>{items.length}</Text>
                <Text style={[styles.summaryLabel, { color: COLORS.primary }]}>Total</Text>
              </View>
            </View>
          )}

          {items.length === 0 ? (
            <EmptyState />
          ) : (
            items.map((item) => (
              <DocCard key={`${item.docType}-${item.id}`} item={item} onPress={() => openDoc(item)} />
            ))
          )}

          <View style={{ height: SPACING.xl }} />
        </ScrollView>
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: COLORS.background },
  scroll:      { flex: 1 },
  content:     { padding: SPACING.md },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  loadingText: { marginTop: SPACING.md, color: COLORS.textMuted, fontFamily: FONTS.regular, fontSize: FONT_SIZE.sm },
  errorTitle:  { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, marginTop: SPACING.md, textAlign: 'center' },
  errorMsg:    { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.xs },
  retryBtn:    { marginTop: SPACING.md, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm },
  retryText:   { color: '#fff', fontFamily: FONTS.bold, fontSize: FONT_SIZE.sm },

  summaryRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  summaryPill: {
    flex: 1, borderRadius: RADIUS.md, padding: SPACING.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  summaryNum:   { fontSize: FONT_SIZE.xl, fontFamily: FONTS.bold },
  summaryLabel: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.semibold, marginTop: 2 },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderLeftWidth: 4,
    ...SHADOW.sm,
  },
  cardTop:    { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  cardInfo:   { flex: 1 },
  cardNumber: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 3 },
  cardTitle:  { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.text, lineHeight: 20, marginBottom: SPACING.xs },
  cardMeta:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardMetaText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  cardRight:  { alignItems: 'flex-end', gap: 4 },
  cardAmount: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardActivity: { alignItems: 'flex-end' },
  cardActor:  { fontSize: FONT_SIZE.xs, fontFamily: FONTS.semibold, color: COLORS.textSecondary, maxWidth: 140 },
  cardTime:   { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },

  stageBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: SPACING.sm, paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  stageDot:      { width: 6, height: 6, borderRadius: 3 },
  stageBadgeText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold },

  emptyBox:   { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, marginTop: SPACING.md },
  emptyMsg:   { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: SPACING.xs, textAlign: 'center' },
});
