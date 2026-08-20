import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth, useDiet, useProgress } from '../../hooks';
import { formatDate } from '../../utils/helpers';
import { COLORS } from '../../constants/theme';
import apiClient from '../../services/apiClient';

interface MembershipStatus {
  gymName?: string;
  feePaidUntil?: string;
  feeAmount?: number;
  feeCurrency?: string;
  status?: string;
}

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { meals, fetchMeals } = useDiet();
  const { stats, fetchEntries, calculateStats } = useProgress();
  const [isLoading, setIsLoading] = useState(false);
  const [membership, setMembership] = useState<MembershipStatus | null>(null);

  useEffect(() => {
    const load = async () => {
      const today = new Date().toISOString().split('T')[0];
      setIsLoading(true);
      try {
        await Promise.all([fetchMeals(today), fetchEntries()]);
        calculateStats();
        if (user?.role === 'member') {
          try {
            const res = await apiClient.get('/gym/membership/current');
            if (res.data) setMembership(res.data as MembershipStatus);
          } catch {}
        }
      } catch {} finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [user?.role]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  const totalCalories = meals.reduce((s, m) => s + m.calories, 0);
  const calorieGoal = 2000;
  const calPct = Math.min((totalCalories / calorieGoal) * 100, 100);
  const isPaidCurrent = membership?.feePaidUntil
    ? new Date(membership.feePaidUntil) > new Date()
    : false;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting Section */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingText}>
              Hey, {user?.name?.split(' ')[0]} 👋
            </Text>
            <Text style={styles.dateText}>{formatDate(new Date())}</Text>
          </View>
          <TouchableOpacity 
            style={styles.profileCircle}
            onPress={() => router.push('/profile')}
          >
            <FontAwesome name="user" size={20} color={COLORS.accent} />
          </TouchableOpacity>
        </View>

        {/* Membership Alert Section */}
        {user?.role === 'member' && membership && (
          <View style={[
            styles.membershipCard, 
            { borderColor: isPaidCurrent ? COLORS.success : COLORS.danger }
          ]}>
            <View style={styles.membershipRow}>
              <View style={styles.membershipInfo}>
                <Text style={styles.membershipLabel}>MEMBERSHIP STATUS</Text>
                <Text style={styles.gymName}>{membership.gymName ?? 'Premium Fitness'}</Text>
              </View>
              <View style={[styles.statusIcon, { backgroundColor: isPaidCurrent ? COLORS.success + '20' : COLORS.danger + '20' }]}>
                <FontAwesome 
                  name={isPaidCurrent ? 'check' : 'warning'} 
                  size={14} 
                  color={isPaidCurrent ? COLORS.success : COLORS.danger} 
                />
              </View>
            </View>
            <Text style={[styles.paymentText, { color: isPaidCurrent ? COLORS.success : COLORS.danger }]}>
              {isPaidCurrent
                ? `Active until ${new Date(membership.feePaidUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                : `Payment Required`}
            </Text>
          </View>
        )}

        {/* Main Calorie Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>CALORIES TODAY</Text>
            <TouchableOpacity onPress={() => router.push('/diet')}>
              <FontAwesome name="chevron-right" size={12} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.calorieRow}>
            <Text style={styles.calorieValue}>{totalCalories}</Text>
            <Text style={styles.calorieGoal}>/ {calorieGoal} kcal</Text>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressBar, { width: `${calPct}%` }]} />
          </View>
          
          <View style={styles.remainingRow}>
            <FontAwesome name="bolt" size={12} color={COLORS.accent} />
            <Text style={styles.remainingText}>
              {Math.max(0, calorieGoal - totalCalories)} kcal left to reach goal
            </Text>
          </View>
        </View>

        {/* Weight Stats Row */}
        {stats && (
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>CURRENT WEIGHT</Text>
              <Text style={styles.statValue}>{stats.currentWeight} <Text style={styles.statUnit}>kg</Text></Text>
            </View>
            <View style={[styles.statBox, styles.statBoxRight]}>
              <Text style={styles.statLabel}>TOTAL CHANGE</Text>
              <Text style={[styles.statValue, { color: stats.weightChange <= 0 ? COLORS.success : COLORS.danger }]}>
                {stats.weightChange > 0 ? '+' : ''}{stats.weightChange} <Text style={styles.statUnit}>kg</Text>
              </Text>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
        <View style={styles.actionGrid}>
          <TouchableOpacity
            onPress={() => router.push('/(modals)/add-meal')}
            style={styles.actionButton}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIcon, { backgroundColor: COLORS.accent + '20' }]}>
              <FontAwesome name="cutlery" size={18} color={COLORS.accent} />
            </View>
            <Text style={styles.actionText}>Add Meal</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(modals)/add-progress')}
            style={styles.actionButton}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#A855F7' + '20' }]}>
              <FontAwesome name="line-chart" size={18} color="#A855F7" />
            </View>
            <Text style={styles.actionText}>Log Weight</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bgPrimary },
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bgPrimary },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greetingText: { fontSize: 26, fontWeight: '900', color: COLORS.textPrimary, letterSpacing: -0.5 },
  dateText: { color: COLORS.textSecondary, fontSize: 14, marginTop: 2, fontWeight: '600' },
  profileCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  membershipCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1.5,
  },
  membershipRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  membershipInfo: { flex: 1 },
  membershipLabel: { color: COLORS.textSecondary, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  gymName: { color: COLORS.textPrimary, fontWeight: '800', fontSize: 16, marginTop: 4 },
  statusIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  paymentText: { marginTop: 8, fontSize: 12, fontWeight: '700' },
  progressCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardLabel: { color: COLORS.textSecondary, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  calorieRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 16 },
  calorieValue: { fontSize: 36, fontWeight: '900', color: COLORS.textPrimary },
  calorieGoal: { fontSize: 16, color: COLORS.textSecondary, marginLeft: 6, fontWeight: '600' },
  progressTrack: { height: 8, backgroundColor: COLORS.bgPrimary, borderRadius: 4, overflow: 'hidden' },
  progressBar: { height: 8, backgroundColor: COLORS.accent, borderRadius: 4 },
  remainingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 6 },
  remainingText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  statsContainer: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statLabel: { color: COLORS.textSecondary, fontSize: 9, fontWeight: '800', letterSpacing: 0.5, marginBottom: 8 },
  statValue: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary },
  statUnit: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  sectionTitle: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 12 },
  actionGrid: { flexDirection: 'row', gap: 12 },
  actionButton: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8
  },
  actionIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: COLORS.textPrimary, fontWeight: '800', fontSize: 13 }
});