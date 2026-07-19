import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/AuthContext';
import AppHeader from '@/src/components/AppHeader';
import { API_BASE_URL } from '@/src/config/api';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';

// ── Types ─────────────────────────────────────────────────────────────────────

interface SigItem {
  id: number;
  docType: string;
  number: string;
  title: string;
  office: string;
  stage_label: string;
}

interface TrackItem {
  docType: string;
  id: number;
  number: string;
  title: string;
  office: string;
  signatory_stage: string;
  stage_label: string;
  last_activity: string | null;
  last_actor: string | null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const STAGE_COLOR: Record<string, string> = {
  draft:              '#64748B',
  at_end_user:        '#D97706',
  at_vice_chancellor: '#2563EB',
  at_third_sign:      '#7C3AED',
  at_fourth_sign:     '#7C3AED',
  at_chancellor:      '#4338CA',
  fully_signed:       '#16A34A',
};

function stageColor(stage: string) { return STAGE_COLOR[stage] ?? '#64748B'; }

function relativeTime(iso: string | null): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 30 ? `${d}d ago` : new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

function roleLabel(role: string | undefined): string {
  if (!role) return '';
  return role;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function KpiCard({ label, value, icon, color, bg, onPress }: {
  label: string; value: string | number; icon: any; color: string; bg: string; onPress?: () => void;
}) {
  return (
    <TouchableOpacity style={[styles.kpiCard, { borderLeftColor: color }]} onPress={onPress} activeOpacity={onPress ? 0.75 : 1}>
      <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.kpiText}>
        <Text style={styles.kpiValue}>{value}</Text>
        <Text style={styles.kpiLabel}>{label}</Text>
      </View>
      {onPress && <Ionicons name="chevron-forward-outline" size={14} color={color} style={{ marginLeft: 'auto' }} />}
    </TouchableOpacity>
  );
}

function SectionHeader({ title, onPress }: { title: string; onPress?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <View style={styles.sectionAccent} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {onPress && (
        <TouchableOpacity onPress={onPress}>
          <Text style={styles.seeAll}>See All</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function PendingSignCard({ item, onPress }: { item: SigItem; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.sigCard} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.sigCardLeft}>
        <Ionicons name="create-outline" size={20} color={COLORS.primary} />
      </View>
      <View style={styles.sigCardBody}>
        <Text style={styles.sigCardNumber}>{item.number}</Text>
        <Text style={styles.sigCardTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.sigCardMeta}>{item.office} · {item.stage_label}</Text>
      </View>
      <Ionicons name="chevron-forward-outline" size={16} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
}

function RecentDocCard({ item, onPress }: { item: TrackItem; onPress: () => void }) {
  const color = stageColor(item.signatory_stage);
  return (
    <TouchableOpacity style={[styles.recentCard, { borderLeftColor: color }]} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.recentCardTop}>
        <Text style={styles.recentCardNumber}>{item.number}</Text>
        <View style={[styles.recentStageDot, { backgroundColor: color }]} />
      </View>
      <Text style={styles.recentCardTitle} numberOfLines={1}>{item.title}</Text>
      <View style={styles.recentCardBottom}>
        <Text style={[styles.recentStageText, { color }]}>{item.stage_label}</Text>
        <Text style={styles.recentCardTime}>{relativeTime(item.last_activity)}</Text>
      </View>
    </TouchableOpacity>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { user, token, logout } = useAuth();
  const router = useRouter();

  const [sigItems, setSigItems]   = useState<SigItem[]>([]);
  const [docItems, setDocItems]   = useState<TrackItem[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else           setLoading(true);

    const headers = { Authorization: `Bearer ${token ?? ''}`, Accept: 'application/json' };

    try {
      const [sigRes, docRes] = await Promise.all([
        fetch(`${API_BASE_URL}/my-signatures`, { headers }),
        fetch(`${API_BASE_URL}/my-documents`,  { headers }),
      ]);
      const [sigData, docData] = await Promise.all([sigRes.json(), docRes.json()]);
      if (sigRes.ok) setSigItems(sigData.items ?? []);
      if (docRes.ok) setDocItems(docData.items ?? []);
    } catch {
      // silently ignore — stale data stays visible
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { fetchAll(); }, [fetchAll]));

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => { logout(); router.replace('/login'); } },
    ]);
  };

  const inProgress = docItems.filter((i) => i.signatory_stage !== 'fully_signed').length;
  const done       = docItems.filter((i) => i.signatory_stage === 'fully_signed').length;
  const recent     = docItems.slice(0, 4);

  const isSignatory = ['Office Head / Dean', 'Vice Chancellor', 'Accounting Office', 'Chancellor', 'BAC'].includes(user?.role ?? '');

