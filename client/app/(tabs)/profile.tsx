import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { useAuth } from '../../hooks';
import { useAuthStore } from '../../store';
import { COLORS } from '../../constants/theme';

const ROLE_COLOR: Record<string, string> = {
  owner: '#F59E0B', trainer: '#22C55E', member: '#FF6B00',
  independent: '#A855F7', admin: '#EF4444',
};
const ROLE_ICON: Record<string, string> = {
  owner: 'building', trainer: 'users', member: 'id-card',
  independent: 'user', admin: 'shield',
};

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { logout } = useAuthStore();
  const roleColor = ROLE_COLOR[user?.role ?? 'independent'];

  const handleLogout = async () => {
    try { await logout(); router.replace('/(auth)/login'); }
    catch {}
  };

  const MenuItem = ({ icon, label, onPress, danger = false, subtitle }: {
    icon: string; label: string; subtitle?: string; onPress: () => void; danger?: boolean;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={styles.menuItem}>
      <View style={[
        styles.iconContainer, 
        { backgroundColor: danger ? 'rgba(239, 68, 68, 0.15)' : COLORS.cardAlt }
      ]}>
        <FontAwesome name={icon as any} size={15} color={danger ? COLORS.danger : COLORS.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, danger && { color: COLORS.danger }]}>{label}</Text>
        {subtitle ? <Text style={styles.menuSubtitle}>{subtitle}</Text> : null}
      </View>
      {!danger && <FontAwesome name="chevron-right" size={12} color={COLORS.border} />}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <TouchableOpacity
            onPress={() => router.push('/(modals)/edit-profile')}
            activeOpacity={0.85}
            style={[styles.avatarContainer, { borderColor: roleColor, backgroundColor: roleColor + '15' }]}>
            {user?.profileImage ? (
              <Image source={{ uri: user.profileImage }} style={{ width: 94, height: 94, borderRadius: 47 }} />
            ) : (
              <FontAwesome name={ROLE_ICON[user?.role ?? 'independent'] as any} size={36} color={roleColor} />
            )}
            <View style={[styles.editBadge, { backgroundColor: roleColor }]}>
              <FontAwesome name="camera" size={10} color="white" />
            </View>
          </TouchableOpacity>
          
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          
          <View style={[styles.roleBadge, { backgroundColor: roleColor + '20' }]}>
            <View style={[styles.roleDot, { backgroundColor: roleColor }]} />
            <Text style={[styles.roleText, { color: roleColor }]}>{user?.role}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Account Settings</Text>
          <View style={styles.menuGroup}>
            <MenuItem icon="pencil" label="Edit Profile" onPress={() => router.push('/(modals)/edit-profile')} />
            <MenuItem icon="lock" label="Change Password" onPress={() => router.push('/(modals)/change-password')} />
            <MenuItem icon="sliders" label="Preferences & Goals" subtitle="Nutrition goals & reminders" onPress={() => router.push('/(modals)/preferences')} />
          </View>
        </View>

        {/* Gym shortcut */}
        {(user?.role === 'owner' || user?.role === 'trainer' || user?.role === 'member') && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Gym Management</Text>
            <View style={styles.menuGroup}>
              <MenuItem
                icon="building"
                label={user?.role === 'owner' ? 'Manage My Gym' : 'My Gym'}
                subtitle={
                  user?.role === 'owner' ? 'Members, payments, equipment'
                    : user?.role === 'trainer' ? 'View assigned members'
                      : 'View gym info & members'
                }
                onPress={() => router.push('/(tabs)/gym')}
              />
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Session</Text>
          <View style={styles.menuGroup}>
            <MenuItem icon="sign-out" label="Logout" onPress={handleLogout} danger />
          </View>
        </View>

        <Text style={styles.versionText}>Version 1.0.4 (2026)</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: COLORS.card,
    paddingTop: 40,
    paddingBottom: 32,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    position: 'relative',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  userEmail: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  roleBadge: {
    marginTop: 16,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  roleText: {
    fontWeight: '800',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
    marginLeft: 4,
  },
  menuGroup: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  menuLabel: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    fontSize: 16,
  },
  menuSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  versionText: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 8,
    opacity: 0.5,
  }
});