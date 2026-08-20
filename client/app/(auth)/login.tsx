import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, ScrollView, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, Link } from 'expo-router';
import { useAuthStore } from '../../store';

const C = {
  bg: '#0A1F44', card: '#0F2552',
  accent: '#FF6B00', primary: '#FFFFFF', secondary: '#B0B8D1',
  border: '#1A3366', inputBg: '#091833',
  danger: '#EF4444', dangerBg: '#3B0A0A',
};

export default function LoginScreen() {
  const router = useRouter();
  const { login, isLoading, error } = useAuthStore();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocal]  = useState('');

  const handleLogin = async () => {
    if (!email || !password) { setLocal('Please fill in all fields'); return; }
    setLocal('');
    try {
      await login({ email, password });
      router.replace('/(tabs)');
    } catch (err: any) {
      setLocal(err.message || 'Login failed');
    }
  };

  const handleEmail    = useCallback((v: string) => { setEmail(v); setLocal(''); }, []);
  const handlePassword = useCallback((v: string) => { setPassword(v); setLocal(''); }, []);

  return (
    <LinearGradient colors={[C.bg, '#051229']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24, justifyContent: 'center', flex: 1 }} keyboardShouldPersistTaps="handled">

        <View style={{ alignItems: 'center' }}>
          <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 120 }} resizeMode="contain" />
          <Image source={require('../../assets/logo1.png')} style={{ width: 200, height: 75, marginTop: 16 }} resizeMode="contain" />
        </View>

        <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: C.border, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }}>
          <Text style={{ marginBottom: 8, textAlign: 'center', fontSize: 28, fontWeight: 'bold', color: C.primary }}>Welcome Back</Text>
          <Text style={{ marginBottom: 32, textAlign: 'center', color: C.secondary }}>Sign in to continue</Text>

          {(error || localError) && (
            <View style={{ marginBottom: 20, borderRadius: 12, backgroundColor: C.dangerBg, padding: 12, borderWidth: 1, borderColor: C.danger }}>
              <Text style={{ color: C.danger, textAlign: 'center', fontWeight: '600' }}>{error || localError}</Text>
            </View>
          )}

          <TextInput
            style={{ marginBottom: 16, borderRadius: 12, backgroundColor: C.inputBg, padding: 16, color: C.primary, borderWidth: 1, borderColor: C.border }}
            placeholder="Email Address" placeholderTextColor={C.secondary}
            value={email} onChangeText={handleEmail}
            editable={!isLoading} keyboardType="email-address" autoCapitalize="none"
          />
          <TextInput
            style={{ marginBottom: 24, borderRadius: 12, backgroundColor: C.inputBg, padding: 16, color: C.primary, borderWidth: 1, borderColor: C.border }}
            placeholder="Password" placeholderTextColor={C.secondary}
            value={password} onChangeText={handlePassword}
            secureTextEntry editable={!isLoading}
          />

          <TouchableOpacity
            style={{ marginBottom: 20, alignItems: 'center', borderRadius: 12, backgroundColor: C.accent, padding: 16 }}
            onPress={handleLogin} disabled={isLoading} activeOpacity={0.8}
          >
            {isLoading ? <ActivityIndicator color="white" /> : <Text style={{ fontSize: 18, fontWeight: 'bold', color: 'white' }}>Login</Text>}
          </TouchableOpacity>

          <Link href="/(auth)/forgot-password" asChild>
            <TouchableOpacity style={{ marginBottom: 24 }}>
              <Text style={{ textAlign: 'center', color: C.accent, fontWeight: '600' }}>Forgot Password?</Text>
            </TouchableOpacity>
          </Link>

          <View style={{ height: 1, backgroundColor: C.border, marginBottom: 24 }} />
          <Text style={{ marginBottom: 8, textAlign: 'center', color: C.secondary }}>Don't have an account?</Text>
          <Link href="/(auth)/signup" asChild>
            <TouchableOpacity>
              <Text style={{ textAlign: 'center', fontWeight: 'bold', color: C.accent }}>Create Account</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}
