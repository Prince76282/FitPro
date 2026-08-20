import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, ScrollView, Image, StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, Link } from 'expo-router';
import { useAuthStore } from '../../store';
import { USER_ROLES } from '../../constants';

const C = {
  bg: '#0A1F44', card: '#0F2552', cardAlt: '#112960',
  accent: '#FF6B00', primary: '#FFFFFF', secondary: '#B0B8D1',
  border: '#1A3366', inputBg: '#091833',
  danger: '#EF4444', dangerBg: '#3B0A0A',
};

export default function SignupScreen() {
  const router = useRouter();
  const { signup, isLoading, error } = useAuthStore();

  const [name, setName]               = useState('');
  const [email, setEmail]             = useState('');
  const [password, setPassword]       = useState('');
  const [confirmPassword, setConfirm] = useState('');
  const [phone, setPhone]             = useState('');
  const [selectedRole, setRole]       = useState<(typeof USER_ROLES)[number]>('member');
  const [agree, setAgree]             = useState(false);
  const [localError, setLocalError]   = useState('');

  const isFormValid =
    name.trim() !== '' &&
    email.trim() !== '' &&
    phone.trim() !== '' &&
    password.length >= 6 &&
    confirmPassword === password &&
    agree;

  const handleSignup = async () => {
    setLocalError('');
    if (!isFormValid) return;
    try {
      await signup({ name, email, password, role: selectedRole, phone });
      router.replace('/(tabs)');
    } catch (err: any) {
      setLocalError(err.message || 'Signup failed');
    }
  };

  const handleName  = useCallback((v: string) => setName(v), []);
  const handleEmail = useCallback((v: string) => setEmail(v), []);
  const handlePhone = useCallback((v: string) => setPhone(v), []);
  const handlePass  = useCallback((v: string) => setPassword(v), []);
  const handleConfirm = useCallback((v: string) => setConfirm(v), []);

  return (
    <LinearGradient colors={[C.bg, '#051229']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 50 }} keyboardShouldPersistTaps="handled">

        <View style={{ alignItems: 'center', marginBottom: 16 }}>
          <Image source={require('../../assets/logo.png')} style={{ width: 90, height: 90 }} resizeMode="contain" />
          <Image source={require('../../assets/logo1.png')} style={{ width: 170, height: 55, marginTop: 8 }} resizeMode="contain" />
        </View>

        <View style={s.card}>
          <Text style={s.title}>Create Account</Text>

          {(error || localError) && (
            <View style={s.errorBox}>
              <Text style={s.errorText}>{error || localError}</Text>
            </View>
          )}

          <TextInput style={s.input} placeholder="Full Name *" placeholderTextColor={C.secondary}
            value={name} onChangeText={handleName} editable={!isLoading} />

          <TextInput style={s.input} placeholder="Email Address *" placeholderTextColor={C.secondary}
            value={email} onChangeText={handleEmail} editable={!isLoading}
            keyboardType="email-address" autoCapitalize="none" />

          <TextInput style={s.input} placeholder="Phone Number *" placeholderTextColor={C.secondary}
            value={phone} onChangeText={handlePhone} editable={!isLoading} keyboardType="phone-pad" />

          <TextInput style={s.input} placeholder="Password (min 6 chars) *" placeholderTextColor={C.secondary}
            value={password} onChangeText={handlePass} secureTextEntry editable={!isLoading} />

          <TextInput style={[s.input, { marginBottom: 20 }]} placeholder="Confirm Password *"
            placeholderTextColor={C.secondary} value={confirmPassword}
            onChangeText={handleConfirm} secureTextEntry editable={!isLoading} />

          <Text style={s.label}>I am a:</Text>
          <View style={s.roleRow}>
            {USER_ROLES.map((role) => (
              <TouchableOpacity
                key={role}
                style={[s.roleBtn, selectedRole === role && { backgroundColor: C.accent, borderColor: C.accent }]}
                onPress={() => setRole(role)} disabled={isLoading}
              >
                <Text style={[s.roleText, selectedRole === role && { color: 'white', fontWeight: 'bold' }]}>
                  {role}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={s.checkRow}>
            <TouchableOpacity
              onPress={() => setAgree(!agree)}
              style={[s.checkbox, { backgroundColor: agree ? C.accent : 'transparent', borderColor: agree ? C.accent : C.border }]}
            >
              {agree && <Text style={{ color: 'white', fontSize: 12 }}>✓</Text>}
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={s.checkLabel}>
                I agree to the <Text style={s.link}>Terms of Service</Text> and <Text style={s.link}>Privacy Policy</Text>. *
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[s.submitBtn, { backgroundColor: isFormValid ? C.accent : '#2A3C5F' }]}
            onPress={handleSignup}
            disabled={isLoading || !isFormValid}
          >
            {isLoading
              ? <ActivityIndicator color="white" />
              : <Text style={[s.submitText, { opacity: isFormValid ? 1 : 0.45 }]}>Sign Up</Text>}
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12 }}>
            <Text style={{ color: C.secondary }}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={{ color: C.accent, fontWeight: 'bold' }}>Login</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#0F2552', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#1A3366', elevation: 5 },
  title: { marginBottom: 20, textAlign: 'center', fontSize: 26, fontWeight: 'bold', color: '#FFFFFF' },
  errorBox: { marginBottom: 14, borderRadius: 12, backgroundColor: '#3B0A0A', padding: 12, borderWidth: 1, borderColor: '#EF4444' },
  errorText: { color: '#EF4444', textAlign: 'center', fontSize: 13 },
  input: { marginBottom: 12, borderRadius: 12, backgroundColor: '#091833', padding: 16, color: '#FFFFFF', borderWidth: 1, borderColor: '#1A3366' },
  label: { marginBottom: 10, color: '#FFFFFF', fontWeight: '600' },
  roleRow: { marginBottom: 20, flexDirection: 'row', flexWrap: 'wrap' },
  roleBtn: { marginRight: 8, marginBottom: 8, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, backgroundColor: '#112960', borderColor: '#1A3366' },
  roleText: { textTransform: 'capitalize', color: '#B0B8D1' },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  checkbox: { width: 22, height: 22, borderRadius: 4, borderWidth: 2, justifyContent: 'center', alignItems: 'center', marginRight: 10, marginTop: 2 },
  checkLabel: { color: '#B0B8D1', fontSize: 13, lineHeight: 18 },
  link: { color: '#FF6B00', textDecorationLine: 'underline' },
  submitBtn: { borderRadius: 12, padding: 18, alignItems: 'center', marginBottom: 10 },
  submitText: { fontSize: 18, fontWeight: 'bold', color: 'white' },
});
