import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '@/src/components/AppHeader';
import { useAuth } from '@/src/context/AuthContext';
import { API_BASE_URL } from '@/src/config/api';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';

export default function ScanPRScreen() {
  const { id, pr_number } = useLocalSearchParams<{ id: string; pr_number: string }>();
  const { user, token }   = useAuth();
  const navigation        = useNavigation();

  const [imageUri, setImageUri]   = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const pickFromCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera access is needed to take a photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: 'images',
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Photo library access is needed to choose a photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const handleUpload = async () => {
    if (!imageUri) return;
    setUploading(true);
    try {
      const formData = new FormData();
      const filename = imageUri.split('/').pop() ?? 'scan.jpg';
      const ext      = filename.split('.').pop()?.toLowerCase() ?? 'jpg';
      const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';
      formData.append('scan', { uri: imageUri, name: filename, type: mimeType } as any);

      const res = await fetch(`${API_BASE_URL}/pr/${id}/scan`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        Alert.alert('Upload Failed', data.message ?? 'Something went wrong. Please try again.');
        return;
      }
      Alert.alert(
        'Scan Uploaded',
        `PR scan uploaded successfully by ${data.uploader} on ${data.uploaded_at}.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch {
      Alert.alert('Error', 'Cannot connect to server. Check your network and try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Upload PR Scan" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* PR info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="receipt-outline" size={16} color={COLORS.primary} />
            <Text style={styles.infoLabel}>PR Number</Text>
            <Text style={styles.infoValue}>{pr_number}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={16} color={COLORS.primary} />
            <Text style={styles.infoLabel}>Uploader</Text>
            <Text style={styles.infoValue}>{user?.name}</Text>
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.instructionCard}>
          <View style={styles.instructionHeader}>
            <Ionicons name="information-circle-outline" size={18} color={COLORS.info} />
            <Text style={styles.instructionTitle}>Photo Guidelines</Text>
          </View>
          <Text style={styles.instructionItem}>• Lay the document flat on a well-lit surface</Text>
          <Text style={styles.instructionItem}>• Make sure all signatures are clearly visible</Text>
          <Text style={styles.instructionItem}>• Ensure the entire document fits within the frame</Text>
          <Text style={styles.instructionItem}>• Avoid shadows and glare on the document</Text>
        </View>

        {/* Image preview */}
        {imageUri ? (
          <View style={styles.previewContainer}>
            <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="contain" />
            <TouchableOpacity style={styles.retakeBtn} onPress={() => setImageUri(null)}>
              <Ionicons name="refresh-outline" size={16} color={COLORS.primary} />
              <Text style={styles.retakeBtnText}>Retake / Choose Another</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.pickActions}>
            <TouchableOpacity style={styles.pickBtn} onPress={pickFromCamera} activeOpacity={0.8}>
              <View style={[styles.pickBtnIcon, { backgroundColor: COLORS.primaryFaded }]}>
                <Ionicons name="camera-outline" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.pickBtnLabel}>Take Photo</Text>
              <Text style={styles.pickBtnSub}>Use camera</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.pickBtn} onPress={pickFromGallery} activeOpacity={0.8}>
              <View style={[styles.pickBtnIcon, { backgroundColor: COLORS.infoLight }]}>
                <Ionicons name="images-outline" size={28} color={COLORS.info} />
              </View>
              <Text style={styles.pickBtnLabel}>Choose Photo</Text>
              <Text style={styles.pickBtnSub}>From gallery</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: SPACING.xl }} />
      </ScrollView>

      {/* Upload button */}
      {imageUri && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.uploadBtn, uploading && styles.uploadBtnDisabled]}
            onPress={handleUpload}
            disabled={uploading}
            activeOpacity={0.85}
          >
            {uploading
              ? <ActivityIndicator color={COLORS.white} size="small" />
              : <>
                  <Ionicons name="cloud-upload-outline" size={20} color={COLORS.white} />
                  <Text style={styles.uploadBtnText}>Confirm & Upload</Text>
                </>
            }
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, gap: SPACING.md },

  infoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    ...SHADOW.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  infoLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    width: 70,
  },
  infoValue: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    flex: 1,
  },

  instructionCard: {
    backgroundColor: COLORS.infoLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.info,
    gap: SPACING.xs,
  },
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  instructionTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.info,
  },
  instructionItem: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    lineHeight: 20,
  },

  pickActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  pickBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    ...SHADOW.sm,
  },
  pickBtnIcon: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickBtnLabel: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  pickBtnSub: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
  },

  previewContainer: {
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  preview: {
    width: '100%',
    height: 340,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceAlt,
  },
  retakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.sm,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryFaded,
  },
  retakeBtnText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.semibold,
    color: COLORS.primary,
  },

  footer: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  uploadBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    ...SHADOW.lg,
  },
  uploadBtnDisabled: { opacity: 0.7 },
  uploadBtnText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.white,
    letterSpacing: 0.3,
  },
});
