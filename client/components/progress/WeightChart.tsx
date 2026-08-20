import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { ProgressStats } from '../../types';
import { COLORS } from '../../constants/theme';

interface WeightChartProps {
  stats: ProgressStats;
}

export const WeightChart: React.FC<WeightChartProps> = ({ stats }) => {
  const isLoss = stats.weightChange <= 0;
  const changeColor = isLoss ? '#22C55E' : '#EF4444'; // Green for loss (usually the goal), red for gain

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Weight Progress</Text>
        <FontAwesome name="line-chart" size={16} color={COLORS.accent} />
      </View>

      <View style={styles.contentRow}>
        {/* Current Weight Section */}
        <View style={styles.statGroup}>
          <Text style={styles.label}>Current Weight</Text>
          <Text style={styles.weightValue}>
            {stats.currentWeight}
            <Text style={styles.unit}> kg</Text>
          </Text>
        </View>

        {/* Divider Line */}
        <View style={styles.divider} />

        {/* Change Section */}
        <View style={styles.statGroup}>
          <Text style={styles.label}>Total Change</Text>
          <View style={styles.changeRow}>
            <FontAwesome 
              name={isLoss ? 'caret-down' : 'caret-up'} 
              size={18} 
              color={changeColor} 
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.changeValue, { color: changeColor }]}>
              {stats.weightChange > 0 ? '+' : ''}
              {Math.abs(stats.weightChange)} kg
            </Text>
          </View>
        </View>
      </View>

      {/* Subtle Progress Track (UI Visual Only) */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { backgroundColor: changeColor, width: '65%' }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F2552', // Matching your AI/Dark theme
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E3A8A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    color: '#B0B8D1',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statGroup: {
    flex: 1,
  },
  label: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  weightValue: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
  },
  unit: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '600',
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: '#1E3A8A',
    marginHorizontal: 15,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  changeValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 2,
    marginTop: 20,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});