  return (
    <View style={styles.screen}>
      <AppHeader
        title="PRISM"
        subtitle="Procurement System"
        rightIcon={{ name: 'log-out-outline', onPress: handleLogout }}
      />

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchAll(true)} tintColor={COLORS.primary} />}
      >
        {/* Greeting */}
        <View style={styles.greetingCard}>
          <View style={styles.greetingTop}>
            <View style={styles.greetingAvatar}>
              <Text style={styles.greetingAvatarText}>{(user?.name ?? 'U')[0].toUpperCase()}</Text>
            </View>
            <View style={styles.greetingText}>
              <Text style={styles.greetingHello}>Hello, {user?.name?.split(' ')[0] ?? 'there'}!</Text>
              <Text style={styles.greetingRole}>{roleLabel(user?.role)}</Text>
            </View>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={COLORS.primary} />
          </View>
        ) : (
          <>
            {/* KPI grid */}
            <View style={styles.kpiGrid}>
              {isSignatory && (
                <KpiCard
                  label="Pending Signatures"
                  value={sigItems.length}
                  icon="create-outline"
                  color={sigItems.length > 0 ? COLORS.danger : COLORS.success}
                  bg={sigItems.length > 0 ? COLORS.dangerLight : COLORS.successLight}
                  onPress={() => router.push('/(app)/signatures')}
                />
              )}
              <KpiCard
                label="In Progress"
                value={inProgress}
                icon="sync-outline"
                color={COLORS.warning}
                bg={COLORS.warningLight}
                onPress={() => router.push('/(app)/track' as Href)}
              />
              <KpiCard
                label="Completed"
                value={done}
                icon="checkmark-circle-outline"
                color={COLORS.success}
                bg={COLORS.successLight}
                onPress={() => router.push('/(app)/track' as Href)}
              />
            </View>

            {/* Pending signatures */}
            {isSignatory && sigItems.length > 0 && (
              <>
                <SectionHeader title="Awaiting Your Signature" onPress={() => router.push('/(app)/signatures')} />
                {sigItems.slice(0, 3).map((item) => (
                  <PendingSignCard
                    key={`${item.docType}-${item.id}`}
                    item={item}
                    onPress={() => router.push({
                      pathname: '/(app)/signatures/document',
                      params: { docType: item.docType, id: String(item.id) },
                    })}
                  />
                ))}
              </>
            )}

            {/* Recent documents */}
            {recent.length > 0 && (
              <>
                <SectionHeader title="Recent Documents" onPress={() => router.push('/(app)/track' as Href)} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recentScroll} contentContainerStyle={styles.recentContent}>
                  {recent.map((item) => (
                    <RecentDocCard
                      key={`${item.docType}-${item.id}`}
                      item={item}
                      onPress={() => router.push({
                        pathname: '/(app)/signatures/document',
                        params: { docType: item.docType, id: String(item.id) },
                      })}
                    />
                  ))}
                </ScrollView>
              </>
            )}

            {/* No activity yet */}
            {docItems.length === 0 && !isSignatory && (
              <View style={styles.emptyBox}>
                <Ionicons name="document-outline" size={48} color={COLORS.primaryLight} />
                <Text style={styles.emptyTitle}>No documents yet</Text>
                <Text style={styles.emptyMsg}>Documents you're involved with will appear here.</Text>
              </View>
            )}
          </>
        )}

        <View style={{ height: SPACING.xl }} />
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: COLORS.background },
  scroll:  { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },

  greetingCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOW.md,
  },
  greetingTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  greetingAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  greetingAvatarText: { fontSize: FONT_SIZE.xl, fontFamily: FONTS.bold, color: '#fff' },
  greetingText:  { flex: 1 },
  greetingHello: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: '#fff' },
  greetingRole:  { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  loadingBox: { paddingVertical: SPACING.xl, alignItems: 'center' },

  kpiGrid: { gap: SPACING.sm, marginBottom: SPACING.xs },
  kpiCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderLeftWidth: 4,
    ...SHADOW.sm,
  },
  kpiIcon: {
    width: 40, height: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  kpiText:  { flex: 1 },
  kpiValue: { fontSize: FONT_SIZE.xxl, fontFamily: FONTS.extrabold, color: COLORS.text },
  kpiLabel: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginTop: 2 },

  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: SPACING.md, marginBottom: SPACING.xs,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionAccent:   { width: 3, height: 16, backgroundColor: COLORS.primary, borderRadius: 2 },
  sectionTitle:    { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.text },
  seeAll:          { fontSize: FONT_SIZE.sm, color: COLORS.primary, fontFamily: FONTS.semibold },

  sigCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    ...SHADOW.sm,
  },
  sigCardLeft: {
    width: 40, height: 40, borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primaryFaded,
    alignItems: 'center', justifyContent: 'center',
  },
  sigCardBody:   { flex: 1 },
  sigCardNumber: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted, letterSpacing: 0.4 },
  sigCardTitle:  { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.text, marginTop: 2 },
  sigCardMeta:   { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: 2 },

  recentScroll:  { marginHorizontal: -SPACING.md },
  recentContent: { paddingHorizontal: SPACING.md, gap: SPACING.sm },
  recentCard: {
    width: 200,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    ...SHADOW.sm,
  },
  recentCardTop:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  recentCardNumber: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted, letterSpacing: 0.4 },
  recentStageDot:  { width: 8, height: 8, borderRadius: 4 },
  recentCardTitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text, lineHeight: 18, marginBottom: 8 },
  recentCardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recentStageText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.semibold, flex: 1 },
  recentCardTime:  { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },

  emptyBox:   { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, marginTop: SPACING.md },
  emptyMsg:   { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: SPACING.xs, textAlign: 'center' },
});
