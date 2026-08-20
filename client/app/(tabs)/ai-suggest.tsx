import React, { useState, useCallback, memo, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, ActivityIndicator,
  StyleSheet, Alert, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { aiService } from '../../services/aiService';
import { mealPlanService, MealPlan } from '../../services/mealPlanService';
import { useDietStore, useWorkoutStore, useAuthStore } from '../../store';
import { MEAL_TYPES } from '../../constants';
import { COLORS } from '../../constants/theme';
import { gymService } from '../../services/gymService';

const C = COLORS;

const FITNESS_GOALS = [
  { key: 'weight_loss', label: '🔥 Weight Loss' },
  { key: 'muscle_gain', label: '💪 Muscle Gain' },
  { key: 'maintenance', label: '⚖️ Maintenance' },
  { key: 'endurance', label: '🏃 Endurance' },
  { key: 'flexibility', label: '🧘 Flexibility' },
] as const;

const WORKOUT_GOALS = ['Weight Loss', 'Muscle Gain', 'Endurance', 'Flexibility', 'General Fitness', 'Strength'];
const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
const DIFF_COLORS: Record<string, string> = { beginner: C.success, intermediate: C.warning, advanced: C.danger };

/* ── Module-level components ── */
const Pill = memo(({ label, active, onPress, color }: { label: string; active: boolean; onPress: () => void; color?: string }) => (
  <TouchableOpacity onPress={onPress} style={[styles.pill, active && { backgroundColor: color ?? C.accent, borderColor: color ?? C.accent }]}>
    <Text style={[styles.pillText, active && { color: 'white' }]}>{label}</Text>
  </TouchableOpacity>
));

const SuggestionCard = memo(({ item }: { item: any }) => (
  <View style={styles.card}>
    <View style={styles.cardRow}>
      <Text style={styles.cardTitle}>{item.foodName}</Text>
      <Text style={{ color: C.accent, fontWeight: '900', fontSize: 16 }}>{item.calories} kcal</Text>
    </View>
    <View style={styles.macroRow}>
      <Text style={[styles.macro, { color: '#EF4444' }]}>P {item.protein}g</Text>
      <Text style={[styles.macro, { color: C.warning }]}>C {item.carbs}g</Text>
      <Text style={[styles.macro, { color: C.success }]}>F {item.fats}g</Text>
    </View>
    {item.reason ? <Text style={styles.reason}>"{item.reason}"</Text> : null}
  </View>
));

const ExerciseCard = memo(({ ex }: { ex: any }) => (
  <View style={styles.card}>
    <View style={styles.cardRow}>
      <Text style={[styles.cardTitle, { flex: 1 }]}>{ex.name}</Text>
      {ex.difficulty && (
        <View style={[styles.diffBadge, { backgroundColor: (DIFF_COLORS[ex.difficulty] ?? C.textSecondary) + '25' }]}>
          <Text style={[styles.diffText, { color: DIFF_COLORS[ex.difficulty] ?? C.textSecondary }]}>{ex.difficulty}</Text>
        </View>
      )}
    </View>
    {ex.muscleGroup ? <Text style={{ color: C.textSecondary, fontSize: 11, marginBottom: 6 }}>{ex.muscleGroup}</Text> : null}
    <View style={styles.macroRow}>
      {ex.sets ? <Text style={styles.meta}>{ex.sets} sets</Text> : null}
      {ex.reps ? <Text style={styles.meta}>{ex.reps} reps</Text> : null}
      {ex.duration ? <Text style={[styles.meta, { color: '#A855F7' }]}>{ex.duration}</Text> : null}
    </View>
    {ex.instructions ? <Text style={styles.reason}>{ex.instructions}</Text> : null}
  </View>
));

/* ── Food Tab ── */
function FoodTab({ fitnessGoal }: { fitnessGoal: string }) {
  const { dailyGoals, meals } = useDietStore();
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('lunch');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const currentCalories = meals.reduce((s, m) => s + m.calories, 0);
  const calPct = Math.min((currentCalories / dailyGoals.calories) * 100, 100);

  const handleSuggest = async () => {
    setLoading(true); setError(''); setSuggestions([]);
    try {
      const result = await aiService.getSuggestions(currentCalories, dailyGoals.calories, mealType);
      const list = Array.isArray(result) ? result : (result as any)?.suggestions ?? [];
      setSuggestions(list);
    } catch (e: any) { setError(e.message || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <>
      {/* Goal badge */}
      {fitnessGoal && (
        <View style={styles.goalBadge}>
          <Text style={styles.goalBadgeText}>
            {FITNESS_GOALS.find((g) => g.key === fitnessGoal)?.label ?? fitnessGoal} · AI-powered suggestions
          </Text>
        </View>
      )}

      {/* Calorie progress */}
      <View style={styles.progressCard}>
        <Text style={styles.sectionLabel}>Calories Today</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 12 }}>
          <Text style={{ fontSize: 32, fontWeight: '900', color: C.textPrimary }}>{currentCalories}</Text>
          <Text style={{ fontSize: 14, color: C.textSecondary, marginBottom: 5, marginLeft: 6 }}>/ {dailyGoals.calories} kcal</Text>
        </View>
        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: `${calPct}%` }]} />
        </View>
        <Text style={{ marginTop: 8, color: C.textSecondary, fontSize: 12 }}>
          {Math.max(0, dailyGoals.calories - currentCalories)} kcal remaining
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Meal Type</Text>
      <View style={styles.pillRow}>
        {MEAL_TYPES.map((t) => <Pill key={t} label={t} active={mealType === t} onPress={() => setMealType(t)} />)}
      </View>

      <TouchableOpacity onPress={handleSuggest} disabled={loading} style={styles.primaryBtn}>
        {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>✨ Get AI Suggestions</Text>}
      </TouchableOpacity>

      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
      {suggestions.map((item, i) => <SuggestionCard key={i} item={item} />)}
      {suggestions.length === 0 && !loading && (
        <View style={styles.emptyState}>
          <FontAwesome name="cutlery" size={40} color={C.border} />
          <Text style={styles.emptyText}>Get personalized meal suggestions based on your goal</Text>
        </View>
      )}
    </>
  );
}

