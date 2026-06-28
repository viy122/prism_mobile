import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { MOCK_OFFICE_REPORTS, MOCK_APP_ITEMS, MOCK_PURCHASE_REQUESTS, formatCurrency } from '@/src/data/mockData';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, STATUS_COLORS, STATUS_LABELS, STATUS_BG, FONTS } from '@/src/theme';

const TABS = ['Overview', 'By Office', 'Procurement'];

function UtilBar({ rate }: { rate: number }) {
  const color = rate >= 70 ? COLORS.success : rate >= 30 ? COLORS.warning : COLORS.danger;
  return (
    <View style={styles.utilBarContainer}>
      <View style={[styles.utilFill, { width: `${Math.min(rate, 100)}%` as any, backgroundColor: color }]} />
    </View>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: STATUS_BG[status] ?? '#F0F0F0' }]}>
      <Text style={[styles.badgeText, { color: STATUS_COLORS[status] ?? '#666' }]}>
        {STATUS_LABELS[status] ?? status}
      </Text>
    </View>
  );
}

function OverviewTab() {
  const totalProposed = MOCK_OFFICE_REPORTS.reduce((s, r) => s + r.total_proposed, 0);
  const totalApproved = MOCK_OFFICE_REPORTS.reduce((s, r) => s + r.approved_budget, 0);
  const totalUtilized = MOCK_OFFICE_REPORTS.reduce((s, r) => s + r.utilized, 0);
  const overallRate = totalApproved > 0 ? (totalUtilized / totalApproved) * 100 : 0;

  const prs = MOCK_PURCHASE_REQUESTS;
  const completedPRs = prs.filter((p) => p.status === 'completed').length;
  const delayedPRs = prs.filter((p) => p.status === 'delayed').length;
  const inProgressPRs = prs.filter((p) => p.status === 'in_progress').length;

  return (
    <>
      {/* KPI Cards */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { borderLeftColor: COLORS.info }]}>
          <View style={[styles.kpiIcon, { backgroundColor: COLORS.infoLight }]}>
            <Ionicons name="cash-outline" size={20} color={COLORS.info} />
          </View>
          <View>
            <Text style={styles.kpiValue}>{formatCurrency(totalProposed)}</Text>
            <Text style={styles.kpiLabel}>Total Proposed</Text>
          </View>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: COLORS.success }]}>
          <View style={[styles.kpiIcon, { backgroundColor: COLORS.successLight }]}>
            <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.success} />
          </View>
          <View>
            <Text style={styles.kpiValue}>{formatCurrency(totalApproved)}</Text>
            <Text style={styles.kpiLabel}>Total Approved</Text>
          </View>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: COLORS.primary }]}>
          <View style={[styles.kpiIcon, { backgroundColor: COLORS.primaryFaded }]}>
            <Ionicons name="trending-up-outline" size={20} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.kpiValue}>{formatCurrency(totalUtilized)}</Text>
            <Text style={styles.kpiLabel}>Total Utilized</Text>
          </View>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: COLORS.warning }]}>
          <View style={[styles.kpiIcon, { backgroundColor: COLORS.warningLight }]}>
            <Ionicons name="pie-chart-outline" size={20} color={COLORS.warning} />
          </View>
          <View>
            <Text style={styles.kpiValue}>{overallRate.toFixed(1)}%</Text>
            <Text style={styles.kpiLabel}>Utilization Rate</Text>
          </View>
        </View>
      </View>

      {/* PR Status Summary */}
      <Text style={styles.sectionTitle}>Purchase Request Summary</Text>
      <View style={styles.prSummaryGrid}>
        {[
          { label: 'Total PRs', value: prs.length, color: COLORS.info },
          { label: 'Completed', value: completedPRs, color: COLORS.success },
          { label: 'In Progress', value: inProgressPRs, color: COLORS.warning },
          { label: 'Delayed', value: delayedPRs, color: COLORS.danger },
        ].map((item) => (
          <View key={item.label} style={styles.prSummaryCard}>
            <Text style={[styles.prSummaryValue, { color: item.color }]}>{item.value}</Text>
            <Text style={styles.prSummaryLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      {/* Quarterly Breakdown */}
      <Text style={styles.sectionTitle}>Quarterly Utilization (FY2026)</Text>
      {['Q1', 'Q2', 'Q3', 'Q4'].map((q, idx) => {
        const utilized = MOCK_OFFICE_REPORTS.reduce((s, r) => s + [r.q1, r.q2, r.q3, r.q4][idx], 0);
        const budget = totalApproved / 4;
        const rate = budget > 0 ? (utilized / budget) * 100 : 0;
        return (
          <View key={q} style={styles.quarterRow}>
            <View style={styles.quarterLabel}>
              <Text style={styles.quarterName}>{q}</Text>
              <Text style={styles.quarterRate}>{rate.toFixed(0)}%</Text>
            </View>
            <View style={styles.quarterBarContainer}>
              <View style={[styles.quarterBar, {
                width: `${Math.min(rate, 100)}%` as any,
                backgroundColor: idx < 2 ? COLORS.primary : idx === 2 ? COLORS.warning : COLORS.textMuted,
              }]} />
            </View>
            <Text style={styles.quarterAmount}>{formatCurrency(utilized)}</Text>
          </View>
        );
      })}
    </>
  );
}

function ByOfficeTab() {
  const sorted = [...MOCK_OFFICE_REPORTS].sort((a, b) => b.utilization_rate - a.utilization_rate);

  return (
    <>
      <Text style={styles.sectionTitle}>Budget Utilization by Office</Text>
      {sorted.map((office, idx) => (
        <View key={office.id} style={styles.officeCard}>
          <View style={styles.officeCardHeader}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>#{idx + 1}</Text>
            </View>
            <View style={styles.officeCardInfo}>
              <Text style={styles.officeCode}>{office.code}</Text>
              <Text style={styles.officeName} numberOfLines={1}>{office.name}</Text>
            </View>
            <Text style={[styles.officeRate, {
              color: office.utilization_rate >= 70 ? COLORS.success : office.utilization_rate >= 30 ? COLORS.warning : COLORS.danger
            }]}>
              {office.utilization_rate.toFixed(1)}%
            </Text>
          </View>

          <UtilBar rate={office.utilization_rate} />

          <View style={styles.officeAmounts}>
            <View style={styles.amountCol}>
              <Text style={styles.amountLabel}>Proposed</Text>
              <Text style={styles.amountValue}>{formatCurrency(office.total_proposed)}</Text>
            </View>
            <View style={styles.amountCol}>
              <Text style={styles.amountLabel}>Approved</Text>
              <Text style={[styles.amountValue, { color: COLORS.success }]}>{formatCurrency(office.approved_budget)}</Text>
            </View>
            <View style={styles.amountCol}>
              <Text style={styles.amountLabel}>Utilized</Text>
              <Text style={[styles.amountValue, { color: COLORS.primary }]}>{formatCurrency(office.utilized)}</Text>
            </View>
          </View>

          {office.approved_budget > 0 && (
            <View style={styles.quarterBreakdown}>
              {['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => {
                const val = [office.q1, office.q2, office.q3, office.q4][i];
                return (
                  <View key={q} style={styles.quarterCell}>
                    <Text style={styles.quarterCellLabel}>{q}</Text>
                    <Text style={styles.quarterCellValue}>{val > 0 ? formatCurrency(val) : '—'}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ))}
    </>
  );
}

function ProcurementTab() {
  return (
    <>
      <Text style={styles.sectionTitle}>Annual Procurement Plan Items</Text>
      {MOCK_APP_ITEMS.map((item) => (
        <View key={item.id} style={styles.appItem}>
          <View style={styles.appItemHeader}>
            <View style={styles.appItemInfo}>
              <Text style={styles.appItemName}>{item.name}</Text>
              <Text style={styles.appItemMeta}>
                {item.office} · {item.quantity} {item.unit} · {item.target_quarter}
              </Text>
            </View>
            <StatusBadge status={item.status} />
          </View>
          <View style={styles.appItemFooter}>
            <Text style={styles.appItemMode}>{item.procurement_mode}</Text>
            <Text style={styles.appItemCost}>{formatCurrency(item.estimated_total_cost)}</Text>
          </View>
        </View>
      ))}

      <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>Procurement Mode Breakdown</Text>
      {Object.entries(
        MOCK_APP_ITEMS.reduce((acc, item) => {
          acc[item.procurement_mode] = (acc[item.procurement_mode] ?? 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      ).map(([mode, count]) => (
        <View key={mode} style={styles.modeRow}>
          <View style={styles.modeDot} />
          <Text style={styles.modeName}>{mode}</Text>
          <Text style={styles.modeCount}>{count} item{count !== 1 ? 's' : ''}</Text>
        </View>
      ))}
    </>
  );
}

export default function ReportsScreen() {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <View style={styles.screen}>
      <AppHeader title="Reports & Analytics" subtitle="FY2026 Procurement Summary" />

      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map((tab, idx) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === idx && styles.tabActive]}
            onPress={() => setActiveTab(idx)}
          >
            <Text style={[styles.tabText, activeTab === idx && styles.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {activeTab === 0 && <OverviewTab />}
          {activeTab === 1 && <ByOfficeTab />}
          {activeTab === 2 && <ProcurementTab />}
        </View>
        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: COLORS.primary },
  tabText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary },

  scroll: { flex: 1 },
  content: { padding: SPACING.md, gap: SPACING.sm },

  sectionTitle: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.text, marginTop: SPACING.sm },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  kpiCard: {
    width: '47.5%',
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
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.text },
  kpiLabel: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginTop: 2 },

  prSummaryGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  prSummaryCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    alignItems: 'center',
    ...SHADOW.sm,
  },
  prSummaryValue: { fontSize: FONT_SIZE.xl, fontFamily: FONTS.extrabold },
  prSummaryLabel: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center', marginTop: 2 },

  quarterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.xs,
    gap: SPACING.sm,
    ...SHADOW.sm,
  },
  quarterLabel: { width: 40 },
  quarterName: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text },
  quarterRate: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  quarterBarContainer: {
    flex: 1,
    height: 10,
    backgroundColor: COLORS.borderLight,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  quarterBar: { height: '100%', borderRadius: RADIUS.full },
  quarterAmount: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.semibold, color: COLORS.primary, width: 80, textAlign: 'right' },

  officeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOW.sm,
  },
  officeCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.primary },
  officeCardInfo: { flex: 1 },
  officeCode: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.text },
  officeName: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary },
  officeRate: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.extrabold },

  utilBarContainer: {
    height: 8,
    backgroundColor: COLORS.borderLight,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  utilFill: { height: '100%', borderRadius: RADIUS.full },

  officeAmounts: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.sm },
  amountCol: { alignItems: 'center' },
  amountLabel: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  amountValue: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text },

  quarterBreakdown: {
    flexDirection: 'row',
    gap: SPACING.xs,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  quarterCell: { flex: 1, alignItems: 'center' },
  quarterCellLabel: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted },
  quarterCellValue: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.text, marginTop: 2 },

  appItem: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.xs,
    ...SHADOW.sm,
  },
  appItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  appItemInfo: { flex: 1 },
  appItemName: { fontSize: FONT_SIZE.md, fontFamily: FONTS.semibold, color: COLORS.text },
  appItemMeta: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginTop: 2 },
  appItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  appItemMode: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.info,
    fontFamily: FONTS.semibold,
    backgroundColor: COLORS.infoLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  appItemCost: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.primary },

  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.xs,
    ...SHADOW.sm,
  },
  modeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
  modeName: { flex: 1, fontSize: FONT_SIZE.md, fontFamily: FONTS.semibold, color: COLORS.text },
  modeCount: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.textSecondary },

  badge: { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full, alignSelf: 'flex-start' },
  badgeText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold },
});
