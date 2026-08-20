import React, { useState, memo, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
  ScrollView, Alert, KeyboardAvoidingView, Platform, StyleSheet
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import apiClient from '../../services/apiClient';
import { COLORS } from '../../constants/theme';

/* ── Refined Password Field ── */
const PwField = memo(({ label, value, onChangeText, show, onToggle, editable = true }: PwFieldProps) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <View style={styles.inputWrapper}>
      <TextInput
        style={styles.textInput}
        placeholder={label}
        placeholderTextColor={COLORS.textSecondary + '80'}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!show}
        editable={editable}
        autoCapitalize="none"
      />
      <TouchableOpacity onPress={onToggle} style={styles.eyeIcon} hitSlop={8}>
        <FontAwesome name={show ? 'eye-slash' : 'eye'} size={16} color={COLORS.textSecondary} />
      </TouchableOpacity>
    </View>
  </View>
));

/* ── Refined Plain Password Field ── */
const PlainPwField = memo(({ label, placeholder, value, onChangeText, editable = true }: PlainFieldProps) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput
      style={[styles.textInput, styles.inputWrapper, { paddingHorizontal: 16 }]}
      placeholder={placeholder}
      placeholderTextColor={COLORS.textSecondary + '80'}
      value={value}
      onChangeText={onChangeText}
      secureTextEntry
      editable={editable}
      autoCapitalize="none"
    />
  </View>
));

export default function ChangePasswordModal() {
  const router = useRouter();
  const [form, setForm] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const setOld = useCallback((v: string) => setForm((f) => ({ ...f, oldPassword: v })), []);
  const setNew = useCallback((v: string) => setForm((f) => ({ ...f, newPassword: v })), []);
  const setConfirm = useCallback((v: string) => setForm((f) => ({ ...f, confirm: v })), []);
  const toggleOld = useCallback(() => setShowOld((s) => !s), []);
  const toggleNew = useCallback(() => setShowNew((s) => !s), []);

  const handleSave = async () => {
    if (!form.oldPassword || !form.newPassword || !form.confirm) {
      setError('All fields are required'); return;
    }
    if (form.newPassword.length < 6) {
      setError('New password must be at least 6 characters'); return;
    }
    if (form.newPassword !== form.confirm) {
      setError('Passwords do not match'); return;
    }
    setSaving(true); setError('');
    try {
      await apiClient.post('/auth/change-password', {
        oldPassword: form.oldPassword,
        newPassword: form.newPassword,
      });
      Alert.alert('Done', 'Password changed!', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      setError(e.response?.data?.error || e.message || 'Failed to change password');
    } finally { setSaving(false); }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Change Password</Text>
              <Text style={styles.headerSubtitle}>Keep your account secure</Text>
            </View>
            <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
              <FontAwesome name="times" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Error Message */}
          {error ? (
            <View style={styles.errorBox}>
              <FontAwesome name="exclamation-circle" size={16} color={COLORS.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Form Card */}
          <View style={styles.card}>
            <PwField label="Current Password" value={form.oldPassword} onChangeText={setOld} show={showOld} onToggle={toggleOld} editable={!saving} />
            <PwField label="New Password" value={form.newPassword} onChangeText={setNew} show={showNew} onToggle={toggleNew} editable={!saving} />
            <PlainPwField label="Confirm New Password" placeholder="Repeat new password" value={form.confirm} onChangeText={setConfirm} editable={!saving} />
          </View>

          {/* Action Buttons */}
          <View style={styles.footer}>
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={[styles.primaryButton, saving && { opacity: 0.7 }]}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>Update Password</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.back()} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20, // Clean top spacing
    paddingBottom: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 2,
  },
  closeBtn: {
    backgroundColor: COLORS.card,
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.danger + '40',
    gap: 10,
  },
  errorText: {
    color: COLORS.danger,
    fontWeight: '600',
    fontSize: 14,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 20,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  eyeIcon: {
    paddingHorizontal: 16,
  },
  footer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  secondaryButton: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
    fontSize: 15,
  },
});