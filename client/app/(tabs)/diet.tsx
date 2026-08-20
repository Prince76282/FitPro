import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDiet } from '../../hooks';
import { formatDate } from '../../utils/helpers';
import { COLORS } from '../../constants/theme';

const MEAL_ICONS: Record<string, string> = {
  breakfast: 'sun-o',
  lunch: 'cutlery',
  dinner: 'moon-o',
  snack: 'leaf',
};

const MACRO_COLORS = {
  calories: '#FF6B00',
  protein: '#EF4444',
  carbs: '#F59E0B',
  fats: '#22C55E',
};

export default function DietScreen() {
  const router = useRouter();
  const { meals, fetchMeals, removeMeal, isLoading } = useDiet();
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    void fetchMeals(today);
  }, []);

  const handleDelete = useCallback(
    (id: string, name: string) => {
      Alert.alert('Delete Meal', `Remove "${name}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeMeal(id);
            } catch {}
          },
        },
      ]);
    },
    [removeMeal]
  );

  const totalCalories = meals.reduce((s, m) => s + m.calories, 0);
  const totalProtein = meals.reduce((s, m) => s + m.protein, 0);
  const totalCarbs = meals.reduce((s, m) => s + m.carbs, 0);
  const totalFats = meals.reduce((s, m) => s + m.fats, 0);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.header}>
          <View>
            <Text style={styles.dateHeader}>{formatDate(today)}</Text>
            <Text style={styles.title}>Daily Nutrition</Text>
          </View>
          <TouchableOpacity 
            style={styles.aiButton}
            onPress={() => router.push('./ai-suggest')}
          >
            <FontAwesome name="magic" size={16} color="#39FF14" />
          </TouchableOpacity>
        </View>

        {/* Macro Summary Grid */}
        <View style={styles.macroGrid}>
          {[
            { label: 'Calories', value: totalCalories, unit: 'kcal', color: MACRO_COLORS.calories },
            { label: 'Protein', value: totalProtein, unit: 'g', color: MACRO_COLORS.protein },
            { label: 'Carbs', value: totalCarbs, unit: 'g', color: MACRO_COLORS.carbs },
            { label: 'Fats', value: totalFats, unit: 'g', color: MACRO_COLORS.fats },
          ].map((item) => (
            <View key={item.label} style={[styles.macroCard, { borderLeftColor: item.color }]}>
              <Text style={styles.macroLabel}>{item.label}</Text>
              <Text style={[styles.macroValue, { color: item.color }]}>
                {item.value}
                <Text style={styles.macroUnit}> {item.unit}</Text>
              </Text>
            </View>
          ))}
        </View>

        {/* Meals Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Meals Logged</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{meals.length}</Text>
          </View>
        </View>

        {meals.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesome name="cutlery" size={40} color={COLORS.border} />
            <Text style={styles.emptyText}>No meals logged today</Text>
          </View>
        ) : (
          meals.map((item) => (
            <View key={item.id} style={styles.mealCard}>
              <View style={styles.mealIconBox}>
                <FontAwesome
                  name={(MEAL_ICONS[item.mealType] ?? 'cutlery') as any}
                  size={18}
                  color={COLORS.accent}
                />
              </View>

              <View style={styles.mealInfo}>
                <Text style={styles.mealName}>{item.name}</Text>
                <Text style={styles.mealType}>{item.mealType}</Text>
                <View style={styles.cardMacroRow}>
                  <Text style={[styles.cardMacro, { color: MACRO_COLORS.protein }]}>P {item.protein}g</Text>
                  <Text style={[styles.cardMacro, { color: MACRO_COLORS.carbs }]}>C {item.carbs}g</Text>
                  <Text style={[styles.cardMacro, { color: MACRO_COLORS.fats }]}>F {item.fats}g</Text>
                </View>
              </View>

              <View style={styles.mealRight}>
                <Text style={styles.mealCalories}>{item.calories}</Text>
                <TouchableOpacity
                  onPress={() => handleDelete(item.id, item.name)}
                  style={styles.deleteBtn}
                >
                  <FontAwesome name="trash-o" size={16} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        onPress={() => router.push('/(modals)/add-meal')}
        style={styles.fab}
        activeOpacity={0.8}
      >
        <FontAwesome name="plus" size={16} color="white" />
        <Text style={styles.fabText}>Add Meal</Text>
      </TouchableOpacity>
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
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 120, // Space for FAB
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  dateHeader: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  aiButton: {
    backgroundColor: COLORS.card,
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  macroCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  macroLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  macroValue: {
    fontSize: 22,
    fontWeight: '900',
    marginTop: 6,
  },
  macroUnit: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  sectionTitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  countBadge: {
    backgroundColor: COLORS.cardAlt,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  countText: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '800',
  },
  mealCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mealIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  mealInfo: {
    flex: 1,
  },
  mealName: {
    color: COLORS.textPrimary,
    fontWeight: '800',
    fontSize: 16,
  },
  mealType: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textTransform: 'capitalize',
    marginTop: 2,
    fontWeight: '600',
  },
  cardMacroRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  cardMacro: {
    fontSize: 11,
    fontWeight: '700',
  },
  mealRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  mealCalories: {
    color: COLORS.textPrimary,
    fontWeight: '900',
    fontSize: 18,
  },
  deleteBtn: {
    padding: 4,
  },
  emptyState: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 40,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyText: {
    color: COLORS.textSecondary,
    marginTop: 12,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    backgroundColor: COLORS.accent,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 10,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabText: {
    color: 'white',
    fontWeight: '900',
    fontSize: 15,
    letterSpacing: 0.5,
  },
});