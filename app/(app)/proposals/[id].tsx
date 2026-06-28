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
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { MOCK_PROPOSALS, formatCurrency, formatDate, formatDateTime } from '@/src/data/mockData';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, STATUS_COLORS, STATUS_LABELS, STATUS_BG, FONTS } from '@/src/theme';

function StatusBadge({ status }: { status: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: STATUS_BG[status] ?? '#F0F0F0' }]}>
      <Text style={[styles.badgeText, { color: STATUS_COLORS[status] ?? '#666' }]}>
        {STATUS_LABELS[status] ?? status}
      </Text>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function ProposalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const navigation = useNavigation();

  const [actionLoading, setActionLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'endorse' | 'return' | 'submit' | null>(null);
  const [remarks, setRemarks] = useState('');
  const [expandedItems, setExpandedItems] = useState<number[]>([]);

  const proposal = MOCK_PROPOSALS.find((p) => p.id === Number(id));

  if (!proposal) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color={COLORS.textMuted} />
        <Text style={styles.emptyText}>Proposal not found</Text>
      </View>
    );
  }

  const canSubmit = user?.role === 'Office Head / Dean' && proposal.status === 'draft';
  const canEndorse = user?.role === 'Finance Office' && proposal.status === 'submitted';
  const canReturn = (user?.role === 'Finance Office' && proposal.status === 'submitted') ||
    (user?.role === 'Chancellor' && proposal.status === 'endorsed');
  const canApprove = user?.role === 'Chancellor' && proposal.status === 'endorsed';

  const handleAction = (type: typeof actionType) => {
    setActionType(type);
    setRemarks('');
    setModalVisible(true);
  };

  const confirmAction = async () => {
    if (!actionType) return;
    if (actionType === 'return' && !remarks.trim()) {
      Alert.alert('Remarks Required', 'Please provide remarks before returning this proposal.');
      return;
    }
    setModalVisible(false);
    setActionLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    setActionLoading(false);

    const messages: Record<string, string> = {
      submit: 'Proposal submitted for Finance Office review.',
      endorse: 'Proposal endorsed and forwarded to Chancellor.',
      approve: 'Proposal approved successfully.',
      return: 'Proposal returned with remarks.',
    };
    Alert.alert('Success', messages[actionType], [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const toggleItem = (itemId: number) => {
    setExpandedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const actionLabels: Record<string, { label: string; color: string; icon: any }> = {
    submit: { label: 'Submit for Review', color: COLORS.info, icon: 'send-outline' },
    endorse: { label: 'Endorse Proposal', color: COLORS.purple, icon: 'checkmark-done-outline' },
    approve: { label: 'Approve Proposal', color: COLORS.success, icon: 'checkmark-circle-outline' },
    return: { label: 'Return Proposal', color: COLORS.danger, icon: 'return-up-back-outline' },
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Proposal Details" onBack={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Status header */}
        <View style={[styles.statusBanner, { backgroundColor: STATUS_BG[proposal.status] ?? '#F0F0F0' }]}>
          <StatusBadge status={proposal.status} />
          <Text style={styles.proposalCode}>{proposal.code}</Text>
        </View>

        {/* Main info */}
        <View style={styles.section}>
          <Text style={styles.proposalTitle}>{proposal.title}</Text>
          <Text style={styles.proposalDesc}>{proposal.description}</Text>
        </View>

        {/* Summary card */}
        <View style={styles.summaryCard}>
          <InfoRow label="Office" value={`${proposal.office_code} — ${proposal.office}`} />
          <InfoRow label="Fiscal Year" value={`FY${proposal.fiscal_year}`} />
          <InfoRow label="Total Estimated Cost" value={formatCurrency(proposal.total_estimated_cost)} />
          {proposal.approved_budget > 0 && (
            <InfoRow label="Approved Budget" value={formatCurrency(proposal.approved_budget)} />
          )}
          <InfoRow label="Prepared By" value={proposal.created_by} />
          {proposal.submitted_at && (
            <InfoRow label="Submitted" value={formatDate(proposal.submitted_at)} />
          )}
          {proposal.reviewed_at && (
            <InfoRow label="Reviewed" value={formatDate(proposal.reviewed_at)} />
          )}
          {proposal.approved_at && (
            <InfoRow label="Approved" value={formatDate(proposal.approved_at)} />
          )}
        </View>

        {/* Remarks if returned */}
        {proposal.remarks && (
          <View style={styles.remarksBox}>
            <View style={styles.remarksHeader}>
              <Ionicons name="alert-circle-outline" size={16} color={COLORS.danger} />
              <Text style={styles.remarksTitle}>Remarks</Text>
            </View>
            <Text style={styles.remarksText}>{proposal.remarks}</Text>
          </View>
        )}

        {/* Items */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Proposed Items ({proposal.items.length})</Text>
          <Text style={styles.sectionTotal}>{formatCurrency(proposal.total_estimated_cost)}</Text>
        </View>

        {proposal.items.map((item) => {
          const isExpanded = expandedItems.includes(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              style={styles.itemCard}
              onPress={() => toggleItem(item.id)}
              activeOpacity={0.8}
            >
              <View style={styles.itemHeader}>
                <View style={styles.itemHeaderLeft}>
                  <Text style={styles.itemCode}>{item.code}</Text>
                  <View style={styles.itemCatBadge}>
                    <Text style={styles.itemCatText}>{item.ppmp_category}</Text>
                  </View>
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={COLORS.textMuted}
                />
              </View>

              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemQty}>{item.quantity} {item.unit} × {formatCurrency(item.estimated_unit_cost)}</Text>

              <View style={styles.itemFooter}>
                <Text style={styles.itemTotal}>{formatCurrency(item.estimated_total_cost)}</Text>
                <Text style={styles.itemQuarter}>{item.target_quarter}</Text>
              </View>

              {isExpanded && (
                <View style={styles.itemExpanded}>
                  <Text style={styles.itemDescTitle}>Description</Text>
                  <Text style={styles.itemDescText}>{item.description}</Text>
                  <Text style={styles.itemDescTitle}>Category</Text>
                  <Text style={styles.itemDescText}>{item.category}</Text>

                  {item.market_references.length > 0 && (
                    <>
                      <Text style={styles.itemDescTitle}>Market References ({item.market_references.length})</Text>
                      {item.market_references.map((ref) => (
                        <View key={ref.id} style={[styles.refCard, ref.is_selected && styles.refCardSelected]}>
                          <View style={styles.refHeader}>
                            <Text style={styles.refSupplier}>{ref.supplier_name}</Text>
                            {ref.is_selected && (
                              <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                            )}
                          </View>
                          <Text style={styles.refTitle}>{ref.title}</Text>
                          <View style={styles.refFooter}>
                            <Text style={styles.refPrice}>{formatCurrency(ref.price)}</Text>
                            <View style={[styles.refMatch, {
                              backgroundColor: ref.match_status === 'matched' ? COLORS.successLight : ref.match_status === 'partial' ? COLORS.warningLight : COLORS.dangerLight
                            }]}>
                              <Text style={[styles.refMatchText, {
                                color: ref.match_status === 'matched' ? COLORS.success : ref.match_status === 'partial' ? COLORS.warning : COLORS.danger
                              }]}>{ref.match_status}</Text>
                            </View>
                          </View>
                          <Text style={styles.refSource}>{ref.source_type} · {ref.date_accessed}</Text>
                        </View>
                      ))}
                    </>
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {/* Review Timeline */}
        {proposal.reviews.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { paddingHorizontal: SPACING.md, marginTop: SPACING.md }]}>
              Review Timeline
            </Text>
            <View style={styles.timeline}>
              {proposal.reviews.map((review, idx) => (
                <View key={review.id} style={styles.timelineItem}>
                  <View style={styles.timelineLine}>
                    <View style={[styles.timelineDot, {
                      backgroundColor: review.action === 'approve' ? COLORS.success :
                        review.action === 'endorse' ? COLORS.purple :
                          review.action === 'return' ? COLORS.danger : COLORS.info
                    }]} />
                    {idx < proposal.reviews.length - 1 && <View style={styles.timelineConnector} />}
                  </View>
                  <View style={styles.timelineContent}>
                    <View style={styles.timelineHeader}>
                      <Text style={styles.timelineAction}>{review.action.charAt(0).toUpperCase() + review.action.slice(1)}</Text>
                      <Text style={styles.timelineDate}>{formatDateTime(review.reviewed_at)}</Text>
                    </View>
                    <Text style={styles.timelineBy}>{review.reviewed_by} · {review.role}</Text>
                    {review.remarks && (
                      <Text style={styles.timelineRemarks}>{review.remarks}</Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Action Buttons */}
      {(canSubmit || canEndorse || canApprove || canReturn) && (
        <View style={styles.actionBar}>
          {canReturn && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: COLORS.dangerLight }]}
              onPress={() => handleAction('return')}
              disabled={actionLoading}
            >
              <Ionicons name="return-up-back-outline" size={18} color={COLORS.danger} />
              <Text style={[styles.actionButtonText, { color: COLORS.danger }]}>Return</Text>
            </TouchableOpacity>
          )}
          {canSubmit && (
            <TouchableOpacity
              style={[styles.actionButton, { flex: 1, backgroundColor: COLORS.info }]}
              onPress={() => handleAction('submit')}
              disabled={actionLoading}
            >
              {actionLoading ? <ActivityIndicator color={COLORS.white} size="small" /> : (
                <>
                  <Ionicons name="send-outline" size={18} color={COLORS.white} />
                  <Text style={[styles.actionButtonText, { color: COLORS.white }]}>Submit for Review</Text>
                </>
              )}
            </TouchableOpacity>
          )}
          {canEndorse && (
            <TouchableOpacity
              style={[styles.actionButton, { flex: 1, backgroundColor: COLORS.purple }]}
              onPress={() => handleAction('endorse')}
              disabled={actionLoading}
            >
              {actionLoading ? <ActivityIndicator color={COLORS.white} size="small" /> : (
                <>
                  <Ionicons name="checkmark-done-outline" size={18} color={COLORS.white} />
                  <Text style={[styles.actionButtonText, { color: COLORS.white }]}>Endorse</Text>
                </>
              )}
            </TouchableOpacity>
          )}
          {canApprove && (
            <TouchableOpacity
              style={[styles.actionButton, { flex: 1, backgroundColor: COLORS.success }]}
              onPress={() => handleAction('approve')}
              disabled={actionLoading}
            >
              {actionLoading ? <ActivityIndicator color={COLORS.white} size="small" /> : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.white} />
                  <Text style={[styles.actionButtonText, { color: COLORS.white }]}>Approve</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Remarks Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {actionType ? actionLabels[actionType]?.label : ''}
            </Text>
            <Text style={styles.modalSubtitle}>
              {actionType === 'return' ? 'Please provide remarks for the return:' : 'Add optional remarks:'}
            </Text>
            <TextInput
              style={styles.remarksInput}
              multiline
              numberOfLines={4}
              placeholder="Enter remarks here..."
              placeholderTextColor={COLORS.textMuted}
              value={remarks}
              onChangeText={setRemarks}
              textAlignVertical="top"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirm, {
                  backgroundColor: actionType ? (actionLabels[actionType]?.color ?? COLORS.primary) : COLORS.primary
                }]}
                onPress={confirmAction}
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    paddingTop: SPACING.md,
  },
  proposalCode: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
    letterSpacing: 0.5,
  },
  section: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.sm },
  proposalTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    lineHeight: 24,
    marginBottom: SPACING.xs,
  },
  proposalDesc: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },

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
    marginTop: SPACING.sm,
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
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  itemHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  itemCode: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted },
  itemCatBadge: {
    backgroundColor: COLORS.primaryFaded,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  itemCatText: { fontSize: FONT_SIZE.xs, color: COLORS.primary, fontFamily: FONTS.semibold },
  itemName: { fontSize: FONT_SIZE.md, fontFamily: FONTS.semibold, color: COLORS.text, marginBottom: 2 },
  itemQty: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  itemTotal: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.primary },
  itemQuarter: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    fontFamily: FONTS.semibold,
  },
  itemExpanded: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  itemDescTitle: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted, marginTop: SPACING.xs, textTransform: 'uppercase' },
  itemDescText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.text, marginTop: 2 },

  refCard: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginTop: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  refCardSelected: { borderColor: COLORS.success, backgroundColor: COLORS.successLight },
  refHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refSupplier: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text },
  refTitle: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginTop: 2 },
  refFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACING.xs },
  refPrice: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.primary },
  refMatch: { paddingHorizontal: SPACING.xs, paddingVertical: 2, borderRadius: RADIUS.sm },
  refMatchText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, textTransform: 'capitalize' },
  refSource: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: 2 },

  timeline: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.md },
  timelineItem: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  timelineLine: { alignItems: 'center', width: 20 },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  timelineConnector: { flex: 1, width: 2, backgroundColor: COLORS.border, marginTop: 2 },
  timelineContent: { flex: 1, paddingBottom: SPACING.sm },
  timelineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timelineAction: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.text },
  timelineDate: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  timelineBy: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginTop: 2 },
  timelineRemarks: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    marginTop: SPACING.xs,
    backgroundColor: COLORS.surfaceAlt,
    padding: SPACING.xs,
    borderRadius: RADIUS.sm,
    lineHeight: 18,
  },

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
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    minWidth: 80,
  },
  actionButtonText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold },

  badge: { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  badgeText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold },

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
    minHeight: 100,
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
  modalConfirm: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  modalConfirmText: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.white },
});
