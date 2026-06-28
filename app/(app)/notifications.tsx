import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { MOCK_NOTIFICATIONS, formatDateTime } from '@/src/data/mockData';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';
import type { Notification } from '@/src/types';

const TYPE_CONFIG: Record<string, { icon: any; color: string; bg: string }> = {
  proposal_submitted: { icon: 'send-outline', color: COLORS.info, bg: COLORS.infoLight },
  proposal_endorsed: { icon: 'checkmark-done-outline', color: COLORS.purple, bg: COLORS.purpleLight },
  proposal_approved: { icon: 'checkmark-circle-outline', color: COLORS.success, bg: COLORS.successLight },
  proposal_returned: { icon: 'return-up-back-outline', color: COLORS.danger, bg: COLORS.dangerLight },
  pr_updated: { icon: 'receipt-outline', color: COLORS.info, bg: COLORS.infoLight },
  pr_completed: { icon: 'bag-check-outline', color: COLORS.success, bg: COLORS.successLight },
  reminder: { icon: 'alarm-outline', color: COLORS.warning, bg: COLORS.warningLight },
  system: { icon: 'settings-outline', color: COLORS.textMuted, bg: COLORS.borderLight },
};

export default function NotificationsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [readIds, setReadIds] = useState<Set<number>>(new Set());

  if (!user) return null;

  const rawNotifications = MOCK_NOTIFICATIONS[user.id] ?? [];
  const notifications = [...rawNotifications].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const isRead = (n: Notification) => !!n.read_at || readIds.has(n.id);
  const unreadCount = notifications.filter((n) => !isRead(n)).length;

  const markAllRead = () => {
    setReadIds(new Set(notifications.map((n) => n.id)));
  };

  const handleTap = (n: Notification) => {
    setReadIds((prev) => new Set([...prev, n.id]));
  };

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

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {notifications.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={56} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No notifications</Text>
            <Text style={styles.emptySubtitle}>You're all caught up!</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {notifications.map((n) => {
              const config = TYPE_CONFIG[n.type] ?? TYPE_CONFIG.system;
              const read = isRead(n);
              return (
                <TouchableOpacity
                  key={n.id}
                  style={[styles.notifCard, read && styles.notifCardRead]}
                  onPress={() => handleTap(n)}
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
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
