import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { MOCK_PURCHASE_REQUESTS, formatCurrency, formatDate, formatDateTime } from '@/src/data/mockData';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, STATUS_COLORS, STATUS_LABELS, STATUS_BG, FONTS } from '@/src/theme';
import type { PRStatus } from '@/src/types';

const NEXT_STATUSES: Partial<Record<PRStatus, { value: PRStatus; label: string; color: string; icon: any }[]>> = {
  pending: [
    { value: 'in_progress', label: 'Mark In Progress', color: COLORS.info, icon: 'sync-outline' },
  ],
  in_progress: [
    { value: 'completed', label: 'Mark Completed', color: COLORS.success, icon: 'checkmark-circle-outline' },
    { value: 'delayed', label: 'Mark as Delayed', color: COLORS.danger, icon: 'warning-outline' },
  ],
  delayed: [
    { value: 'in_progress', label: 'Resume Progress', color: COLORS.info, icon: 'sync-outline' },
    { value: 'completed', label: 'Mark Completed', color: COLORS.success, icon: 'checkmark-circle-outline' },
  ],
};

const STATUS_ICONS: Record<string, any> = {
  draft: 'create-outline',
  pending: 'time-outline',
  in_progress: 'sync-outline',
  completed: 'checkmark-circle-outline',
  delayed: 'warning-outline',
};

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const navigation = useNavigation();
  const router = useRouter();

  const [actionLoading, setActionLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<{ value: PRStatus; label: string; color: string } | null>(null);
  const [remarks, setRemarks] = useState('');

  const pr = MOCK_PURCHASE_REQUESTS.find((r) => r.id === Number(id));

  if (!pr) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color={COLORS.textMuted} />
        <Text style={styles.emptyText}>Purchase request not found</Text>
      </View>
    );
  }

  const isProcurement = user?.role === 'Procurement Office';
  const nextActions = isProcurement ? (NEXT_STATUSES[pr.status] ?? []) : [];

  const handleStatusUpdate = (action: { value: PRStatus; label: string; color: string }) => {
    setSelectedStatus(action);
    setRemarks('');
    setModalVisible(true);
  };

  const confirmUpdate = async () => {
    if (!selectedStatus) return;
    setModalVisible(false);
    setActionLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setActionLoading(false);
    Alert.alert('Status Updated', `PR status updated to "${STATUS_LABELS[selectedStatus.value]}".`, [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const completionRate = pr.items.length > 0
    ? (pr.status === 'completed' ? 100 : pr.status === 'in_progress' ? 60 : pr.status === 'delayed' ? 40 : 0)
    : 0;

  return (
    <View style={styles.screen}>
      <AppHeader title="PR Details" onBack={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Status Banner */}
        <View style={[styles.statusBanner, { borderLeftColor: STATUS_COLORS[pr.status] ?? COLORS.border }]}>
          <View style={styles.statusBannerTop}>
            <View style={[styles.statusIconLg, { backgroundColor: STATUS_BG[pr.status] ?? '#F0F0F0' }]}>
              <Ionicons
                name={STATUS_ICONS[pr.status] ?? 'receipt-outline'}
                size={24}
                color={STATUS_COLORS[pr.status] ?? COLORS.textMuted}
              />
            </View>
            <View style={styles.statusInfo}>
              <Text style={styles.prNumber}>{pr.number}</Text>
              <View style={[styles.badge, { backgroundColor: STATUS_BG[pr.status] ?? '#F0F0F0' }]}>
                <Text style={[styles.badgeText, { color: STATUS_COLORS[pr.status] ?? '#666' }]}>
                  {STATUS_LABELS[pr.status] ?? pr.status}
                </Text>
              </View>
            </View>
          </View>
          <Text style={styles.prTitle}>{pr.title}</Text>
          <Text style={styles.prDesc}>{pr.description}</Text>
        </View>

        {/* Progress bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Procurement Progress</Text>
            <Text style={styles.progressPct}>{completionRate}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, {
              width: `${completionRate}%` as any,
              backgroundColor: pr.status === 'completed' ? COLORS.success : pr.status === 'delayed' ? COLORS.danger : COLORS.info
            }]} />
          </View>
        </View>

        {/* Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Office</Text>
            <Text style={styles.infoValue}>{pr.office_code} — {pr.office}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Fiscal Year</Text>
            <Text style={styles.infoValue}>FY{pr.fiscal_year}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Total Amount</Text>
            <Text style={[styles.infoValue, { color: COLORS.primary, fontWeight: '700' }]}>
              {formatCurrency(pr.total_amount)}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Prepared By</Text>
            <Text style={styles.infoValue}>{pr.created_by}</Text>
          </View>
          {pr.submitted_at && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Submitted</Text>
              <Text style={styles.infoValue}>{formatDate(pr.submitted_at)}</Text>
            </View>
          )}
          {pr.approved_at && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Approved</Text>
              <Text style={styles.infoValue}>{formatDate(pr.approved_at)}</Text>
            </View>
          )}
        </View>

        {/* Delayed remarks */}
        {pr.status === 'delayed' && pr.remarks && (
          <View style={styles.remarksBox}>
            <View style={styles.remarksHeader}>
              <Ionicons name="warning-outline" size={16} color={COLORS.danger} />
              <Text style={styles.remarksTitle}>Delay Reason</Text>
            </View>
            <Text style={styles.remarksText}>{pr.remarks}</Text>
          </View>
        )}

        {/* Items */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Requested Items ({pr.items.length})</Text>
          <Text style={styles.sectionTotal}>{formatCurrency(pr.total_amount)}</Text>
        </View>

        {pr.items.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemDesc} numberOfLines={2}>{item.description}</Text>
            <View style={styles.itemFooter}>
              <Text style={styles.itemQty}>{item.quantity} {item.unit}</Text>
              <Text style={styles.itemUnitCost}>{formatCurrency(item.estimated_unit_cost)}/unit</Text>
              <Text style={styles.itemTotal}>{formatCurrency(item.estimated_total_cost)}</Text>
            </View>
          </View>
        ))}

        {/* Status Timeline */}
        <Text style={[styles.sectionTitle, { paddingHorizontal: SPACING.md, marginTop: SPACING.md, marginBottom: SPACING.sm }]}>
          Status Timeline
        </Text>
        <View style={styles.timeline}>
          {pr.status_updates.map((update, idx) => {
            const isLast = idx === pr.status_updates.length - 1;
            const color = STATUS_COLORS[update.status] ?? COLORS.textMuted;
            return (
              <View key={update.id} style={styles.timelineItem}>
                <View style={styles.timelineLine}>
                  <View style={[styles.timelineDot, { backgroundColor: color, borderColor: 'rgba(0,0,0,0.1)', borderWidth: 2 }]} />
                  {!isLast && <View style={styles.timelineConnector} />}
                </View>
                <View style={[styles.timelineContent, isLast && styles.timelineContentLast]}>
                  <View style={styles.timelineHeaderRow}>
                    <View style={[styles.statusChip, { backgroundColor: STATUS_BG[update.status] ?? '#F0F0F0' }]}>
                      <Ionicons name={STATUS_ICONS[update.status] ?? 'ellipse'} size={11} color={color} />
                      <Text style={[styles.statusChipText, { color }]}>
                        {STATUS_LABELS[update.status] ?? update.status}
                      </Text>
                    </View>
                    <Text style={styles.timelineDate}>{formatDateTime(update.created_at)}</Text>
                  </View>
                  {update.remarks && (
                    <Text style={styles.timelineRemarks}>{update.remarks}</Text>
                  )}
                  <Text style={styles.timelineBy}>{update.updated_by}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Upload Signed PR Scan */}
        <View style={styles.uploadSection}>
          <TouchableOpacity
            style={styles.uploadScanBtn}
            onPress={() => router.push({ pathname: '/(app)/requests/scan', params: { id: pr.id, pr_number: pr.number } })}
            activeOpacity={0.85}
          >
            <Ionicons name="camera-outline" size={18} color={COLORS.white} />
            <Text style={styles.uploadScanBtnText}>Upload Signed PR Scan</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Action Buttons for Procurement */}
      {nextActions.length > 0 && (
        <View style={styles.actionBar}>
          {nextActions.map((action) => (
            <TouchableOpacity
              key={action.value}
              style={[styles.actionButton, { backgroundColor: action.color, flex: 1 }]}
              onPress={() => handleStatusUpdate(action)}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Ionicons name={action.icon} size={16} color={COLORS.white} />
                  <Text style={styles.actionButtonText}>{action.label}</Text>
                </>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Status Update Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{selectedStatus?.label}</Text>
            <Text style={styles.modalSubtitle}>Add remarks for this status update:</Text>
            <TextInput
              style={styles.remarksInput}
              multiline
              numberOfLines={3}
              placeholder="Enter remarks (optional)..."
              placeholderTextColor={COLORS.textMuted}
              value={remarks}
              onChangeText={setRemarks}
              textAlignVertical="top"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirm, { backgroundColor: selectedStatus?.color ?? COLORS.primary }]}
                onPress={confirmUpdate}
              >
                <Text style={styles.modalConfirmText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  emptyText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.regular, color: COLORS.textMuted },

  statusBanner: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderLeftWidth: 4,
    marginBottom: SPACING.sm,
  },
  statusBannerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  statusIconLg: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusInfo: { flex: 1, gap: SPACING.xs },
  prNumber: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted, letterSpacing: 0.3 },
  badge: { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full, alignSelf: 'flex-start' },
  badgeText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold },
  prTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, lineHeight: 24, marginBottom: SPACING.xs },
  prDesc: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary, lineHeight: 18 },

  progressSection: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.xs },
  progressLabel: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, fontFamily: FONTS.semibold },
  progressPct: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text },
  progressBar: {
    height: 8,
    backgroundColor: COLORS.borderLight,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: RADIUS.full },

  summaryCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOW.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  infoLabel: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary },
  infoValue: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.text, flex: 1, textAlign: 'right' },

  remarksBox: {
    backgroundColor: COLORS.dangerLight,
    marginHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.danger,
  },
  remarksHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginBottom: SPACING.xs },
  remarksTitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.danger },
  remarksText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.text, lineHeight: 18 },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  sectionTitle: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.text },
  sectionTotal: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.primary },

  itemCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.xs,
    ...SHADOW.sm,
  },
  itemName: { fontSize: FONT_SIZE.md, fontFamily: FONTS.semibold, color: COLORS.text, marginBottom: 2 },
  itemDesc: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginBottom: SPACING.sm, lineHeight: 18 },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  itemQty: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.semibold,
    color: COLORS.textSecondary,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  itemUnitCost: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  itemTotal: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.primary },

  timeline: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.md },
  timelineItem: { flexDirection: 'row', gap: SPACING.sm },
  timelineLine: { alignItems: 'center', width: 24 },
  timelineDot: { width: 16, height: 16, borderRadius: 8, marginTop: 3 },
  timelineConnector: { flex: 1, width: 2, backgroundColor: COLORS.border, marginVertical: 3 },
  timelineContent: { flex: 1, paddingBottom: SPACING.md },
  timelineContentLast: { paddingBottom: 0 },
  timelineHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  statusChipText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold },
  timelineDate: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  timelineRemarks: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    lineHeight: 18,
    marginBottom: SPACING.xs,
  },
  timelineBy: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },

  actionBar: {
    flexDirection: 'row',
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
  },
  actionButtonText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.white },

  uploadSection: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  uploadScanBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    ...SHADOW.sm,
  },
  uploadScanBtnText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.white,
    letterSpacing: 0.2,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    width: '100%',
    ...SHADOW.lg,
  },
  modalTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, marginBottom: SPACING.xs },
  modalSubtitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginBottom: SPACING.md },
  remarksInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceAlt,
    minHeight: 80,
    marginBottom: SPACING.md,
  },
  modalButtons: { flexDirection: 'row', gap: SPACING.sm },
  modalCancel: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  modalCancelText: { fontSize: FONT_SIZE.md, fontFamily: FONTS.semibold, color: COLORS.textSecondary },
  modalConfirm: { flex: 1, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center' },
  modalConfirmText: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.white },
});
