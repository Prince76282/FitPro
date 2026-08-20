import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { Member } from '../../types';
import { COLORS } from '../../constants/theme';

interface MemberCardProps {
  member: Member;
}

export const MemberCard: React.FC<MemberCardProps> = ({ member }) => {
  const isActive = member.membershipStatus === 'active';
  const statusColor = isActive ? '#22C55E' : '#DC2626';

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        {/* Profile/ID Section */}
        <View style={styles.idContainer}>
          <View style={[styles.avatarPlaceholder, { backgroundColor: COLORS.cardAlt }]}>
            <FontAwesome name="user" size={14} color={COLORS.accent} />
          </View>
          <View>
            <Text style={styles.idText}>Member #{member.id}</Text>
            <Text style={styles.typeText}>{member.membershipType}</Text>
          </View>
        </View>

        {/* Status Badge */}
        <View style={[styles.badge, { borderColor: statusColor, backgroundColor: statusColor + '15' }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {member.membershipStatus}
          </Text>
        </View>
      </View>

      {/* Footer Info (Optional but adds value) */}
      <View style={styles.footer}>
        <View style={styles.infoItem}>
          <FontAwesome name="calendar" size={10} color={COLORS.textSecondary} />
          <Text style={styles.footerText}>Joined: {new Date(member.joinDate).toLocaleDateString()}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A1A1A',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    // Premium shadow for iOS
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    // Shadow for Android
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  idContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  idText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  typeText: {
    color: '#A0A0A0',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  footer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2A2A2A',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    color: '#666',
    fontSize: 11,
    fontWeight: '500',
  },
});