import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Image,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams, Link } from 'expo-router';
import { authService } from '../../services';

const COLORS = {
  bgPrimary: '#0A1F44',
  card: '#0F2552',
  accent: '#FF6B00',
  textPrimary: '#FFFFFF',
  textSecondary: '#B0B8D1',
  border: '#1A3366',
  inputBg: '#091833',
  danger: '#EF4444',
  dangerBg: '#3B0A0A',
  success: '#22C55E',
  successBg: '#0A2E1A',
};

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { resetToken } = useLocalSearchParams<{ resetToken: string }>();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const isValid = password.length >= 6 && password === confirmPassword;

  const handleReset = async () => {
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      await authService.resetPassword(resetToken ?? '', password);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = useCallback((v: string) => {
    setPassword(v);
    setError('');
  }, []);

  const handleChangeConfirm = useCallback((v: string) => {
    setConfirmPassword(v);
    setError('');
  }, []);

  return (
    <LinearGradient colors={[COLORS.bgPrimary, '#051229']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24, justifyContent: 'center', flex: 1 }}>

        {/* Logo */}
        <View style={{ alignItems: 'center', marginBottom: 8 }}>
          <Image source={require('../../assets/logo.png')} style={{ width: 100, height: 100 }} resizeMode="contain" />
          <Image source={require('../../assets/logo1.png')} style={{ width: 180, height: 60, marginTop: 8 }} resizeMode="contain" />
        </View>

        <View style={styles.card}>
          {!success ? (
            <>
              <View style={styles.iconWrap}>
                <Text style={{ fontSize: 32 }}>🔒</Text>
              </View>

              <Text style={styles.title}>Create New Password</Text>
              <Text style={styles.subtitle}>
                Your new password must be at least 6 characters.
              </Text>

              {!!error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <TextInput
                style={styles.input}
                placeholder="New Password"
                placeholderTextColor={COLORS.textSecondary}
                value={password}
                onChangeText={handleChangePassword}
                secureTextEntry
                editable={!isLoading}
              />

              <TextInput
                style={[styles.input, { marginBottom: 24 }]}
                placeholder="Confirm New Password"
                placeholderTextColor={COLORS.textSecondary}
                value={confirmPassword}
                onChangeText={handleChangeConfirm}
                secureTextEntry
                editable={!isLoading}
              />

              {/* Strength indicator */}
              {password.length > 0 && (
                <View style={{ width: '100%', marginBottom: 20 }}>
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {[1, 2, 3, 4].map((i) => (
                      <View
                        key={i}
                        style={{
                          flex: 1,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor:
                            password.length >= i * 3
                              ? password.length >= 10 ? '#22C55E' : password.length >= 6 ? '#FF6B00' : '#EF4444'
                              : '#1A3366',
                        }}
                      />
                    ))}
                  </View>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 11, marginTop: 4 }}>
                    {password.length < 6 ? 'Too short' : password.length < 10 ? 'Good' : 'Strong'}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.btn, { opacity: isValid && !isLoading ? 1 : 0.5 }]}
                onPress={handleReset}
                disabled={!isValid || isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.btnText}>Reset Password</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={[styles.iconWrap, { backgroundColor: '#22C55E20', borderColor: '#22C55E' }]}>
                <Text style={{ fontSize: 32 }}>✅</Text>
              </View>

              <Text style={styles.title}>Password Reset!</Text>
              <Text style={styles.subtitle}>
                Your password has been reset successfully.{'\n'}You can now log in with your new password.
              </Text>

              <Link href="/(auth)/login" replace asChild>
                <TouchableOpacity style={styles.btn}>
                  <Text style={styles.btnText}>Go to Login</Text>
                </TouchableOpacity>
              </Link>
            </>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F2552',
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: '#1A3366',
    elevation: 8,
    alignItems: 'center',
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FF6B0020',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#FF6B00',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    color: '#B0B8D1',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    fontSize: 14,
  },
  errorBox: {
    width: '100%',
    backgroundColor: '#3B0A0A',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EF4444',
    marginBottom: 16,
  },
  errorText: { color: '#EF4444', textAlign: 'center', fontSize: 13 },
  input: {
    width: '100%',
    backgroundColor: '#091833',
    borderRadius: 12,
    padding: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#1A3366',
    marginBottom: 12,
    fontSize: 15,
  },
  btn: {
    width: '100%',
    backgroundColor: '#FF6B00',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginBottom: 8,
  },
  btnText: { fontSize: 17, fontWeight: 'bold', color: 'white' },
});