/* ── Workout Tab ── */
function WorkoutTab() {
  const [experience, setExperience] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggleGoal = (g: string) => setSelectedGoals((p) => p.includes(g) ? p.filter((x) => x !== g) : [...p, g]);

  const handleSuggest = async () => {
    if (!selectedGoals.length) { setError('Select at least one goal'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await aiService.getWorkoutSuggestions(experience, selectedGoals);
      setResult(res);
    } catch (e: any) { setError(e.message || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <>
      <Text style={styles.sectionLabel}>Experience Level</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
        {EXPERIENCE_LEVELS.map((lvl) => (
          <TouchableOpacity
            key={lvl}
            onPress={() => setExperience(lvl)}
            style={[styles.expBtn, experience === lvl && styles.expBtnActive]}>
            <Text style={[styles.expText, experience === lvl && { color: 'white' }]}>{lvl}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.sectionLabel}>Goals</Text>
      <View style={styles.pillRow}>
        {WORKOUT_GOALS.map((g) => (
          <Pill key={g} label={g} active={selectedGoals.includes(g)} onPress={() => toggleGoal(g)} color={C.success} />
        ))}
      </View>

      <TouchableOpacity onPress={handleSuggest} disabled={loading} style={[styles.primaryBtn, { backgroundColor: C.success }]}>
        {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>🚀 Generate Workout Plan</Text>}
      </TouchableOpacity>

      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

      {result?.notes && <View style={[styles.card, { borderLeftWidth: 3, borderLeftColor: C.success }]}>
        <Text style={{ color: C.textSecondary, fontSize: 13, lineHeight: 20 }}>{result.notes}</Text>
        {result.duration && <Text style={{ color: C.success, fontWeight: '700', marginTop: 6 }}>⏱ {result.duration}</Text>}
      </View>}
      {result?.exercises?.map((ex: any, i: number) => <ExerciseCard key={i} ex={ex} />)}

      {!result && !loading && (
        <View style={styles.emptyState}>
          <FontAwesome name="heartbeat" size={40} color={C.border} />
          <Text style={styles.emptyText}>Generate a workout plan tailored to your goals and gym equipment</Text>
        </View>
      )}
    </>
  );
}

/* ── Meal Plans Tab (Owner/Trainer) ── */
function MealPlansTab() {
  const { user } = useAuthStore();
  const [members, setMembers] = useState<any[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [generating, setGenerating] = useState(false);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [expandedPlan, setExpandedPlan] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Load members depending on role
    const load = async () => {
      try {
        const list = await gymService.getMembers(user?.role === 'owner' ? undefined : undefined);
        setMembers(list);
        if (list.length > 0) setSelectedMemberId(list[0].userId);
      } catch {}
    };
    void load();
  }, []);

  useEffect(() => {
    if (!selectedMemberId) return;
    setLoadingPlans(true);
    mealPlanService.getMemberPlans(selectedMemberId)
      .then(setPlans).catch(() => {}).finally(() => setLoadingPlans(false));
  }, [selectedMemberId]);

  const handleGenerate = async () => {
    if (!selectedMemberId) { setError('Select a member first'); return; }
    setGenerating(true); setError('');
    try {
      const aiPlan = await mealPlanService.generateAIPlan(selectedMemberId);
      if (aiPlan?.meals?.length) {
        const saved = await mealPlanService.createPlan({
          memberId: selectedMemberId,
          title: aiPlan.title ?? 'AI Meal Plan',
          description: aiPlan.description,
          meals: aiPlan.meals,
        });
        setPlans((p) => [saved, ...p]);
        Alert.alert('✅ Plan Created', 'AI meal plan saved for the member.');
      }
    } catch (e: any) { setError(e.message || 'Failed'); }
    finally { setGenerating(false); }
  };

  const handleDelete = async (planId: string) => {
    Alert.alert('Delete Plan', 'Remove this meal plan?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await mealPlanService.deletePlan(planId);
            setPlans((p) => p.filter((x) => x.id !== planId));
          } catch (e: any) { Alert.alert('Error', e.message); }
        },
      },
    ]);
  };

  const MEAL_ICONS: Record<string, string> = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎' };

  return (
    <>
      {members.length === 0 ? (
        <View style={styles.emptyState}>
          <FontAwesome name="users" size={40} color={C.border} />
          <Text style={styles.emptyText}>No members found. Add members to your gym first.</Text>
        </View>
      ) : (
        <>
          <Text style={styles.sectionLabel}>Select Member</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            {members.map((m) => (
              <TouchableOpacity
                key={m.id}
                onPress={() => setSelectedMemberId(m.userId)}
                style={[styles.memberChip, selectedMemberId === m.userId && styles.memberChipActive]}>
                <Text style={{ color: selectedMemberId === m.userId ? 'white' : C.textSecondary, fontWeight: '600' }}>
                  {m.name || m.email}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity onPress={handleGenerate} disabled={generating} style={[styles.primaryBtn, { backgroundColor: '#A855F7' }]}>
            {generating ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>🤖 Generate AI Meal Plan</Text>}
          </TouchableOpacity>

          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

          <Text style={styles.sectionLabel}>Saved Plans ({plans.length})</Text>
          {loadingPlans ? <ActivityIndicator color={C.accent} style={{ marginVertical: 20 }} /> : null}
          {plans.map((plan) => (
            <View key={plan.id} style={[styles.card, { borderLeftWidth: 3, borderLeftColor: '#A855F7' }]}>
              <TouchableOpacity
                onPress={() => setExpandedPlan(expandedPlan === plan.id ? null : plan.id)}
                style={styles.cardRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{plan.title}</Text>
                  {plan.description ? <Text style={{ color: C.textSecondary, fontSize: 12, marginTop: 2 }}>{plan.description}</Text> : null}
                  <Text style={{ color: C.textSecondary, fontSize: 11, marginTop: 4 }}>
                    By {plan.createdBy?.name} · {new Date(plan.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <FontAwesome name={expandedPlan === plan.id ? 'chevron-up' : 'chevron-down'} size={12} color={C.textSecondary} />
                  <TouchableOpacity onPress={() => handleDelete(plan.id)}>
                    <FontAwesome name="trash-o" size={16} color={C.danger} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>

              {expandedPlan === plan.id && Array.isArray(plan.meals) && (
                <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12 }}>
                  {(plan.meals as any[]).map((meal, i) => (
                    <View key={i} style={styles.mealRow}>
                      <Text style={{ fontSize: 16 }}>{MEAL_ICONS[meal.mealType] ?? '🍽️'}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: C.textPrimary, fontWeight: '700' }}>{meal.name}</Text>
                        <View style={styles.macroRow}>
                          <Text style={[styles.macro, { color: C.accent }]}>{meal.calories} kcal</Text>
                          <Text style={[styles.macro, { color: '#EF4444' }]}>P {meal.protein}g</Text>
                          <Text style={[styles.macro, { color: C.warning }]}>C {meal.carbs}g</Text>
                        </View>
                        {meal.notes ? <Text style={{ color: C.textSecondary, fontSize: 11, marginTop: 2 }}>{meal.notes}</Text> : null}
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
          {!loadingPlans && plans.length === 0 && (
            <View style={[styles.emptyState, { marginTop: 10 }]}>
              <Text style={styles.emptyText}>No meal plans yet. Generate one with AI above.</Text>
            </View>
          )}
        </>
      )}
    </>
  );
}

/* ── My Meal Plans Tab (Member) ── */
function MyPlansTab() {
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const MEAL_ICONS: Record<string, string> = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎' };

  useEffect(() => {
    mealPlanService.getMyPlans().then(setPlans).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <ActivityIndicator color={C.accent} style={{ marginTop: 40 }} />;
  if (plans.length === 0) return (
    <View style={styles.emptyState}>
      <FontAwesome name="cutlery" size={40} color={C.border} />
      <Text style={styles.emptyText}>Your trainer or gym owner hasn't created any meal plans for you yet.</Text>
    </View>
  );

  return (
    <>
      <Text style={styles.sectionLabel}>Your Meal Plans ({plans.length})</Text>
      {plans.map((plan) => (
        <View key={plan.id} style={[styles.card, { borderLeftWidth: 3, borderLeftColor: '#A855F7' }]}>
          <TouchableOpacity onPress={() => setExpanded(expanded === plan.id ? null : plan.id)} style={styles.cardRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{plan.title}</Text>
              {plan.description ? <Text style={{ color: C.textSecondary, fontSize: 12, marginTop: 2 }}>{plan.description}</Text> : null}
              <Text style={{ color: C.textSecondary, fontSize: 11, marginTop: 4 }}>
                From {plan.createdBy?.name} · {new Date(plan.createdAt).toLocaleDateString()}
              </Text>
            </View>
            <FontAwesome name={expanded === plan.id ? 'chevron-up' : 'chevron-down'} size={12} color={C.textSecondary} />
          </TouchableOpacity>
          {expanded === plan.id && Array.isArray(plan.meals) && (
            <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12 }}>
              {(plan.meals as any[]).map((meal, i) => (
                <View key={i} style={styles.mealRow}>
                  <Text style={{ fontSize: 16 }}>{MEAL_ICONS[meal.mealType] ?? '🍽️'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.textPrimary, fontWeight: '700' }}>{meal.name}</Text>
                    <View style={styles.macroRow}>
                      <Text style={[styles.macro, { color: C.accent }]}>{meal.calories} kcal</Text>
                      <Text style={[styles.macro, { color: '#EF4444' }]}>P {meal.protein}g</Text>
                      <Text style={[styles.macro, { color: C.warning }]}>C {meal.carbs}g</Text>
                    </View>
                    {meal.notes ? <Text style={{ color: C.textSecondary, fontSize: 11, marginTop: 2 }}>{meal.notes}</Text> : null}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}
    </>
  );
}

/* ═══ MAIN SCREEN ══════════════════════════════════════════════ */
export default function AISuggestScreen() {
  const { user } = useAuthStore();
  const isOwnerOrTrainer = user?.role === 'owner' || user?.role === 'trainer';
  const isMember = user?.role === 'member';

  type Tab = 'food' | 'workout' | 'plans';
  const [activeTab, setActiveTab] = useState<Tab>('food');

  const TABS: Array<{ key: Tab; label: string; icon: string }> = [
    { key: 'food', label: '🥗 Food', icon: 'cutlery' },
    { key: 'workout', label: '💪 Workout', icon: 'heartbeat' },
    ...(isOwnerOrTrainer ? [{ key: 'plans' as Tab, label: '📋 Plans', icon: 'list-alt' }] : []),
    ...(isMember ? [{ key: 'plans' as Tab, label: '📋 My Plans', icon: 'list-alt' }] : []),
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setActiveTab(t.key)}
            style={[styles.tab, activeTab === t.key && styles.tabActive]}>
            <Text style={[styles.tabText, activeTab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {activeTab === 'food' && <FoodTab fitnessGoal={user?.fitnessGoal ?? ''} />}
        {activeTab === 'workout' && <WorkoutTab />}
        {activeTab === 'plans' && isOwnerOrTrainer && <MealPlansTab />}
        {activeTab === 'plans' && isMember && <MyPlansTab />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bgPrimary },
  tabBar: { flexDirection: 'row', backgroundColor: C.card, marginHorizontal: 20, marginTop: 20, borderRadius: 16, padding: 4, borderWidth: 1, borderColor: C.border },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12 },
  tabActive: { backgroundColor: C.accent },
  tabText: { color: C.textSecondary, fontWeight: '700', fontSize: 13 },
  tabTextActive: { color: 'white' },
  scrollContent: { padding: 20, paddingBottom: 100 },

  sectionLabel: { color: C.textSecondary, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 12, marginTop: 16 },
  goalBadge: { backgroundColor: C.accent + '20', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, marginBottom: 16, borderWidth: 1, borderColor: C.accent + '40' },
  goalBadgeText: { color: C.accent, fontWeight: '700', fontSize: 13, textAlign: 'center' },

  progressCard: { backgroundColor: C.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.border, marginBottom: 4 },
  progressBg: { height: 8, backgroundColor: C.bgPrimary, borderRadius: 10, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: C.accent, borderRadius: 10 },

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 30, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  pillText: { color: C.textSecondary, fontWeight: '700', fontSize: 13, textTransform: 'capitalize' },

  primaryBtn: { paddingVertical: 16, borderRadius: 16, alignItems: 'center', marginVertical: 20, backgroundColor: C.accent, elevation: 4 },
  btnText: { color: 'white', fontWeight: '900', fontSize: 15 },

  card: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { color: C.textPrimary, fontWeight: '800', fontSize: 15 },
  macroRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  macro: { fontSize: 12, fontWeight: '700' },
  reason: { marginTop: 8, fontSize: 13, color: C.textSecondary, fontStyle: 'italic', lineHeight: 18 },
  meta: { color: C.textSecondary, fontSize: 13, fontWeight: '600' },
  diffBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  diffText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },

  expBtn: { flex: 1, paddingVertical: 12, borderRadius: 14, backgroundColor: C.card, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  expBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
  expText: { color: C.textSecondary, fontWeight: '700', textTransform: 'capitalize' },

  memberChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: C.card, marginRight: 8, borderWidth: 1, borderColor: C.border },
  memberChipActive: { backgroundColor: C.accent, borderColor: C.accent },
  mealRow: { flexDirection: 'row', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border + '30', alignItems: 'flex-start' },

  emptyState: { alignItems: 'center', marginTop: 30, paddingHorizontal: 30 },
  emptyText: { color: C.textSecondary, textAlign: 'center', marginTop: 12, lineHeight: 22, fontSize: 14 },
  errorBox: { backgroundColor: C.dangerBg, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: C.danger, marginBottom: 16 },
  errorText: { color: C.danger, fontWeight: '600', textAlign: 'center' },
});
