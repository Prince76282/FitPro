import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { COLORS } from '../../constants/theme'; // Assuming your theme file path

export default function AIResultModal() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>AI Suggestion</Text>
            <Text style={styles.subtitle}>Personalized nutrition insight</Text>
          </View>
          <View style={styles.aiBadge}>
            <FontAwesome name="magic" size={12} color="#39FF14" />
            <Text style={styles.aiBadgeText}>AI MAGIC</Text>
          </View>
        </View>

        {/* Main Result Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <FontAwesome name="cutlery" size={18} color={COLORS.accent || '#FF6B00'} />
            <Text style={styles.cardTitle}>Recommended Food</Text>
          </View>
          <Text style={styles.cardDetails}>
            Based on your workout intensity today, a high-protein meal like Grilled Salmon with Asparagus is recommended to optimize muscle recovery.
          </Text>
        </View>

        {/* Insight Section */}
        <View style={styles.insightBox}>
          <Text style={styles.insightLabel}>THE SCIENCE</Text>
          <Text style={styles.insightText}>
            Salmon contains Omega-3 fatty acids which reduce post-exercise inflammation and 30g of protein to trigger muscle synthesis.
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.primaryButton} activeOpacity={0.8}>
            <Text style={styles.primaryButtonText}>Add to Meals</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.7}>
            <Text style={styles.secondaryButtonText}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A1F44', // Dark premium background
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20, // Clean 20pt top space
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#B0B8D1',
    marginTop: 2,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(57, 255, 20, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#39FF14',
    gap: 6,
  },
  aiBadgeText: {
    color: '#39FF14',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  card: {
    backgroundColor: '#0F2552',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E3A8A',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardDetails: {
    fontSize: 15,
    color: '#B0B8D1',
    lineHeight: 22,
  },
  insightBox: {
    backgroundColor: 'transparent',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E3A8A',
    borderStyle: 'dashed',
    marginBottom: 32,
  },
  insightLabel: {
    color: '#39FF14',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 6,
    letterSpacing: 1,
  },
  insightText: {
    fontSize: 13,
    color: '#B0B8D1',
    fontStyle: 'italic',
  },
  footer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#FF6B00',
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: 'center',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  secondaryButton: {
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E3A8A',
  },
  secondaryButtonText: {
    color: '#B0B8D1',
    fontSize: 15,
    fontWeight: '600',
  },
});