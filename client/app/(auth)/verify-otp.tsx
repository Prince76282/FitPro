import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '../../store';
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
};

const RESEND_COOLDOWN = 60; // seconds

export default function VerifyOtpScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();
  const { verifyOtp, isLoading } = useAuthStore();

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState('');
  const [countdown, setCountdown] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCountdown = useCallback(() => {
    setCountdown(RESEND_COOLDOWN);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleVerify = async () => {
    if (!otp || otp.length < 6) {
      setError('Please enter the 6-digit code');
      return;
    }
    setError('');
    try {
      await verifyOtp(email ?? '', otp.trim());
      router.replace('/(tabs)');
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setResendLoading(true);
    setError('');
    setResendSuccess('');
    try {
      await authService.resendOtp(email ?? '');
      setResendSuccess('A new code has been sent to your email.');
      startCountdown();
    } catch (err: any) {
      setError(err.message || 'Failed to resend OTP');
    } finally {
      setResendLoading(false);
    }
  };

  const handleChangeOtp = useCallback((v: string) => {
    setOtp(v.replace(/[^0-9]/g, '').slice(0, 6));
  }, []);

  return (
    <LinearGradient colors={[COLORS.bgPrimary, '#051229']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24, justifyContent: 'center', flex: 1 }}>

        {/* Logo */}
        <View style={{ alignItems: 'center', marginBottom: 8 }}>
          <Image
            source={require('../../assets/logo.png')}
            style={{ width: 100, height: 100 }}
            resizeMode="contain"
          />
          <Image
            source={require('../../assets/logo1.png')}
            style={{ width: 180, height: 60, marginTop: 8 }}
            resizeMode="contain"
          />
        </View>

        <View style={styles.card}>
          {/* Icon */}
          <View style={styles.iconWrap}>
            <Text style={styles.iconText}>📧</Text>
          </View>

          <Text style={styles.title}>Check Your Email</Text>
          <Text style={styles.subtitle}>
            We sent a 6-digit verification code to{'\n'}
            <Text style={styles.emailHighlight}>{email}</Text>
          </Text>

          {/* Error */}
          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Success */}
          {!!resendSuccess && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{resendSuccess}</Text>
            </View>
          )}

          {/* OTP Input */}
          <TextInput
            style={styles.otpInput}
            placeholder="Enter 6-digit code"
            placeholderTextColor={COLORS.textSecondary}
            value={otp}
            onChangeText={handleChangeOtp}
            keyboardType="number-pad"
            maxLength={6}
            editable={!isLoading}
          />

          {/* Verify Button */}
          <TouchableOpacity
            style={[styles.btn, { opacity: otp.length === 6 && !isLoading ? 1 : 0.5 }]}
            onPress={handleVerify}
            disabled={isLoading || otp.length < 6}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.btnText}>Verify Email</Text>
            )}
          </TouchableOpacity>

          {/* Resend */}
          <View style={styles.resendRow}>
            <Text style={styles.resendLabel}>Didn't receive the code? </Text>
            {resendLoading ? (
              <ActivityIndicator size="small" color={COLORS.accent} />
            ) : countdown > 0 ? (
              <Text style={styles.resendCountdown}>Resend in {countdown}s</Text>
            ) : (
              <TouchableOpacity onPress={handleResend}>
                <Text style={styles.resendLink}>Resend Code</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Back */}
          <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 8 }}>
            <Text style={styles.backLink}>← Back to Sign Up</Text>
          </TouchableOpacity>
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
  iconText: { fontSize: 32 },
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
  emailHighlight: {
    color: '#FFFFFF',
    fontWeight: '700',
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
  successBox: {
    width: '100%',
    backgroundColor: '#0A2E1A',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#22C55E',
    marginBottom: 16,
  },
  successText: { color: '#22C55E', textAlign: 'center', fontSize: 13 },
  otpInput: {
    width: '100%',
    backgroundColor: '#091833',
    borderRadius: 14,
    padding: 18,
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 12,
    borderWidth: 2,
    borderColor: '#1A3366',
    marginBottom: 20,
  },
  btn: {
    width: '100%',
    backgroundColor: '#FF6B00',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginBottom: 20,
  },
  btnText: { fontSize: 17, fontWeight: 'bold', color: 'white' },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  resendLabel: { color: '#B0B8D1', fontSize: 13 },
  resendLink: { color: '#FF6B00', fontWeight: '700', fontSize: 13 },
  resendCountdown: { color: '#B0B8D1', fontSize: 13 },
  backLink: { color: '#B0B8D1', fontSize: 13, textDecorationLine: 'underline' },
});
