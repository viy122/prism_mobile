import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/AuthContext';
import AppHeader from '@/src/components/AppHeader';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, STATUS_COLORS, STATUS_LABELS, STATUS_BG, FONTS } from '@/src/theme';
import { MOCK_PROPOSALS, MOCK_PURCHASE_REQUESTS, MOCK_OFFICE_REPORTS, formatCurrency } from '@/src/data/mockData';

/* ── Shared sub-components ── */

function KpiCard({ label, value, icon, color, bg }: {
  label: string; value: string | number; icon: any; color: string; bg: string;
}) {
  return (
    <View style={[styles.kpiCard, { borderLeftColor: color }]}>
      <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.kpiText}>
        <Text style={styles.kpiValue}>{value}</Text>
        <Text style={styles.kpiLabel}>{label}</Text>
      </View>
    </View>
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

function StatusBadge({ status }: { status: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: STATUS_BG[status] ?? '#F0F0F0' }]}>
      <Text style={[styles.badgeText, { color: STATUS_COLORS[status] ?? '#666' }]}>
        {STATUS_LABELS[status] ?? status}
      </Text>
    </View>
  );
}

function ProposalCard({ p, onPress }: { p: any; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.listCard, { borderLeftColor: STATUS_COLORS[p.status] ?? COLORS.border }]} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.listCardRow}>
        <View style={styles.listCardInfo}>
          <Text style={styles.listCardCode}>{p.code}</Text>
          <Text style={styles.listCardTitle} numberOfLines={1}>{p.title}</Text>
          <Text style={styles.listCardMeta}>FY{p.fiscal_year} · {p.items.length} items · {p.office_code}</Text>
        </View>
        <View style={styles.listCardRight}>
          <StatusBadge status={p.status} />
          <Text style={styles.listCardAmount}>{formatCurrency(p.total_estimated_cost)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function RequestCard({ pr, onPress }: { pr: any; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.listCard, { borderLeftColor: STATUS_COLORS[pr.status] ?? COLORS.border }]} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.listCardRow}>
        <View style={styles.listCardInfo}>
          <Text style={styles.listCardCode}>{pr.number}</Text>
          <Text style={styles.listCardTitle} numberOfLines={1}>{pr.title}</Text>
          <Text style={styles.listCardMeta}>{pr.office_code} · FY{pr.fiscal_year}</Text>
        </View>
        <View style={styles.listCardRight}>
          <StatusBadge status={pr.status} />
          <Text style={styles.listCardAmount}>{formatCurrency(pr.total_amount)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ── Role dashboards ── */

function OfficeHeadDashboard() {
  const router = useRouter();
  const myProposals = MOCK_PROPOSALS.filter((p) => p.office_id === 1);
  const myRequests = MOCK_PURCHASE_REQUESTS.filter((p) => p.office_id === 1);
  const stats = {
    totalItems: myProposals.reduce((s, p) => s + p.items.length, 0),
    approved: myProposals.filter((p) => p.status === 'approved').length,
    pendingPRs: myRequests.filter((p) => ['pending', 'in_progress'].includes(p.status)).length,
    submitted: myProposals.filter((p) => p.status === 'submitted').length,
  };

  return (
    <>
      <View style={styles.kpiGrid}>
        <KpiCard label="Items Proposed" value={stats.totalItems} icon="list-outline" color={COLORS.info} bg={COLORS.infoLight} />
        <KpiCard label="Approved" value={stats.approved} icon="checkmark-circle-outline" color={COLORS.success} bg={COLORS.successLight} />
        <KpiCard label="Active PRs" value={stats.pendingPRs} icon="cart-outline" color={COLORS.warning} bg={COLORS.warningLight} />
        <KpiCard label="For Review" value={stats.submitted} icon="time-outline" color={COLORS.purple} bg={COLORS.purpleLight} />
      </View>

      <SectionHeader title="My Proposals" onPress={() => router.push('/proposals')} />
      {myProposals.slice(0, 3).map((p) => (
        <ProposalCard key={p.id} p={p} onPress={() => router.push(`/proposals/${p.id}`)} />
      ))}
    </>
  );
}

function FinanceDashboard() {
  const router = useRouter();
  const submitted = MOCK_PROPOSALS.filter((p) => p.status === 'submitted');
  const endorsed = MOCK_PROPOSALS.filter((p) => p.status === 'endorsed');
  const returned = MOCK_PROPOSALS.filter((p) => p.status === 'returned');
  const totalBudget = MOCK_OFFICE_REPORTS.reduce((s, r) => s + r.approved_budget, 0);

  return (
    <>
      <View style={styles.kpiGrid}>
        <KpiCard label="Awaiting Review" value={submitted.length} icon="hourglass-outline" color={COLORS.warning} bg={COLORS.warningLight} />
        <KpiCard label="Endorsed" value={endorsed.length} icon="checkmark-done-outline" color={COLORS.purple} bg={COLORS.purpleLight} />
        <KpiCard label="Returned" value={returned.length} icon="return-up-back-outline" color={COLORS.danger} bg={COLORS.dangerLight} />
        <KpiCard label="Total Approved" value={`₱${(totalBudget / 1000000).toFixed(1)}M`} icon="cash-outline" color={COLORS.success} bg={COLORS.successLight} />
      </View>

      <SectionHeader title="Proposals for Review" onPress={() => router.push('/proposals')} />
      {submitted.slice(0, 3).map((p) => (
        <ProposalCard key={p.id} p={p} onPress={() => router.push(`/proposals/${p.id}`)} />
      ))}
    </>
  );
}

function ProcurementDashboard() {
  const router = useRouter();
  const prs = MOCK_PURCHASE_REQUESTS;
  const stats = {
    total: prs.length,
    inProgress: prs.filter((p) => p.status === 'in_progress').length,
    completed: prs.filter((p) => p.status === 'completed').length,
    delayed: prs.filter((p) => p.status === 'delayed').length,
  };
  const pending = prs.filter((p) => p.status === 'pending');

  return (
    <>
      <View style={styles.kpiGrid}>
        <KpiCard label="Total PRs" value={stats.total} icon="receipt-outline" color={COLORS.info} bg={COLORS.infoLight} />
        <KpiCard label="In Progress" value={stats.inProgress} icon="sync-outline" color={COLORS.warning} bg={COLORS.warningLight} />
        <KpiCard label="Completed" value={stats.completed} icon="checkmark-circle-outline" color={COLORS.success} bg={COLORS.successLight} />
        <KpiCard label="Delayed" value={stats.delayed} icon="warning-outline" color={COLORS.danger} bg={COLORS.dangerLight} />
      </View>

      <SectionHeader title="Pending PRs" onPress={() => router.push('/requests')} />
      {pending.slice(0, 3).map((pr) => (
        <RequestCard key={pr.id} pr={pr} onPress={() => router.push(`/requests/${pr.id}`)} />
      ))}
    </>
  );
}

function ChancellorDashboard() {
  const router = useRouter();
  const endorsed = MOCK_PROPOSALS.filter((p) => p.status === 'endorsed');
  const totalBudget = MOCK_OFFICE_REPORTS.reduce((s, r) => s + r.total_proposed, 0);
  const totalApproved = MOCK_OFFICE_REPORTS.reduce((s, r) => s + r.approved_budget, 0);
  const delayed = MOCK_PURCHASE_REQUESTS.filter((p) => p.status === 'delayed').length;

  return (
    <>
      <View style={styles.kpiGrid}>
        <KpiCard label="Total Proposed" value={`₱${(totalBudget / 1000000).toFixed(1)}M`} icon="cash-outline" color={COLORS.info} bg={COLORS.infoLight} />
        <KpiCard label="Total Approved" value={`₱${(totalApproved / 1000000).toFixed(1)}M`} icon="checkmark-circle-outline" color={COLORS.success} bg={COLORS.successLight} />
        <KpiCard label="For Approval" value={endorsed.length} icon="hourglass-outline" color={COLORS.purple} bg={COLORS.purpleLight} />
        <KpiCard label="Delayed PRs" value={delayed} icon="warning-outline" color={COLORS.danger} bg={COLORS.dangerLight} />
      </View>

      <SectionHeader title="Proposals for Approval" onPress={() => router.push('/proposals')} />
      {endorsed.slice(0, 3).map((p) => (
        <ProposalCard key={p.id} p={p} onPress={() => router.push(`/proposals/${p.id}`)} />
      ))}

      <SectionHeader title="Office Budget Summary" />
      {MOCK_OFFICE_REPORTS.slice(0, 4).map((office) => (
        <OfficeUtilRow key={office.id} office={office} />
      ))}
    </>
  );
}

function ViceChancellorDashboard() {
  const router = useRouter();
  const totalBudget = MOCK_OFFICE_REPORTS.reduce((s, r) => s + r.approved_budget, 0);
  const totalUtilized = MOCK_OFFICE_REPORTS.reduce((s, r) => s + r.utilized, 0);
  const avgUtil = totalBudget > 0 ? (totalUtilized / totalBudget) * 100 : 0;
  const pendingPRs = MOCK_PURCHASE_REQUESTS.filter((p) => p.status === 'pending').length;

  return (
    <>
      <View style={styles.kpiGrid}>
        <KpiCard label="Division Budget" value={`₱${(totalBudget / 1000000).toFixed(1)}M`} icon="cash-outline" color={COLORS.info} bg={COLORS.infoLight} />
        <KpiCard label="Utilization" value={`${avgUtil.toFixed(0)}%`} icon="pie-chart-outline" color={COLORS.success} bg={COLORS.successLight} />
        <KpiCard label="Pending PRs" value={pendingPRs} icon="time-outline" color={COLORS.warning} bg={COLORS.warningLight} />
        <KpiCard label="Offices" value={MOCK_OFFICE_REPORTS.length} icon="business-outline" color={COLORS.purple} bg={COLORS.purpleLight} />
      </View>

      <SectionHeader title="Office Performance" onPress={() => router.push('/reports')} />
      {MOCK_OFFICE_REPORTS.map((office) => (
        <OfficeUtilRow key={office.id} office={office} />
      ))}
    </>
  );
}

function OfficeUtilRow({ office }: { office: any }) {
  const utilColor = office.utilization_rate > 70 ? COLORS.success : office.utilization_rate > 30 ? COLORS.warning : COLORS.danger;
  return (
    <View style={styles.officeRow}>
      <View style={[styles.officeAccent, { backgroundColor: utilColor }]} />
      <View style={styles.officeInfo}>
        <Text style={styles.officeCode}>{office.code}</Text>
        <Text style={styles.officeName} numberOfLines={1}>{office.name}</Text>
      </View>
      <View style={styles.officeStats}>
        <Text style={[styles.officeUtil, { color: utilColor }]}>{office.utilization_rate.toFixed(0)}%</Text>
        <View style={styles.utilBar}>
          <View style={[styles.utilFill, { width: `${Math.min(office.utilization_rate, 100)}%` as any, backgroundColor: utilColor }]} />
        </View>
      </View>
    </View>
  );
}

/* ── Main Dashboard ── */
export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => { logout(); router.replace('/login'); } },
    ]);
  };

  if (!user) return null;

  return (
    <View style={styles.screen}>
      <AppHeader
        title="PRISM"
        subtitle="Procurement System"
        rightIcon={{ name: 'log-out-outline', onPress: handleLogout }}
      />

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {user.role === 'Office Head / Dean' && <OfficeHeadDashboard />}
        {user.role === 'Finance Office' && <FinanceDashboard />}
        {user.role === 'Procurement Office' && <ProcurementDashboard />}
        {user.role === 'Chancellor' && <ChancellorDashboard />}
        {user.role === 'Vice Chancellor' && <ViceChancellorDashboard />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },

  /* Content */
  scroll: { flex: 1 },
  content: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: SPACING.xl },

  /* KPI grid */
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
  kpiText: { flex: 1 },
  kpiValue: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.extrabold,
    color: COLORS.text,
  },
  kpiLabel: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 14,
  },

  /* Section header */
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionAccent: {
    width: 3,
    height: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  seeAll: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.primary,
    fontFamily: FONTS.semibold,
  },

  /* List cards */
  listCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.xs,
    borderLeftWidth: 4,
    ...SHADOW.sm,
  },
  listCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  listCardInfo: { flex: 1 },
  listCardCode: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    fontFamily: FONTS.semibold,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  listCardTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: 3,
  },
  listCardMeta: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  listCardRight: {
    alignItems: 'flex-end',
    gap: SPACING.xs,
  },
  listCardAmount: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },

  /* Status badge */
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
  },

  /* Quick actions */
  quickActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    flexWrap: 'wrap',
    marginBottom: SPACING.sm,
  },
  actionBtn: {
    flex: 1,
    minWidth: '29%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    gap: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.sm,
  },
  actionBtnText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.semibold,
    color: COLORS.text,
    textAlign: 'center',
  },

  /* Office util rows */
  officeRow: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    ...SHADOW.sm,
  },
  officeAccent: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 2,
    marginRight: SPACING.sm,
  },
  officeInfo: { flex: 1, marginRight: SPACING.sm },
  officeCode: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  officeName: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  officeStats: { alignItems: 'flex-end', width: 80 },
  officeUtil: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
  },
  utilBar: {
    height: 6,
    width: 80,
    backgroundColor: COLORS.borderLight,
    borderRadius: RADIUS.full,
    marginTop: SPACING.xs,
    overflow: 'hidden',
  },
  utilFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
});
