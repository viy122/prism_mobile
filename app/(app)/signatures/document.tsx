import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { API_BASE_URL } from '@/src/config/api';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChainStep {
  step: number;
  key: string;
  label: string;
  type: string;
  status: 'signed' | 'current' | 'pending';
}

interface SignatureLog {
  stage_label: string;
  action: string;
  signed_by: string;
  signed_at: string;
  remarks: string | null;
  detection_status: string | null;
}

interface PRItem {
  id: number;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  unit_cost: number;
  total: number;
}

interface DocumentDetail {
  id: number;
  docType: string;
  number: string;
  title: string;
  description: string;
  office: string;
  office_code: string;
  fiscal_year: number;
  total_amount: number;
  signatory_stage: string;
  stage_label: string;
  chain: ChainStep[];
  items: PRItem[];
  logs: SignatureLog[];
  print_url?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StepIcon({ status }: { status: ChainStep['status'] }) {
  if (status === 'signed') {
    return (
      <View style={[styles.stepDot, styles.stepDotSigned]}>
        <Ionicons name="checkmark" size={13} color="#fff" />
      </View>
    );
  }
  if (status === 'current') {
    return (
      <View style={[styles.stepDot, styles.stepDotCurrent]}>
        <Ionicons name="pencil" size={12} color="#fff" />
      </View>
    );
  }
  return <View style={[styles.stepDot, styles.stepDotPending]} />;
}

function SignatoryChain({ chain }: { chain: ChainStep[] }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Signatory Chain</Text>
      {chain.map((step, idx) => (
        <View key={step.key} style={styles.stepRow}>
          <View style={styles.stepLeft}>
            <StepIcon status={step.status} />
            {idx < chain.length - 1 && (
              <View style={[styles.stepLine, step.status === 'signed' && styles.stepLineSigned]} />
            )}
          </View>
          <View style={[styles.stepBody, step.status === 'current' && styles.stepBodyCurrent]}>
            <Text style={[styles.stepLabel, step.status === 'current' && styles.stepLabelCurrent]}>
              {step.label}
            </Text>
            {step.status === 'signed' && (
              <Text style={styles.stepSub}>Signed</Text>
            )}
            {step.status === 'current' && (
              <Text style={[styles.stepSub, { color: COLORS.primary }]}>Awaiting signature</Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

function ItemsTable({ items, total }: { items: PRItem[]; total: number }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Items ({items.length})</Text>
      {items.map((item, idx) => (
        <View key={item.id} style={[styles.itemRow, idx < items.length - 1 && styles.itemRowBorder]}>
          <View style={styles.itemMain}>
            <Text style={styles.itemName}>{item.name}</Text>
            {!!item.description && (
              <Text style={styles.itemDesc} numberOfLines={2}>{item.description}</Text>
            )}
            <Text style={styles.itemQty}>{item.quantity} {item.unit} × {fmt(item.unit_cost)}</Text>
          </View>
          <Text style={styles.itemTotal}>{fmt(item.total)}</Text>
        </View>
      ))}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total Amount</Text>
        <Text style={styles.totalValue}>{fmt(total)}</Text>
      </View>
    </View>
  );
}

function LogBadge({ status }: { status: string | null }) {
  if (!status || status === 'detected') return (
    <View style={[styles.logBadge, { backgroundColor: '#D1FAE5' }]}>
      <Text style={[styles.logBadgeText, { color: '#065F46' }]}>Verified</Text>
    </View>
  );
  if (status === 'manual_confirmed') return (
    <View style={[styles.logBadge, { backgroundColor: '#FEF3C7' }]}>
      <Text style={[styles.logBadgeText, { color: '#92400E' }]}>Manual</Text>
    </View>
  );
  if (status === 'pending') return (
    <View style={[styles.logBadge, { backgroundColor: '#F3F4F6' }]}>
      <Text style={[styles.logBadgeText, { color: '#6B7280' }]}>Processing</Text>
    </View>
  );
  return null;
}

function SignatureLogs({ logs }: { logs: SignatureLog[] }) {
  if (!logs.length) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Signature History</Text>
      {logs.map((log, idx) => (
        <View key={idx} style={[styles.logRow, idx < logs.length - 1 && styles.logRowBorder]}>
          <View style={styles.logIcon}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
          </View>
          <View style={styles.logBody}>
            <View style={styles.logTop}>
              <Text style={styles.logStage}>{log.stage_label}</Text>
              <LogBadge status={log.detection_status} />
            </View>
            <Text style={styles.logSigner}>{log.signed_by}</Text>
            <Text style={styles.logDate}>{log.signed_at}</Text>
            {!!log.remarks && <Text style={styles.logRemarks}>{log.remarks}</Text>}
          </View>
        </View>
      ))}
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function DocumentScreen() {
  const { token } = useAuth();
  const router    = useRouter();
  const params    = useLocalSearchParams<{
    docType: string;
    id: string;
    requiresThirdSignerChoice: string;
  }>();

  const [doc, setDoc]       = useState<DocumentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);

  const fetchDoc = useCallback(async () => {
    setLoading(true);
    setError(null);

    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 10000);

    try {
      const res  = await fetch(
        `${API_BASE_URL}/sign/${params.docType}/${params.id}/document`,
        { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: controller.signal }
      );
      clearTimeout(timeout);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Failed to load document');
      setDoc(data);
    } catch (err) {
      clearTimeout(timeout);
      setError(
        err instanceof Error && err.name === 'AbortError'
          ? 'Request timed out.'
          : (err instanceof Error ? err.message : 'Could not load document')
      );
    } finally {
      setLoading(false);
    }
  }, [token, params.docType, params.id]);

  useFocusEffect(useCallback(() => { fetchDoc(); }, [fetchDoc]));

  const goToSign = () => {
    if (!doc) return;
    router.push({
      pathname: '/(app)/signatures/sign',
      params: {
        docType:                   doc.docType,
        id:                        String(doc.id),
        number:                    doc.number,
        title:                     doc.title,
        office:                    doc.office,
        stageLabel:                doc.stage_label,
        requiresThirdSignerChoice: params.requiresThirdSignerChoice ?? 'false',
      },
    });
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Document" onBack={() => router.back()} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading document…</Text>
        </View>
      </View>
    );
  }

  if (error || !doc) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Document" onBack={() => router.back()} />
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.danger} />
          <Text style={styles.errorTitle}>Could not load document</Text>
          <Text style={styles.errorMsg}>{error ?? 'Unknown error'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchDoc}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader title={doc.number} onBack={() => router.back()} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* ── Document Header ── */}
        <View style={[styles.card, styles.headerCard]}>
          <View style={styles.headerTop}>
            <View style={styles.docTypePill}>
              <Text style={styles.docTypePillText}>{doc.docType.toUpperCase()}</Text>
            </View>
            <View style={[styles.stagePill, doc.signatory_stage === 'fully_signed' && styles.stagePillDone]}>
              <Text style={[styles.stagePillText, doc.signatory_stage === 'fully_signed' && styles.stagePillTextDone]}>
                {doc.stage_label}
              </Text>
            </View>
          </View>

          <Text style={styles.docTitle}>{doc.title}</Text>

          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Office</Text>
              <Text style={styles.metaValue}>{doc.office}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Fiscal Year</Text>
              <Text style={styles.metaValue}>FY {doc.fiscal_year}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Total Amount</Text>
              <Text style={[styles.metaValue, styles.metaAmount]}>{fmt(doc.total_amount)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Office Code</Text>
              <Text style={styles.metaValue}>{doc.office_code}</Text>
            </View>
          </View>

          {!!doc.description && (
            <Text style={styles.docDescription}>{doc.description}</Text>
          )}
        </View>

        {/* ── Signatory Chain ── */}
        <SignatoryChain chain={doc.chain} />

        {/* ── Items Table ── */}
        {doc.items?.length > 0 && (
          <ItemsTable items={doc.items} total={doc.total_amount} />
        )}

        {/* ── Signature History ── */}
        <SignatureLogs logs={doc.logs ?? []} />

        <View style={{ height: 140 }} />
      </ScrollView>

      {/* ── Action Bar ── */}
      <View style={styles.actionBar}>
        {!!doc.print_url && (
          <TouchableOpacity
            style={styles.printBtn}
            onPress={() => Linking.openURL(doc.print_url!)}
            activeOpacity={0.85}
          >
            <Ionicons name="print-outline" size={18} color={COLORS.primary} />
            <Text style={styles.printBtnText}>Print Document</Text>
          </TouchableOpacity>
        )}

        {doc.signatory_stage !== 'fully_signed' && (
          <TouchableOpacity style={styles.signBtn} onPress={goToSign} activeOpacity={0.85}>
            <Ionicons name="create-outline" size={20} color="#fff" />
            <Text style={styles.signBtnText}>Sign This Document</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md },
  center:  { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },

  loadingText: { marginTop: SPACING.md, color: COLORS.textMuted, fontFamily: FONTS.regular, fontSize: FONT_SIZE.sm },
  errorTitle:  { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, marginTop: SPACING.md, textAlign: 'center' },
  errorMsg:    { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.xs },
  retryBtn:    { marginTop: SPACING.md, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm },
  retryText:   { color: '#fff', fontFamily: FONTS.bold, fontSize: FONT_SIZE.sm },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOW.sm,
  },
  headerCard: { borderTopWidth: 3, borderTopColor: COLORS.primary },

  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  docTypePill: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.sm, paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  docTypePillText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.primary, letterSpacing: 1 },
  stagePill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: SPACING.sm, paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  stagePillDone:     { backgroundColor: '#D1FAE5' },
  stagePillText:     { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: '#92400E' },
  stagePillTextDone: { color: '#065F46' },

  docTitle:    { fontSize: FONT_SIZE.xl, fontFamily: FONTS.bold, color: COLORS.text, lineHeight: 28, marginBottom: SPACING.md },
  docDescription: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: SPACING.sm, lineHeight: 20 },

  metaGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  metaItem:  { minWidth: '45%', flex: 1 },
  metaLabel: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginBottom: 2 },
  metaValue: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.text },
  metaAmount:{ color: COLORS.primary, fontFamily: FONTS.bold },

  sectionTitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text, marginBottom: SPACING.md },

  // Chain
  stepRow:  { flexDirection: 'row', minHeight: 48 },
  stepLeft: { alignItems: 'center', width: 28, marginRight: SPACING.sm },
  stepDot:  { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  stepDotSigned:  { backgroundColor: COLORS.success },
  stepDotCurrent: { backgroundColor: COLORS.primary },
  stepDotPending: { backgroundColor: COLORS.border, borderWidth: 2, borderColor: COLORS.border },
  stepLine: { flex: 1, width: 2, backgroundColor: COLORS.border, marginVertical: 2 },
  stepLineSigned: { backgroundColor: COLORS.success },
  stepBody:        { flex: 1, paddingBottom: SPACING.md, justifyContent: 'center' },
  stepBodyCurrent: { backgroundColor: COLORS.primary + '0D', borderRadius: RADIUS.sm, padding: SPACING.sm, marginLeft: -SPACING.xs },
  stepLabel:        { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.text },
  stepLabelCurrent: { color: COLORS.primary },
  stepSub: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: 2 },

  // Items
  itemRow:       { paddingVertical: SPACING.sm, flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  itemRowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  itemMain:  { flex: 1 },
  itemName:  { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.text },
  itemDesc:  { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: 2 },
  itemQty:   { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: 4 },
  itemTotal: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text },
  totalRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1.5, borderTopColor: COLORS.border, paddingTop: SPACING.sm, marginTop: SPACING.xs },
  totalLabel: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text },
  totalValue: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.primary },

  // Logs
  logRow:       { flexDirection: 'row', gap: SPACING.sm, paddingVertical: SPACING.sm },
  logRowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  logIcon:   { paddingTop: 2 },
  logBody:   { flex: 1 },
  logTop:    { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginBottom: 2 },
  logStage:  { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.text, flex: 1 },
  logBadge:  { paddingHorizontal: 6, paddingVertical: 2, borderRadius: RADIUS.full },
  logBadgeText: { fontSize: 10, fontFamily: FONTS.bold },
  logSigner: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.text },
  logDate:   { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: 1 },
  logRemarks:{ fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: 4, fontStyle: 'italic' },

  // Action bar
  actionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderTopWidth: 1, borderTopColor: COLORS.border,
    ...SHADOW.lg,
  },
  printBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, borderWidth: 1.5, borderColor: COLORS.primary,
    borderRadius: RADIUS.md, paddingVertical: 10, marginBottom: SPACING.sm,
  },
  printBtnText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.primary },
  signBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md, paddingVertical: 14,
  },
  signBtnText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: '#fff' },
});
