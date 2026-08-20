import React, { useState, memo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDiet } from '../../hooks';
import { MEAL_TYPES } from '../../constants';
import { COLORS } from '../../constants/theme';

/* ── Refined Input Field Component ── */
interface FieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: any;
  editable?: boolean;
}

const Field = memo(({ label, placeholder, value, onChangeText, keyboardType = 'default', editable = true }: FieldProps) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput
      style={styles.input}
      placeholder={placeholder}
      placeholderTextColor={COLORS.border}
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      editable={editable}
    />
  </View>
));

export default function AddMealModal() {
  const router = useRouter();
  const { addMeal } = useDiet();
  const [meal, setMeal] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
    mealType: 'lunch' as (typeof MEAL_TYPES)[number],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const setName = useCallback((v: string) => setMeal((m) => ({ ...m, name: v })), []);
  const setCalories = useCallback((v: string) => setMeal((m) => ({ ...m, calories: v })), []);
  const setProtein = useCallback((v: string) => setMeal((m) => ({ ...m, protein: v })), []);
  const setCarbs = useCallback((v: string) => setMeal((m) => ({ ...m, carbs: v })), []);
  const setFats = useCallback((v: string) => setMeal((m) => ({ ...m, fats: v })), []);

  const handleAddMeal = async () => {
    if (!meal.name || !meal.calories) {
      setError('Meal name and calories are required');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      await addMeal({
        name: meal.name.trim(),
        calories: Number(meal.calories),
        protein: Number(meal.protein || 0),
        carbs: Number(meal.carbs || 0),
        fats: Number(meal.fats || 0),
        mealType: meal.mealType,
        date: new Date().toISOString(),
      });
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add meal');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Add Meal</Text>
              <Text style={styles.headerSubtitle}>Track your fuel</Text>
            </View>
            <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
              <FontAwesome name="times" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Error Message */}
          {error ? (
            <View style={styles.errorBox}>
              <FontAwesome name="exclamation-circle" size={16} color={COLORS.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Main Info Card */}
          <View style={styles.card}>
            <Field label="Meal Name *" placeholder="e.g. Grilled Chicken" value={meal.name} onChangeText={setName} editable={!isLoading} />
            <Field label="Calories *" placeholder="350" value={meal.calories} onChangeText={setCalories} keyboardType="numeric" editable={!isLoading} />

            {/* Macros Row */}
            <View style={styles.macrosRow}>
              <View style={{ flex: 1 }}>
                <Field label="Protein" placeholder="25g" value={meal.protein} onChangeText={setProtein} keyboardType="numeric" editable={!isLoading} />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Carbs" placeholder="30g" value={meal.carbs} onChangeText={setCarbs} keyboardType="numeric" editable={!isLoading} />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Fats" placeholder="10g" value={meal.fats} onChangeText={setFats} keyboardType="numeric" editable={!isLoading} />
              </View>
            </View>
          </View>

          {/* Meal Type Selection */}
          <Text style={styles.sectionLabel}>MEAL TYPE</Text>
          <View style={styles.mealTypeContainer}>
            {MEAL_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                onPress={() => setMeal((m) => ({ ...m, mealType: type }))}
                disabled={isLoading}
                style={[
                  styles.typePill,
                  meal.mealType === type && styles.typePillActive
                ]}>
                <Text style={[
                  styles.typePillText,
                  meal.mealType === type && styles.typePillTextActive
                ]}>
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Actions */}
          <View style={styles.footer}>
            <TouchableOpacity 
              onPress={handleAddMeal} 
              disabled={isLoading} 
              style={[styles.primaryButton, isLoading && { opacity: 0.7 }]}
            >
              {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Add Meal</Text>}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.back()} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20, // 20pt consistent top space
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 2,
  },
  closeBtn: {
    backgroundColor: COLORS.card,
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.danger + '40',
    gap: 10,
  },
  errorText: {
    color: COLORS.danger,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 15,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 16,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: 1,
  },
  mealTypeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 32,
  },
  typePill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 30,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typePillActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  typePillText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  typePillTextActive: {
    color: '#fff',
  },
  footer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  secondaryButton: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
    fontSize: 15,
  },
});