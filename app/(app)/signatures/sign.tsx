import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { API_BASE_URL } from '@/src/config/api';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';

type ThirdSigner = 'accounting' | 'vice_chancellor' | null;

export default function SignScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{
    docType: string;
    id: string;
    number: string;
    title: string;
    office: string;
    stageLabel: string;
    requiresThirdSignerChoice: string;
  }>();

  const requiresChoice = params.requiresThirdSignerChoice === 'true';

  const [photoUri, setPhotoUri]             = useState<string | null>(null);
  const [photoMime, setPhotoMime]           = useState<string>('image/jpeg');
  const [remarks, setRemarks]               = useState('');
  const [thirdSigner, setThirdSigner]       = useState<ThirdSigner>(null);
  const [loading, setLoading]               = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<{ photoPath: string; message: string } | null>(null);

  const pickImage = async (useCamera: boolean) => {
    const perm = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      Alert.alert('Permission required', useCamera ? 'Camera access is needed.' : 'Gallery access is needed.');
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.85 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.85 });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      setPhotoMime(result.assets[0].mimeType ?? 'image/jpeg');
      setPendingConfirm(null);
    }
  };

  const validate = (): string | null => {
    if (!photoUri) return 'Please take or select a photo of the signed document.';
    if (requiresChoice && !thirdSigner) return 'Please choose who signs next (Accounting or Vice Chancellor).';
    return null;
  };

  const submit = async () => {
    const err = validate();
    if (err) { Alert.alert('Missing info', err); return; }

    setLoading(true);
    try {
      const form = new FormData();
      const ext  = photoUri!.split('.').pop() ?? 'jpg';
      form.append('photo', { uri: photoUri!, type: photoMime, name: `signature.${ext}` } as any);
      if (remarks.trim()) form.append('remarks', remarks.trim());
      if (requiresChoice && thirdSigner) form.append('third_signer', thirdSigner);

      const res  = await fetch(`${API_BASE_URL}/sign/${params.docType}/${params.id}`, {
        method:  'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        body:    form,
      });
      const data = await res.json();

      if (!res.ok) {
        Alert.alert('Error', data.error ?? data.message ?? 'Signing failed.');
        return;
      }

      if (data.needsConfirmation) {
        setPendingConfirm({ photoPath: data.photoPath, message: data.message });
        return;
      }

      Alert.alert('Signed', `${params.number} has been signed and forwarded.`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert('Error', 'Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const confirmSign = async () => {
    if (!pendingConfirm) return;
    setLoading(true);
    try {
      const body: Record<string, string> = { photo_path: pendingConfirm.photoPath };
      if (remarks.trim()) body.remarks = remarks.trim();
      if (requiresChoice && thirdSigner) body.third_signer = thirdSigner;

      const res  = await fetch(`${API_BASE_URL}/sign/${params.docType}/${params.id}/confirm`, {
        method:  'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        Alert.alert('Error', data.error ?? data.message ?? 'Confirmation failed.');
        return;
      }

      Alert.alert('Signed', `${params.number} has been signed and forwarded.`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Error', 'Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Scan & Sign" onBack={() => router.back()} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Document info */}
        <View style={styles.docCard}>
          <Text style={styles.docNumber}>{params.number}</Text>
          <Text style={styles.docTitle}>{params.title}</Text>
          <View style={styles.docMeta}>
            <Ionicons name="business-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.docMetaText}>{params.office}</Text>
            <View style={styles.stagePill}>
              <Text style={styles.stagePillText}>{params.stageLabel}</Text>
            </View>
          </View>
        </View>

        {/* Scan section */}
        <Text style={styles.sectionLabel}>Scan Signed Document</Text>
        <Text style={styles.sectionHint}>Point your camera at the entire signed page. The system will check for your signature.</Text>

        {photoUri ? (
          <View style={styles.previewBox}>
            <Image source={{ uri: photoUri }} style={styles.preview} resizeMode="cover" />
            <TouchableOpacity style={styles.retakeBtn} onPress={() => { setPhotoUri(null); setPendingConfirm(null); }}>
              <Ionicons name="refresh-outline" size={14} color={COLORS.white} />
              <Text style={styles.retakeBtnText}>Rescan</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <TouchableOpacity style={styles.scanBtn} onPress={() => pickImage(true)} activeOpacity={0.8}>
              <View style={styles.scanIconCircle}>
                <Ionicons name="scan-outline" size={36} color={COLORS.primary} />
              </View>
              <Text style={styles.scanBtnLabel}>Scan Signed Document</Text>
              <Text style={styles.scanBtnSub}>Opens camera — point at the signed page</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.galleryLink} onPress={() => pickImage(false)} activeOpacity={0.7}>
              <Ionicons name="images-outline" size={14} color={COLORS.textMuted} />
              <Text style={styles.galleryLinkText}>Or choose from gallery</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Third signer choice */}
        {requiresChoice && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Who signs next?</Text>
            <Text style={styles.sectionHint}>Choose the 3rd signatory for this PR.</Text>
            <View style={styles.choiceRow}>
              {([
                { value: 'accounting',       label: 'Accounting Office', icon: 'calculator-outline' },
                { value: 'vice_chancellor',  label: 'Vice Chancellor',   icon: 'person-outline' },
              ] as const).map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.choiceBtn, thirdSigner === opt.value && styles.choiceBtnActive]}
                  onPress={() => setThirdSigner(opt.value)}
                  activeOpacity={0.75}
                >
                  <Ionicons name={opt.icon} size={18} color={thirdSigner === opt.value ? COLORS.white : COLORS.primary} />
                  <Text style={[styles.choiceBtnText, thirdSigner === opt.value && styles.choiceBtnTextActive]}>
                    {opt.label}
                  </Text>
                  {thirdSigner === opt.value && (
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.white} style={{ marginLeft: 'auto' }} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Remarks */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Remarks <Text style={styles.optional}>(optional)</Text></Text>
          <TextInput
            style={styles.remarksInput}
            multiline
            numberOfLines={3}
            placeholder="Add remarks or notes..."
            placeholderTextColor={COLORS.textMuted}
            value={remarks}
            onChangeText={setRemarks}
            textAlignVertical="top"
          />
        </View>

        {/* Confirmation needed banner */}
        {pendingConfirm && (
          <View style={styles.confirmBanner}>
            <Ionicons name="warning-outline" size={20} color="#92400E" />
            <View style={styles.confirmBannerText}>
              <Text style={styles.confirmBannerTitle}>No signature detected</Text>
              <Text style={styles.confirmBannerMsg}>{pendingConfirm.message}</Text>
            </View>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom action */}
      <View style={styles.actionBar}>
        {pendingConfirm ? (
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.warning }]} onPress={confirmSign} disabled={loading} activeOpacity={0.85}>
            {loading
              ? <ActivityIndicator color={COLORS.white} />
              : <>
                  <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.white} />
                  <Text style={styles.actionBtnText}>Confirm — Document is Signed</Text>
                </>
            }
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.actionBtn} onPress={submit} disabled={loading} activeOpacity={0.85}>
            {loading
              ? <ActivityIndicator color={COLORS.white} />
              : <>
                  <Ionicons name="create-outline" size={18} color={COLORS.white} />
                  <Text style={styles.actionBtnText}>Submit Scan</Text>
                </>
            }
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md },

  docCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    ...SHADOW.sm,
  },
  docNumber:   { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.textMuted, letterSpacing: 0.3, marginBottom: 2 },
  docTitle:    { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text, lineHeight: 24, marginBottom: SPACING.xs },
  docMeta:     { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, flexWrap: 'wrap' },
  docMetaText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  stagePill:   { backgroundColor: COLORS.primaryLight ?? '#EFF6FF', paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADIUS.full },
  stagePillText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.primary },

  sectionLabel: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text, marginBottom: 2 },
  sectionHint:  { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted, marginBottom: SPACING.sm },
  section:      { marginTop: SPACING.md },
  optional:     { fontFamily: FONTS.regular, color: COLORS.textMuted },

  scanBtn: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    marginBottom: SPACING.sm,
    ...SHADOW.sm,
  },
  scanIconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: COLORS.primaryLight ?? '#EFF6FF',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  scanBtnLabel: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: COLORS.primary, marginBottom: 4 },
  scanBtnSub:   { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },
  galleryLink:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginBottom: SPACING.md, paddingVertical: 6 },
  galleryLinkText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textMuted },

  previewBox: { borderRadius: RADIUS.md, overflow: 'hidden', marginBottom: SPACING.md, ...SHADOW.sm },
  preview:    { width: '100%', height: 220 },
  retakeBtn:  {
    position: 'absolute', bottom: SPACING.sm, right: SPACING.sm,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.sm, paddingVertical: 6,
  },
  retakeBtnText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.white },

  choiceRow: { gap: SPACING.sm },
  choiceBtn: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderWidth: 1.5, borderColor: COLORS.primary,
    borderRadius: RADIUS.md, padding: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  choiceBtnActive:     { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  choiceBtnText:       { fontSize: FONT_SIZE.sm, fontFamily: FONTS.semibold, color: COLORS.primary, flex: 1 },
  choiceBtnTextActive: { color: COLORS.white },

  remarksInput: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md,
    padding: SPACING.md, fontSize: FONT_SIZE.md, fontFamily: FONTS.regular,
    color: COLORS.text, backgroundColor: COLORS.surface, minHeight: 80,
  },

  confirmBanner: {
    flexDirection: 'row', gap: SPACING.sm, alignItems: 'flex-start',
    backgroundColor: '#FEF3C7', borderRadius: RADIUS.md,
    padding: SPACING.md, marginTop: SPACING.md,
    borderLeftWidth: 3, borderLeftColor: '#F59E0B',
  },
  confirmBannerText:  { flex: 1 },
  confirmBannerTitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: '#92400E', marginBottom: 2 },
  confirmBannerMsg:   { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: '#92400E', lineHeight: 18 },

  actionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.surface, padding: SPACING.md,
    borderTopWidth: 1, borderTopColor: COLORS.border, ...SHADOW.lg,
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md, paddingVertical: 14,
  },
  actionBtnText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.white },
});
