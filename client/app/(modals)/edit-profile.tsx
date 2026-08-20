import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
  ScrollView, Alert, KeyboardAvoidingView, Platform, StyleSheet, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../store';
import apiClient from '../../services/apiClient';
import { mapApiUser } from '../../services/apiMappers';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS } from '../../constants/theme';

/* ── Module-level field component ── */
interface FieldProps {
  label: string; placeholder: string; value: string;
  onChangeText: (v: string) => void; keyboardType?: any; editable?: boolean;
}
const Field = React.memo(({ label, placeholder, value, onChangeText, keyboardType = 'default', editable = true }: FieldProps) => (
  <View style={styles.inputGroup}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={styles.input}
      placeholder={placeholder}
      placeholderTextColor={COLORS.border}
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      editable={editable}
      autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
    />
  </View>
));

const ROLE_COLOR: Record<string, string> = {
  owner: '#F59E0B', trainer: '#22C55E', member: '#FF6B00',
  independent: '#A855F7', admin: '#EF4444',
};

export default function EditProfileModal() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
  });
  const [avatar, setAvatar] = useState<string | null>(user?.profileImage ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  /* stable callbacks */
  const setName = useCallback((v: string) => setForm((f) => ({ ...f, name: v })), []);
  const setPhone = useCallback((v: string) => setForm((f) => ({ ...f, phone: v })), []);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow access to your photo library to change your profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const base64 = result.assets[0].base64;
      const uri = result.assets[0].uri;
      if (base64) {
        const dataUri = `data:image/jpeg;base64,${base64}`;
        setAvatar(dataUri);
      } else {
        setAvatar(uri);
      }
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow camera access to take a profile photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const base64 = result.assets[0].base64;
      if (base64) setAvatar(`data:image/jpeg;base64,${base64}`);
      else setAvatar(result.assets[0].uri);
    }
  };

  const handlePickAvatar = () => {
    Alert.alert('Profile Picture', 'Choose an option', [
      { text: 'Camera', onPress: takePhoto },
      { text: 'Photo Library', onPress: pickImage },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setError('Name is required'); return; }
    setSaving(true); setError('');
    try {
      const response = await apiClient.put('/auth/profile', {
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        profileImage: avatar ?? undefined,
      });
      const updatedUser = mapApiUser(response.data as Record<string, any>);
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      useAuthStore.setState({ user: updatedUser });
      Alert.alert('Saved', 'Profile updated!');
      router.back();
    } catch (e: any) {
      setError(e.response?.data?.error || e.message || 'Failed to update profile');
    } finally { setSaving(false); }
  };

  const roleColor = ROLE_COLOR[user?.role ?? 'independent'] ?? COLORS.accent;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Edit Profile</Text>
              <Text style={styles.subtitle}>Update your personal details</Text>
            </View>
            <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
              <FontAwesome name="times" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Avatar picker */}
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            <TouchableOpacity onPress={handlePickAvatar} activeOpacity={0.8}>
              <View style={[styles.avatarContainer, { borderColor: roleColor }]}>
                {avatar ? (
                  <Image source={{ uri: avatar }} style={styles.avatarImage} />
                ) : (
                  <FontAwesome name="user" size={40} color={roleColor} />
                )}
                <View style={[styles.cameraBadge, { backgroundColor: roleColor }]}>
                  <FontAwesome name="camera" size={11} color="white" />
                </View>
              </View>
            </TouchableOpacity>
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 10 }}>
              Tap to change photo
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <FontAwesome name="exclamation-circle" size={14} color={COLORS.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Form fields */}
          <View style={styles.card}>
            <Field label="Full Name *" placeholder="Your name" value={form.name} onChangeText={setName} editable={!saving} />
            <Field label="Phone Number" placeholder="+1 234 567 8901" value={form.phone} onChangeText={setPhone} keyboardType="phone-pad" editable={!saving} />

            {/* Email (read-only) */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={[styles.input, { justifyContent: 'center', borderColor: COLORS.border + '60' }]}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 15 }}>{user?.email}</Text>
              </View>
            </View>

            {/* Role (read-only) */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Role</Text>
              <View style={[styles.input, { justifyContent: 'center', borderColor: COLORS.border + '60', flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: roleColor }} />
                <Text style={{ color: roleColor, fontWeight: '700', textTransform: 'capitalize' }}>{user?.role}</Text>
              </View>
            </View>
          </View>

          {/* Buttons */}
          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            style={[styles.primaryButton, saving && { opacity: 0.7 }]}>
            {saving ? <ActivityIndicator color="white" /> : <Text style={styles.primaryButtonText}>Save Changes</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.back()} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bgPrimary },
  scrollContent: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
  title: { color: COLORS.textPrimary, fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { color: COLORS.textSecondary, fontSize: 14, marginTop: 2 },
  closeBtn: { backgroundColor: COLORS.card, width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border },

  avatarContainer: {
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 3, backgroundColor: COLORS.cardAlt,
    alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'visible',
  },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 30, height: 30, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: COLORS.bgPrimary,
  },

  errorBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.dangerBg, borderRadius: 12, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: COLORS.danger + '40', gap: 8 },
  errorText: { color: COLORS.danger, fontWeight: '600', fontSize: 14 },

  card: { backgroundColor: COLORS.card, borderRadius: 24, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: COLORS.border },
  inputGroup: { marginBottom: 18 },
  label: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '800', marginBottom: 8, letterSpacing: 1, textTransform: 'uppercase' },
  input: { backgroundColor: COLORS.inputBg, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: COLORS.textPrimary, borderWidth: 1, borderColor: COLORS.border, fontSize: 16 },

  primaryButton: { backgroundColor: COLORS.accent, borderRadius: 18, paddingVertical: 18, alignItems: 'center', shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  primaryButtonText: { color: '#fff', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
  secondaryButton: { paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  secondaryButtonText: { color: COLORS.textSecondary, fontWeight: '700', fontSize: 15 },
});
