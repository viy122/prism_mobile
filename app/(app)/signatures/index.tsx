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

interface SignatureQueueItem {
  docType: 'pr' | 'aoc' | 'po';
  docLabel: string;
  id: number;
  number: string;
  office: string;
  title: string;
  stageKey: string;
  stageLabel: string;
  stageType: string;
  requiresThirdSignerChoice: boolean;
  waitingSince: string;
}

const DOC_COLORS: Record<string, string> = {
  pr:  '#3B82F6',
  aoc: '#8B5CF6',
  po:  '#F59E0B',
};

const DOC_ICONS: Record<string, any> = {
  pr:  'document-text-outline',
  aoc: 'layers-outline',
  po:  'receipt-outline',
};

export default function SignatureQueueScreen() {
  const { token } = useAuth();
  const router = useRouter();

  const [items, setItems]       = useState<SignatureQueueItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const fetchQueue = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch(`${API_BASE_URL}/my-signatures`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Failed to load queue');
      setItems(data.items ?? []);
    } catch (err) {
      clearTimeout(timeout);
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request timed out. Make sure the server is running.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not load signature queue');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { fetchQueue(); }, [fetchQueue]));

  const handleSign = (item: SignatureQueueItem) => {
    router.push({
      pathname: '/(app)/signatures/document',
      params: {
        docType:                   item.docType,
        id:                        String(item.id),
        requiresThirdSignerChoice: item.requiresThirdSignerChoice ? 'true' : 'false',
      },
    });
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <AppHeader title="For My Signature" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader title="For My Signature" />

      {error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>Could not load queue</Text>
          <Text style={styles.emptyMsg}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchQueue()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchQueue(true)} tintColor={COLORS.primary} />}
          contentContainerStyle={items.length === 0 ? styles.emptyContainer : styles.listContent}
        >
          {items.length === 0 ? (
            <View style={styles.center}>
              <View style={styles.emptyIcon}>
                <Ionicons name="checkmark-done-circle-outline" size={56} color={COLORS.success} />
              </View>
              <Text style={styles.emptyTitle}>All clear!</Text>
              <Text style={styles.emptyMsg}>No documents waiting for your signature.</Text>
            </View>
          ) : (
            <>
              <Text style={styles.countLabel}>{items.length} document{items.length !== 1 ? 's' : ''} awaiting signature</Text>
              {items.map((item, idx) => {
                const color = DOC_COLORS[item.docType] ?? COLORS.primary;
                return (
                  <TouchableOpacity
                    key={`${item.docType}-${item.id}-${idx}`}
                    style={[styles.card, { borderLeftColor: color }]}
                    onPress={() => handleSign(item)}
                    activeOpacity={0.78}
                  >
                    <View style={styles.cardTop}>
                      <View style={[styles.docBadge, { backgroundColor: color + '20' }]}>
                        <Ionicons name={DOC_ICONS[item.docType]} size={16} color={color} />
                        <Text style={[styles.docBadgeText, { color }]}>{item.docLabel}</Text>
                      </View>
                      <Text style={styles.waitingText}>{item.waitingSince}</Text>
                    </View>

                    <Text style={styles.docNumber}>{item.number}</Text>
                    <Text style={styles.docTitle} numberOfLines={2}>{item.title}</Text>

                    <View style={styles.cardFooter}>
                      <View style={styles.officeRow}>
                        <Ionicons name="business-outline" size={12} color={COLORS.textMuted} />
                        <Text style={styles.officeText}>{item.office}</Text>
                      </View>
                      <View style={styles.stageChip}>
                        <Ionicons name="pencil-outline" size={11} color={COLORS.primary} />
                        <Text style={styles.stageText}>{item.stageLabel}</Text>
                      </View>
                    </View>

                    {item.requiresThirdSignerChoice && (
                      <View style={styles.choiceNote}>
                        <Ionicons name="information-circle-outline" size={13} color={COLORS.warning} />
                        <Text style={styles.choiceNoteText}>You will choose who signs next</Text>
                      </View>
                    )}

                    <View style={styles.signBtn}>
                      <Ionicons name="create-outline" size={14} color={COLORS.white} />
                      <Text style={styles.signBtnText}>Sign Document</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
              <View style={{ height: 24 }} />
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:         { flex: 1, backgroundColor: COLORS.background },
  center:         { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  emptyContainer: { flex: 1 },
  listContent:    { padding: SPACING.md },

  emptyIcon:  { marginBottom: SPACING.md },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, marginBottom: SPACING.xs, textAlign: 'center' },
  emptyMsg:   { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
  retryBtn:   { marginTop: SPACING.md, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm, backgroundColor: COLORS.primary, borderRadius: RADIUS.md },
  retryText:  { color: COLORS.white, fontFamily: FONTS.bold, fontSize: FONT_SIZE.sm },

  countLabel: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.semibold,
    color: COLORS.textMuted,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: SPACING.sm,
  },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderLeftWidth: 4,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOW.sm,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  docBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  docBadgeText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold },
  waitingText:  { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },

  docNumber: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted, letterSpacing: 0.3, marginBottom: 2 },
  docTitle:  { fontSize: FONT_SIZE.md, fontFamily: FONTS.semibold, color: COLORS.text, lineHeight: 20, marginBottom: SPACING.sm },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  officeRow:  { flexDirection: 'row', alignItems: 'center', gap: 4 },
  officeText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  stageChip:  { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.primaryLight ?? '#EFF6FF', paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  stageText:  { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.primary },

  choiceNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF7ED',
    borderRadius: RADIUS.sm,
    padding: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  choiceNoteText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: '#92400E' },

  signBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: 8,
  },
  signBtnText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.white },
});
