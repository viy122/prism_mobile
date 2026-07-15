import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/AuthContext';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOW, FONTS } from '@/src/theme';

const DEMO_ACCOUNTS = [
  { label: 'Office Head / Dean', sub: 'College of Engineering', email: 'msantos@bsu.edu.ph', avatar: require('@/assets/images/user1.png') },
  { label: 'Office Head / Dean', sub: 'College of Business Administration', email: 'jdelacruz@bsu.edu.ph', avatar: require('@/assets/images/user2.png') },
  { label: 'Vice Chancellor', sub: 'Office of the Vice Chancellor', email: 'jreyes@bsu.edu.ph', avatar: require('@/assets/images/user3.png') },
  { label: 'Finance Office', sub: 'Budget Office', email: 'agarcia@bsu.edu.ph', avatar: null },
  { label: 'System Administrator', sub: 'ICT Office', email: 'admin@bsu.edu.ph', avatar: null },
];

export default function LoginScreen() {
  const { login, isLoading, error } = useAuth();
  const router = useRouter();
  const [email, setEmail]           = useState('msantos@bsu.edu.ph');
  const [password, setPassword]     = useState('prism2025');
  const [showPassword, setShowPassword]   = useState(false);
  const [focusedField, setFocusedField]   = useState<string | null>(null);
  const [showDemoModal, setShowDemoModal] = useState(false);

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      setShowDemoModal(true);
      return;
    }
    const ok = await login(email.trim(), password);
    if (ok) router.replace('/(app)');
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setShowDemoModal(false);
    const ok = await login(demoEmail, 'prism2025');
    if (ok) router.replace('/(app)');
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* ── Full-screen crimson background ── */}
      <View style={styles.background}>
        <View style={styles.circle1} />
        <View style={styles.circle2} />
        <View style={styles.circle3} />

        {/* ── Brand section ── */}
        <View style={styles.brandSection}>
          <Image source={require('@/assets/images/bsulogo.png')} style={styles.bsuLogo} resizeMode="contain" />
          <Text style={styles.prismText}>PRISM</Text>
          <View style={styles.goldRule} />
          <Text style={styles.brandName}>BatStateU TNEU ARASOF-Nasugbu</Text>
          <Text style={styles.brandSub}>Procurement Information System Management</Text>
        </View>
      </View>

      {/* ── Login card (bottom) ── */}
      <View style={styles.card}>
        <View style={styles.cardHandle} />

        <Text style={styles.cardTitle}>Sign In</Text>
        <Text style={styles.cardSubtitle}>Enter your university credentials to continue</Text>

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={14} color={COLORS.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Email */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Email</Text>
          <View style={[styles.inputRow, focusedField === 'email' && styles.inputRowFocused]}>
            <Ionicons
              name="mail-outline"
              size={16}
              color={focusedField === 'email' ? COLORS.primary : COLORS.textMuted}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Enter email address"
              placeholderTextColor={COLORS.textDisabled}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="next"
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
            />
          </View>
        </View>

        {/* Password */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Password</Text>
          <View style={[styles.inputRow, focusedField === 'pass' && styles.inputRowFocused]}>
            <Ionicons
              name="lock-closed-outline"
              size={16}
              color={focusedField === 'pass' ? COLORS.primary : COLORS.textMuted}
              style={styles.inputIcon}
            />
            <TextInput
              style={[styles.input, { paddingRight: 44 }]}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              placeholderTextColor={COLORS.textDisabled}
              secureTextEntry={!showPassword}
              returnKeyType="done"
              onSubmitEditing={handleSignIn}
              onFocus={() => setFocusedField('pass')}
              onBlur={() => setFocusedField(null)}
            />
            <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={17} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.signInBtn, isLoading && styles.signInBtnLoading]}
          onPress={handleSignIn}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          {isLoading
            ? <ActivityIndicator color={COLORS.white} size="small" />
            : <>
                <Text style={styles.signInBtnText}>Sign In</Text>
                <Ionicons name="arrow-forward" size={17} color={COLORS.white} />
              </>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setShowDemoModal(true)} style={styles.demoLink}>
          <Text style={styles.demoLinkText}>View demo accounts</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>PRISM v1.0 · Batangas State University</Text>
      </View>

      {/* ── Demo Accounts Modal ── */}
      <Modal
        visible={showDemoModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDemoModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowDemoModal(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Demo Accounts</Text>
                <Text style={styles.modalSubtitle}>Password for all: <Text style={styles.passHighlight}>prism2025</Text></Text>
              </View>
              <TouchableOpacity onPress={() => setShowDemoModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {DEMO_ACCOUNTS.map(acc => (
                <TouchableOpacity
                  key={acc.email}
                  style={styles.demoRow}
                  onPress={() => handleDemoLogin(acc.email)}
                  disabled={isLoading}
                  activeOpacity={0.7}
                >
                  <View style={styles.demoAvatar}>
                    {acc.avatar
                      ? <Image source={acc.avatar} style={styles.demoAvatarImg} resizeMode="cover" />
                      : <Ionicons name="person" size={18} color={COLORS.white} />
                    }
                  </View>
                  <View style={styles.demoInfo}>
                    <Text style={styles.demoLabel}>{acc.label}</Text>
                    <Text style={styles.demoSub}>{acc.sub}</Text>
                    <Text style={styles.demoEmail}>{acc.email}</Text>
                  </View>
                  <View style={styles.demoArrow}>
                    <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
                  </View>
                </TouchableOpacity>
              ))}
              <View style={{ height: SPACING.xl }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.primary },

  background: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(255,255,255,0.04)',
    top: -60,
    right: -80,
  },
  circle2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: 40,
    left: -50,
  },
  circle3: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.gold,
    opacity: 0.08,
    top: 80,
    left: 30,
  },

  brandSection: {
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
  },
  bsuLogo: {
    width: 100,
    height: 100,
    marginBottom: SPACING.xs,
  },
  prismText: {
    fontSize: 42,
    fontFamily: FONTS.black,
    color: COLORS.white,
    letterSpacing: 8,
  },
  goldRule: {
    height: 2,
    width: 60,
    backgroundColor: COLORS.gold,
    borderRadius: 1,
    marginVertical: SPACING.xs,
  },
  brandName: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  brandSub: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    lineHeight: 17,
  },

  card: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    ...SHADOW.lg,
  },
  cardHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: FONT_SIZE.xxl,
    fontFamily: FONTS.extrabold,
    color: COLORS.primary,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.danger,
  },
  errorText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.dangerText,
    flex: 1,
  },
  fieldGroup: { marginBottom: SPACING.md },
  fieldLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.textSecondary,
    marginBottom: 7,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceAlt,
  },
  inputRowFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  inputIcon: { marginLeft: 14, marginRight: 8 },
  input: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    paddingRight: SPACING.md,
  },
  eyeBtn: { padding: 13 },

  signInBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
    ...SHADOW.lg,
  },
  signInBtnLoading: { opacity: 0.7 },
  signInBtnText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.white,
    letterSpacing: 0.3,
  },
  demoLink: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    marginTop: SPACING.xs,
  },
  demoLinkText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.semibold,
    color: COLORS.primary,
  },
  footer: {
    textAlign: 'center',
    fontSize: FONT_SIZE.xs,
    color: COLORS.textDisabled,
    marginTop: SPACING.xs,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    maxHeight: '80%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.extrabold,
    color: COLORS.text,
  },
  modalSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  passHighlight: {
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: SPACING.md,
  },
  demoAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  demoAvatarImg: { width: 44, height: 44, borderRadius: 22 },
  demoInfo: { flex: 1 },
  demoLabel: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  demoSub: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  demoEmail: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.primary,
    fontFamily: FONTS.semibold,
    marginTop: 1,
  },
  demoArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
