import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { MOCK_MARKET_RESULTS, MOCK_PROPOSALS, formatCurrency } from '@/src/data/mockData';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';
import type { MarketSearchResult } from '@/src/types';

const CATEGORIES = ['All', 'IT Equipment', 'Networking', 'Software', 'Furniture', 'AV Equipment', 'Safety'];

const MATCH_STYLES: Record<string, { color: string; bg: string }> = {
  matched: { color: COLORS.success, bg: COLORS.successLight },
  partial: { color: COLORS.warning, bg: COLORS.warningLight },
  unmatched: { color: COLORS.danger, bg: COLORS.dangerLight },
};

export default function MarketScopingScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<MarketSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedRefs, setSelectedRefs] = useState<number[]>([]);
  const [showAttach, setShowAttach] = useState(false);
  const [selectedProposalItemId, setSelectedProposalItemId] = useState<number | null>(null);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      Alert.alert('Search Required', 'Please enter an item name to search.');
      return;
    }
    setIsSearching(true);
    setHasSearched(false);
    setResults([]);
    setSelectedRefs([]);

    // Simulate AI market scoping
    await new Promise((r) => setTimeout(r, 1500));

    let found = [...MOCK_MARKET_RESULTS];

    if (maxPrice.trim()) {
      const max = parseFloat(maxPrice.replace(/,/g, ''));
      if (!isNaN(max)) {
        found = found.filter((r) => r.price <= max);
      }
    }

    setResults(found);
    setHasSearched(true);
    setIsSearching(false);
  };

  const toggleSelect = (id: number) => {
    setSelectedRefs((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  };

  const handleAttach = () => {
    if (selectedRefs.length === 0) {
      Alert.alert('No References Selected', 'Please select at least one market reference to attach.');
      return;
    }
    setShowAttach(true);
  };

  const confirmAttach = (itemId: number) => {
    setShowAttach(false);
    Alert.alert(
      'References Attached',
      `${selectedRefs.length} market reference(s) have been attached to the selected proposal item.`,
      [{ text: 'OK', onPress: () => { setSelectedRefs([]); } }]
    );
  };

  const proposalItems = MOCK_PROPOSALS
    .filter((p) => p.status === 'draft')
    .flatMap((p) => p.items.map((item) => ({ ...item, proposalCode: p.code })));

  const avgPrice = results.length > 0
    ? results.reduce((s, r) => s + r.price, 0) / results.length
    : 0;
  const minPrice = results.length > 0 ? Math.min(...results.map((r) => r.price)) : 0;
  const maxResultPrice = results.length > 0 ? Math.max(...results.map((r) => r.price)) : 0;

  return (
    <View style={styles.screen}>
      <AppHeader title="Market Scoping" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Search Panel */}
        <View style={styles.searchPanel}>
          <Text style={styles.panelTitle}>Item Search</Text>
          <Text style={styles.panelSubtitle}>Search for supplier prices and market references</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Item Name / Description</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="search-outline" size={18} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="e.g. Desktop Computer Core i7"
                placeholderTextColor={COLORS.textMuted}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Max Budget (PHP, optional)</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.currencyPrefix}>₱</Text>
              <TextInput
                style={[styles.input, { paddingLeft: SPACING.xs }]}
                value={maxPrice}
                onChangeText={setMaxPrice}
                placeholder="e.g. 50000"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="numeric"
                returnKeyType="done"
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catContainer}
          >
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.catChip, category === cat && styles.catChipActive]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[styles.catChipText, category === cat && styles.catChipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={[styles.searchBtn, isSearching && styles.searchBtnDisabled]}
            onPress={handleSearch}
            disabled={isSearching}
            activeOpacity={0.8}
          >
            {isSearching ? (
              <View style={styles.searchBtnContent}>
                <ActivityIndicator color={COLORS.white} size="small" />
                <Text style={styles.searchBtnText}>Scanning market sources...</Text>
              </View>
            ) : (
              <View style={styles.searchBtnContent}>
                <Ionicons name="search-outline" size={18} color={COLORS.white} />
                <Text style={styles.searchBtnText}>Run Market Scoping</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Results */}
        {hasSearched && (
          <>
            {/* Price Summary */}
            {results.length > 0 && (
              <View style={styles.priceSummary}>
                <View style={styles.priceCard}>
                  <Text style={styles.priceLabel}>Lowest</Text>
                  <Text style={[styles.priceValue, { color: COLORS.success }]}>{formatCurrency(minPrice)}</Text>
                </View>
                <View style={[styles.priceCard, styles.priceCardMain]}>
                  <Text style={[styles.priceLabel, { color: COLORS.white }]}>Average</Text>
                  <Text style={[styles.priceValue, { color: COLORS.white }]}>{formatCurrency(avgPrice)}</Text>
                </View>
                <View style={styles.priceCard}>
                  <Text style={styles.priceLabel}>Highest</Text>
                  <Text style={[styles.priceValue, { color: COLORS.danger }]}>{formatCurrency(maxResultPrice)}</Text>
                </View>
              </View>
            )}

            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>
                {results.length} result{results.length !== 1 ? 's' : ''} found
              </Text>
              {selectedRefs.length > 0 && (
                <Text style={styles.selectedCount}>{selectedRefs.length} selected</Text>
              )}
            </View>

            {results.length === 0 ? (
              <View style={styles.noResults}>
                <Ionicons name="search-outline" size={40} color={COLORS.textMuted} />
                <Text style={styles.noResultsText}>No matching results found</Text>
                <Text style={styles.noResultsHint}>Try a different keyword or relax the price filter</Text>
              </View>
            ) : (
              results.map((result) => {
                const isSelected = selectedRefs.includes(result.id);
                const matchStyle = MATCH_STYLES[result.match_status] ?? MATCH_STYLES.partial;
                return (
                  <TouchableOpacity
                    key={result.id}
                    style={[styles.resultCard, isSelected && styles.resultCardSelected]}
                    onPress={() => toggleSelect(result.id)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.resultHeader}>
                      <View style={styles.resultHeaderLeft}>
                        <Text style={styles.resultSupplier}>{result.supplier_name}</Text>
                        <View style={[styles.matchBadge, { backgroundColor: matchStyle.bg }]}>
                          <Ionicons
                            name={result.match_status === 'matched' ? 'checkmark-circle' : result.match_status === 'partial' ? 'ellipse-outline' : 'close-circle'}
                            size={11}
                            color={matchStyle.color}
                          />
                          <Text style={[styles.matchText, { color: matchStyle.color }]}>
                            {result.match_status}
                          </Text>
                        </View>
                      </View>
                      <View style={[styles.selectCircle, isSelected && styles.selectCircleActive]}>
                        {isSelected && <Ionicons name="checkmark" size={14} color={COLORS.white} />}
                      </View>
                    </View>

                    <Text style={styles.resultTitle}>{result.title}</Text>

                    <View style={styles.resultSpecRow}>
                      <Ionicons name="list-outline" size={12} color={COLORS.textMuted} />
                      <Text style={styles.resultSpec} numberOfLines={2}>{result.specifications}</Text>
                    </View>

                    <View style={styles.resultFooter}>
                      <Text style={styles.resultPrice}>{formatCurrency(result.price)}</Text>
                      <View style={styles.resultMeta}>
                        <View style={styles.sourceChip}>
                          <Text style={styles.sourceText}>{result.source_type}</Text>
                        </View>
                        <Text style={styles.resultDate}>{result.date_accessed}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Attach Button */}
      {selectedRefs.length > 0 && (
        <View style={styles.attachBar}>
          <TouchableOpacity style={styles.attachBtn} onPress={handleAttach} activeOpacity={0.8}>
            <Ionicons name="link-outline" size={18} color={COLORS.white} />
            <Text style={styles.attachBtnText}>
              Attach {selectedRefs.length} Reference{selectedRefs.length !== 1 ? 's' : ''} to Proposal Item
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Attach Modal */}
      {showAttach && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Attach to Proposal Item</Text>
            <Text style={styles.modalSubtitle}>
              Select a draft proposal item to attach the {selectedRefs.length} selected reference{selectedRefs.length !== 1 ? 's' : ''}:
            </Text>
            <ScrollView style={styles.itemPickerList} showsVerticalScrollIndicator={false}>
              {proposalItems.length === 0 ? (
                <Text style={styles.noItemsText}>No draft proposal items found.</Text>
              ) : (
                proposalItems.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.itemPickerRow, selectedProposalItemId === item.id && styles.itemPickerRowSelected]}
                    onPress={() => setSelectedProposalItemId(item.id)}
                  >
                    <View style={styles.itemPickerInfo}>
                      <Text style={styles.itemPickerName}>{item.name}</Text>
                      <Text style={styles.itemPickerMeta}>{item.proposalCode} · {formatCurrency(item.estimated_total_cost)}</Text>
                    </View>
                    {selectedProposalItemId === item.id && (
                      <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowAttach(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirm, { backgroundColor: selectedProposalItemId ? COLORS.primary : COLORS.border }]}
                onPress={() => selectedProposalItemId && confirmAttach(selectedProposalItemId)}
                disabled={!selectedProposalItemId}
              >
                <Text style={styles.modalConfirmText}>Attach</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },

  searchPanel: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    margin: SPACING.md,
    borderRadius: RADIUS.lg,
    ...SHADOW.md,
  },
  panelTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text },
  panelSubtitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginBottom: SPACING.md },

  inputGroup: { marginBottom: SPACING.md },
  inputLabel: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.text, marginBottom: SPACING.xs },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceAlt,
  },
  inputIcon: { marginLeft: SPACING.md },
  currencyPrefix: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.semibold,
    color: COLORS.textSecondary,
    marginLeft: SPACING.md,
  },
  input: {
    flex: 1,
    height: 44,
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    paddingHorizontal: SPACING.sm,
  },

  catContainer: { gap: SPACING.xs, paddingBottom: SPACING.sm, paddingTop: 4 },
  catChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  catChipText: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, fontFamily: FONTS.semibold },
  catChipTextActive: { color: COLORS.white },

  searchBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
    ...SHADOW.sm,
  },
  searchBtnDisabled: { opacity: 0.75 },
  searchBtnContent: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  searchBtnText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.white },

  priceSummary: {
    flexDirection: 'row',
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  priceCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    ...SHADOW.sm,
  },
  priceCardMain: { backgroundColor: COLORS.primary },
  priceLabel: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, fontFamily: FONTS.semibold, marginBottom: 2 },
  priceValue: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.text },

  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  resultsTitle: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.text },
  selectedCount: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.primary,
    fontFamily: FONTS.bold,
    backgroundColor: COLORS.primaryFaded,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },

  noResults: { alignItems: 'center', paddingVertical: SPACING.xxl, gap: SPACING.sm },
  noResultsText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.semibold, color: COLORS.textSecondary },
  noResultsHint: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center' },

  resultCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    ...SHADOW.sm,
  },
  resultCardSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryFaded },

  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs,
  },
  resultHeaderLeft: { flex: 1, gap: SPACING.xs },
  resultSupplier: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.text },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    alignSelf: 'flex-start',
  },
  matchText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, textTransform: 'capitalize' },
  selectCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
  selectCircleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },

  resultTitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.text, marginBottom: SPACING.xs },
  resultSpecRow: { flexDirection: 'row', gap: SPACING.xs, marginBottom: SPACING.sm, alignItems: 'flex-start' },
  resultSpec: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary, flex: 1, lineHeight: 16 },

  resultFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  resultPrice: { fontSize: FONT_SIZE.xl, fontFamily: FONTS.extrabold, color: COLORS.primary },
  resultMeta: { alignItems: 'flex-end', gap: 3 },
  sourceChip: {
    backgroundColor: COLORS.infoLight,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  sourceText: { fontSize: FONT_SIZE.xs, color: COLORS.info, fontFamily: FONTS.semibold },
  resultDate: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },

  attachBar: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  attachBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    ...SHADOW.sm,
  },
  attachBtnText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.white },

  modalOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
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
    maxHeight: '70%',
    ...SHADOW.lg,
  },
  modalTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, marginBottom: SPACING.xs },
  modalSubtitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginBottom: SPACING.md },
  itemPickerList: { maxHeight: 200, marginBottom: SPACING.md },
  noItemsText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center', padding: SPACING.md },
  itemPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xs,
  },
  itemPickerRowSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryFaded },
  itemPickerInfo: { flex: 1 },
  itemPickerName: { fontSize: FONT_SIZE.md, fontFamily: FONTS.semibold, color: COLORS.text },
  itemPickerMeta: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginTop: 2 },
  modalButtons: { flexDirection: 'row', gap: SPACING.sm },
  modalCancel: {
    flex: 1, padding: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, alignItems: 'center',
  },
  modalCancelText: { fontSize: FONT_SIZE.md, fontFamily: FONTS.semibold, color: COLORS.textSecondary },
  modalConfirm: { flex: 1, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center' },
  modalConfirmText: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.white },
});
