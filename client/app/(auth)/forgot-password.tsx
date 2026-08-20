import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, ScrollView, Image, StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, Link } from 'expo-router';
import { authService } from '../../services';

const C = {
  bg: '#0A1F44', card: '#0F2552',
  accent: '#FF6B00', primary: '#FFFFFF', secondary: '#B0B8D1',
  border: '#1A3366', inputBg: '#091833',
  danger: '#EF4444', dangerBg: '#3B0A0A',
  success: '#22C55E', successBg: '#0A2E1A',
};

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep]         = useState<'email' | 'reset' | 'done'>('email');
  const [email, setEmail]       = useState('');
  const [token, setToken]       = useState('');
  const [password, setPass]     = useState('');
  const [confirm, setConfirm]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleSend = async () => {
    if (!email.trim()) { setError('Enter your email address'); return; }
    setLoading(true); setError('');
    try {
      await authService.forgotPassword(email.trim());
      setStep('reset');
    } catch (e: any) { setError(e.message || 'Failed'); }
    finally { setLoading(false); }
  };

  const handleReset = async () => {
    if (!token.trim()) { setError('Enter the reset token from your email'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    setLoading(true); setError('');
    try {
      await authService.resetPassword(token.trim(), password);
      setStep('done');
    } catch (e: any) { setError(e.message || 'Failed to reset password'); }
    finally { setLoading(false); }
  };

  const handleEmail   = useCallback((v: string) => { setEmail(v); setError(''); }, []);
  const handleToken   = useCallback((v: string) => { setToken(v); setError(''); }, []);
  const handlePass    = useCallback((v: string) => { setPass(v); setError(''); }, []);
  const handleConfirm = useCallback((v: string) => { setConfirm(v); setError(''); }, []);

  return (
    <LinearGradient colors={[C.bg, '#051229']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24, justifyContent: 'center', flex: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginBottom: 12 }}>
          <Image source={require('../../assets/logo.png')} style={{ width: 100, height: 100 }} resizeMode="contain" />
          <Image source={require('../../assets/logo1.png')} style={{ width: 180, height: 60, marginTop: 10 }} resizeMode="contain" />
        </View>

        <View style={s.card}>
          {/* ── STEP 1: Email ── */}
          {step === 'email' && (
            <>
              <Text style={s.title}>🔐 Forgot Password</Text>
              <Text style={s.subtitle}>
                Enter your registered email. We'll send password reset instructions to your inbox.
              </Text>

              {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View>}

              <TextInput style={s.input} placeholder="Email Address" placeholderTextColor={C.secondary}
                value={email} onChangeText={handleEmail}
                keyboardType="email-address" autoCapitalize="none" editable={!loading} />

              <TouchableOpacity style={[s.btn, { opacity: loading ? 0.7 : 1 }]} onPress={handleSend} disabled={loading}>
                {loading ? <ActivityIndicator color="white" /> : <Text style={s.btnText}>Send Reset Instructions</Text>}
              </TouchableOpacity>

              <Link href="/(auth)/login" asChild>
                <TouchableOpacity style={{ marginTop: 16 }}>
                  <Text style={{ textAlign: 'center', color: C.accent, fontWeight: '600' }}>← Back to Login</Text>
                </TouchableOpacity>
              </Link>
            </>
          )}

          {/* ── STEP 2: Token + New Password ── */}
          {step === 'reset' && (
            <>
              <Text style={s.title}>🔑 Reset Password</Text>

              <View style={{ backgroundColor: C.successBg, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: C.success, marginBottom: 20 }}>
                <Text style={{ color: C.success, fontWeight: '700', marginBottom: 4 }}>✉️ Instructions Sent</Text>
                <Text style={{ color: C.secondary, fontSize: 13, lineHeight: 18 }}>
                  Check your inbox at <Text style={{ color: C.primary, fontWeight: '600' }}>{email}</Text> for the reset token. If SMTP is not configured, check the server console.
                </Text>
              </View>

              {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View>}

              <Text style={s.fieldLabel}>Reset Token (from email / console)</Text>
              <TextInput style={[s.input, { fontFamily: 'monospace', fontSize: 11 }]}
                placeholder="Paste token here…" placeholderTextColor={C.secondary}
                value={token} onChangeText={handleToken}
                autoCapitalize="none" autoCorrect={false} editable={!loading} multiline />

              <Text style={s.fieldLabel}>New Password</Text>
              <TextInput style={s.input} placeholder="Min 6 characters" placeholderTextColor={C.secondary}
                value={password} onChangeText={handlePass} secureTextEntry editable={!loading} />

              <Text style={s.fieldLabel}>Confirm Password</Text>
              <TextInput style={[s.input, { marginBottom: 24 }]} placeholder="Repeat password" placeholderTextColor={C.secondary}
                value={confirm} onChangeText={handleConfirm} secureTextEntry editable={!loading} />

              <TouchableOpacity style={[s.btn, { opacity: loading ? 0.7 : 1 }]} onPress={handleReset} disabled={loading}>
                {loading ? <ActivityIndicator color="white" /> : <Text style={s.btnText}>Reset Password</Text>}
              </TouchableOpacity>

              <TouchableOpacity style={{ marginTop: 16 }} onPress={() => { setStep('email'); setError(''); }}>
                <Text style={{ textAlign: 'center', color: C.secondary, fontSize: 13 }}>← Back</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ── STEP 3: Done ── */}
          {step === 'done' && (
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>✅</Text>
              <Text style={s.title}>Password Reset!</Text>
              <Text style={[s.subtitle, { textAlign: 'center', marginBottom: 28 }]}>
                Your password has been updated. You can now log in with your new password.
              </Text>
              <Link href="/(auth)/login" replace asChild>
                <TouchableOpacity style={s.btn}>
                  <Text style={s.btnText}>Go to Login</Text>
                </TouchableOpacity>
              </Link>
            </View>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#0F2552', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#1A3366', elevation: 8 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#B0B8D1', lineHeight: 20, marginBottom: 24, fontSize: 14 },
  errorBox: { marginBottom: 14, borderRadius: 10, backgroundColor: '#3B0A0A', padding: 12, borderWidth: 1, borderColor: '#EF4444' },
  errorText: { color: '#EF4444', textAlign: 'center', fontSize: 13 },
  fieldLabel: { color: '#B0B8D1', fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { marginBottom: 16, borderRadius: 12, backgroundColor: '#091833', padding: 16, color: '#FFFFFF', borderWidth: 1, borderColor: '#1A3366' },
  btn: { width: '100%', backgroundColor: '#FF6B00', borderRadius: 12, padding: 18, alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: 'bold', color: 'white' },
});
