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
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { API_BASE_URL } from '@/src/config/api';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  read_at: string | null;
  created_at: string;
}

const TYPE_CONFIG: Record<string, { icon: any; color: string; bg: string }> = {
  proposal_submitted: { icon: 'send-outline', color: COLORS.info, bg: COLORS.infoLight },
  proposal_endorsed:  { icon: 'checkmark-done-outline', color: COLORS.purple, bg: COLORS.purpleLight },
  proposal_approved:  { icon: 'checkmark-circle-outline', color: COLORS.success, bg: COLORS.successLight },
  proposal_returned:  { icon: 'return-up-back-outline', color: COLORS.danger, bg: COLORS.dangerLight },
  awaiting_signature: { icon: 'create-outline', color: COLORS.primary, bg: COLORS.primaryFaded },
  pr_uploaded:        { icon: 'receipt-outline', color: COLORS.info, bg: COLORS.infoLight },
  pr_status_updated:  { icon: 'sync-outline', color: COLORS.warning, bg: COLORS.warningLight },
  system:             { icon: 'settings-outline', color: COLORS.textMuted, bg: COLORS.borderLight },
};

function formatDateTime(iso: string): string {
  const d    = new Date(iso);
  const diff = Date.now() - d.getTime();
  const m    = Math.floor(diff / 60000);
  if (m < 1)  return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export default function NotificationsScreen() {
  const { token } = useAuth();

  const [items, setItems]           = useState<NotificationItem[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState<string | null>(null);

  const authHeaders = { Authorization: `Bearer ${token}`, Accept: 'application/json' };

  const fetchNotifs = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else           setLoading(true);
    setError(null);

    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 10000);

    try {
      const res  = await fetch(`${API_BASE_URL}/notifications`, { headers: authHeaders, signal: controller.signal });
      clearTimeout(timeout);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Failed to load');
      setItems(data.items ?? []);
    } catch (err) {
      clearTimeout(timeout);
      setError(
        err instanceof Error && err.name === 'AbortError'
          ? 'Request timed out.'
          : (err instanceof Error ? err.message : 'Could not load notifications'),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useFocusEffect(useCallback(() => { fetchNotifs(); }, [fetchNotifs]));

  const markRead = async (n: NotificationItem) => {
    if (n.read_at) return;
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
    try {
      await fetch(`${API_BASE_URL}/notifications/${n.id}/read`, { method: 'POST', headers: authHeaders });
    } catch {
      // optimistic update stays; server sync happens on next refresh
    }
  };

  const markAllRead = async () => {
    const now = new Date().toISOString();
    setItems((prev) => prev.map((x) => ({ ...x, read_at: x.read_at ?? now })));
    try {
      await fetch(`${API_BASE_URL}/notifications/read-all`, { method: 'POST', headers: authHeaders });
    } catch {}
  };

  const unreadCount = items.filter((n) => !n.read_at).length;

  return (
    <View style={styles.screen}>
      <AppHeader title="Notifications" subtitle={unreadCount > 0 ? `${unreadCount} unread` : undefined} />

      {unreadCount > 0 && (
        <View style={styles.actionBar}>
          <TouchableOpacity style={styles.markAllBtn} onPress={markAllRead} activeOpacity={0.7}>
            <Ionicons name="checkmark-done-outline" size={15} color={COLORS.primary} />
            <Text style={styles.markAllText}>Mark all as read</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.danger} />
          <Text style={styles.errorTitle}>Could not load</Text>
          <Text style={styles.errorMsg}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchNotifs()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchNotifs(true)} tintColor={COLORS.primary} />}
        >
          {items.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={56} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No notifications</Text>
              <Text style={styles.emptySubtitle}>You're all caught up!</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {items.map((n) => {
                const config = TYPE_CONFIG[n.type] ?? TYPE_CONFIG.system;
                const read   = !!n.read_at;
                return (
                  <TouchableOpacity
                    key={n.id}
                    style={[styles.notifCard, read && styles.notifCardRead]}
                    onPress={() => markRead(n)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.iconContainer, { backgroundColor: config.bg }]}>
                      <Ionicons name={config.icon} size={20} color={config.color} />
                    </View>
                    <View style={styles.notifContent}>
                      <View style={styles.notifHeader}>
                        <Text style={[styles.notifTitle, read && styles.notifTitleRead]}>
                          {n.title}
                        </Text>
                        {!read && <View style={styles.unreadDot} />}
                      </View>
                      <Text style={styles.notifMessage} numberOfLines={3}>{n.message}</Text>
                      <Text style={styles.notifTime}>{formatDateTime(n.created_at)}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          <View style={{ height: SPACING.xxl }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },

  errorTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, marginTop: SPACING.md, textAlign: 'center' },
  errorMsg:   { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.xs },
  retryBtn:   { marginTop: SPACING.md, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm },
  retryText:  { color: '#fff', fontFamily: FONTS.bold, fontSize: FONT_SIZE.sm },

  actionBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  markAllText: { fontSize: FONT_SIZE.sm, color: COLORS.primary, fontFamily: FONTS.bold },

  scroll: { flex: 1 },
  list: { padding: SPACING.md, gap: SPACING.sm },

  notifCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    gap: SPACING.md,
    ...SHADOW.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  notifCardRead: {
    opacity: 0.75,
    borderLeftColor: COLORS.border,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  notifContent: { flex: 1 },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 3,
    gap: SPACING.xs,
  },
  notifTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    flex: 1,
  },
  notifTitleRead: { fontFamily: FONTS.semibold, color: COLORS.textSecondary },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginTop: 4,
    flexShrink: 0,
  },
  notifMessage: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: SPACING.xs,
  },
  notifTime: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },

  empty: {
    alignItems: 'center',
    paddingTop: 100,
    gap: SPACING.sm,
  },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.textSecondary },
  emptySubtitle: { fontSize: FONT_SIZE.md, fontFamily: FONTS.regular, color: COLORS.textMuted },
});
