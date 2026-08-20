import React, { useState, useCallback, useEffect, memo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
  ScrollView, KeyboardAvoidingView, Platform, Alert, Image,
  StyleSheet, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../store';
import { progressPhotoService, ProgressPhoto } from '../../services/progressPhotoService';
import { COLORS } from '../../constants/theme';

const C = COLORS;
const { width: SW } = Dimensions.get('window');

/* ─── fitness goal options ─── */
const GOALS = [
  { key: 'weight_loss',    label: 'Weight Loss',    icon: 'fire',        color: '#FF6B6B' },
  { key: 'muscle_gain',    label: 'Muscle Gain',    icon: 'rocket',      color: '#4ECDC4' },
  { key: 'maintenance',    label: 'Maintenance',    icon: 'balance-scale', color: '#45B7D1' },
  { key: 'endurance',      label: 'Endurance',      icon: 'heartbeat',   color: '#96CEB4' },
  { key: 'flexibility',    label: 'Flexibility',    icon: 'leaf',        color: '#FFEAA7' },
] as const;

const ACTIVITY_LEVELS = [
  { key: 'sedentary',   label: 'Sedentary',     sub: 'Little/no exercise' },
  { key: 'light',       label: 'Light',         sub: '1-3 days/week' },
  { key: 'moderate',    label: 'Moderate',      sub: '3-5 days/week' },
  { key: 'active',      label: 'Active',        sub: '6-7 days/week' },
  { key: 'very_active', label: 'Very Active',   sub: 'Hard daily exercise' },
] as const;

const GENDERS = ['male', 'female', 'other'] as const;

/* ─── module-level sub-components ─── */
interface FieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  editable?: boolean;
}
const Field = memo(({ label, value, onChangeText, placeholder, keyboardType = 'default', editable = true }: FieldProps) => (
  <View style={styles.fieldWrap}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder ?? ''}
      placeholderTextColor={C.border}
      keyboardType={keyboardType}
      editable={editable}
    />
  </View>
));

interface GoalChipProps { goal: typeof GOALS[number]; selected: boolean; onPress: () => void; }
const GoalChip = memo(({ goal, selected, onPress }: GoalChipProps) => (
  <TouchableOpacity
    onPress={onPress}
    style={[
      styles.goalChip,
      selected && { backgroundColor: goal.color + '25', borderColor: goal.color },
    ]}>
    <FontAwesome name={goal.icon as any} size={18} color={selected ? goal.color : C.textSecondary} />
    <Text style={[styles.goalChipLabel, selected && { color: goal.color, fontWeight: '800' }]}>
      {goal.label}
    </Text>
    {selected && <FontAwesome name="check-circle" size={14} color={goal.color} style={{ marginLeft: 'auto' }} />}
  </TouchableOpacity>
));

interface PhotoCardProps { photo: ProgressPhoto; onDelete: (id: string) => void; }
const PhotoCard = memo(({ photo, onDelete }: PhotoCardProps) => (
  <View style={styles.photoCard}>
    <Image source={{ uri: photo.imageUrl }} style={styles.photoThumb} resizeMode="cover" />
    <View style={styles.photoInfo}>
      <Text style={styles.photoDate}>{new Date(photo.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
      {photo.caption ? <Text style={styles.photoCaption} numberOfLines={2}>{photo.caption}</Text> : null}
    </View>
    <TouchableOpacity onPress={() => onDelete(photo.id)} style={styles.photoDeleteBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
      <FontAwesome name="trash-o" size={16} color={C.danger} />
    </TouchableOpacity>
  </View>
));

/* ═══════════════════════════════════════════════
   MAIN SCREEN
═══════════════════════════════════════════════ */
export default function PreferencesModal() {
  const router = useRouter();
  const { user, updateUser } = useAuthStore();

  /* form state */
  const [fitnessGoal, setFitnessGoal] = useState(user?.fitnessGoal ?? '');
  const [targetWeight, setTargetWeight] = useState(user?.targetWeight?.toString() ?? '');
  const [height, setHeight]             = useState(user?.height?.toString() ?? '');
  const [weight, setWeight]             = useState(user?.weight?.toString() ?? '');
  const [age, setAge]                   = useState(user?.age?.toString() ?? '');
  const [gender, setGender]             = useState(user?.gender ?? '');
  const [activityLevel, setActivityLevel] = useState(user?.activityLevel ?? '');
  const [goalCalories, setGoalCalories] = useState(user?.goalCalories?.toString() ?? '');
  const [goalProtein, setGoalProtein]   = useState(user?.goalProtein?.toString() ?? '');
  const [goalCarbs, setGoalCarbs]       = useState(user?.goalCarbs?.toString() ?? '');
  const [goalFats, setGoalFats]         = useState(user?.goalFats?.toString() ?? '');

  /* photo state */
  const [photos, setPhotos]             = useState<ProgressPhoto[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [caption, setCaption]           = useState('');

  /* save state */
  const [saving, setSaving]             = useState(false);
  const [error, setError]               = useState('');
  const [activeSection, setActiveSection] = useState<'goals' | 'body' | 'nutrition' | 'photos'>('goals');

  /* stable callbacks */
  const setTW  = useCallback((v: string) => setTargetWeight(v), []);
  const setH   = useCallback((v: string) => setHeight(v), []);
  const setW   = useCallback((v: string) => setWeight(v), []);
  const setA   = useCallback((v: string) => setAge(v), []);
  const setGC  = useCallback((v: string) => setGoalCalories(v), []);
  const setGP  = useCallback((v: string) => setGoalProtein(v), []);
  const setGCr = useCallback((v: string) => setGoalCarbs(v), []);
  const setGF  = useCallback((v: string) => setGoalFats(v), []);
  const setCap = useCallback((v: string) => setCaption(v), []);

  /* load photos */
  useEffect(() => {
    setPhotosLoading(true);
    progressPhotoService.getAll()
      .then(setPhotos)
      .catch(() => {})
      .finally(() => setPhotosLoading(false));
  }, []);

  /* save preferences */
  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await updateUser({
        fitnessGoal: fitnessGoal || undefined,
        targetWeight: targetWeight ? Number(targetWeight) : undefined,
        height: height ? Number(height) : undefined,
        weight: weight ? Number(weight) : undefined,
        age: age ? Number(age) : undefined,
        gender: gender || undefined,
        activityLevel: activityLevel || undefined,
        goalCalories: goalCalories ? Number(goalCalories) : undefined,
        goalProtein: goalProtein ? Number(goalProtein) : undefined,
        goalCarbs: goalCarbs ? Number(goalCarbs) : undefined,
        goalFats: goalFats ? Number(goalFats) : undefined,
      });
      router.back();
    } catch (e: any) {
      setError(e.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  /* upload progress photo */
  const uploadPhoto = async (base64: string) => {
    if (!base64) return;
    setUploadingPhoto(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const imageUrl = `data:image/jpeg;base64,${base64}`;
      const saved = await progressPhotoService.upload(imageUrl, caption || undefined, today);
      setPhotos((prev) => [saved, ...prev]);
      setCaption('');
    } catch (e: any) {
      Alert.alert('Upload Failed', e.message || 'Could not upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const pickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission required', 'Allow photo library access'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      await uploadPhoto(result.assets[0].base64);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission required', 'Allow camera access'); return; }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      await uploadPhoto(result.assets[0].base64);
    }
  };

  const handleAddPhoto = () => {
    Alert.alert('Add Progress Photo', 'Choose source', [
      { text: 'Camera', onPress: takePhoto },
      { text: 'Photo Library', onPress: pickPhoto },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDeletePhoto = (id: string) => {
    Alert.alert('Delete Photo', 'Remove this progress photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await progressPhotoService.deletePhoto(id);
            setPhotos((prev) => prev.filter((p) => p.id !== id));
          } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to delete');
          }
        },
      },
    ]);
  };

  const SECTIONS = [
    { key: 'goals',     icon: 'bullseye',   label: 'Goals' },
    { key: 'body',      icon: 'user',       label: 'Body' },
    { key: 'nutrition', icon: 'cutlery',    label: 'Nutrition' },
    { key: 'photos',    icon: 'camera',     label: 'Photos' },
  ] as const;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Preferences & Goals</Text>
            <Text style={styles.subtitle}>Personalize your fitness journey</Text>
          </View>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <FontAwesome name="times" size={18} color={C.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Section tabs */}
        <View style={styles.sectionTabs}>
          {SECTIONS.map((s) => (
            <TouchableOpacity
              key={s.key}
              onPress={() => setActiveSection(s.key)}
              style={[styles.sectionTab, activeSection === s.key && styles.sectionTabActive]}>
              <FontAwesome name={s.icon as any} size={14} color={activeSection === s.key ? C.accent : C.textSecondary} />
              <Text style={[styles.sectionTabLabel, activeSection === s.key && { color: C.accent }]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

          {/* ── GOALS SECTION ── */}
          {activeSection === 'goals' && (
            <>
              <Text style={styles.sectionTitle}>Fitness Goal</Text>
              <Text style={styles.sectionDesc}>Choose your primary fitness objective so AI can tailor suggestions.</Text>
              {GOALS.map((g) => (
                <GoalChip
                  key={g.key}
                  goal={g}
                  selected={fitnessGoal === g.key}
                  onPress={() => setFitnessGoal(fitnessGoal === g.key ? '' : g.key)}
                />
              ))}

              <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Activity Level</Text>
              {ACTIVITY_LEVELS.map((a) => (
                <TouchableOpacity
                  key={a.key}
                  onPress={() => setActivityLevel(activityLevel === a.key ? '' : a.key)}
                  style={[
                    styles.activityChip,
                    activityLevel === a.key && { backgroundColor: C.accent + '20', borderColor: C.accent },
                  ]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.activityLabel, activityLevel === a.key && { color: C.accent }]}>{a.label}</Text>
                    <Text style={styles.activitySub}>{a.sub}</Text>
                  </View>
                  {activityLevel === a.key && <FontAwesome name="check-circle" size={18} color={C.accent} />}
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* ── BODY SECTION ── */}
          {activeSection === 'body' && (
            <>
              <Text style={styles.sectionTitle}>Body Stats</Text>
              <Text style={styles.sectionDesc}>Used to calculate BMI, caloric needs, and track progress.</Text>

              <Text style={styles.fieldGroupLabel}>Gender</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                {GENDERS.map((g) => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setGender(gender === g ? '' : g)}
                    style={[
                      styles.genderChip,
                      gender === g && { backgroundColor: C.accent + '25', borderColor: C.accent },
                    ]}>
                    <Text style={[styles.genderLabel, gender === g && { color: C.accent, fontWeight: '800' }]}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Field label="Age (years)" value={age} onChangeText={setA} placeholder="25" keyboardType="numeric" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Height (cm)" value={height} onChangeText={setH} placeholder="175" keyboardType="numeric" />
                </View>
              </View>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Field label="Current Weight (kg)" value={weight} onChangeText={setW} placeholder="70" keyboardType="decimal-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Target Weight (kg)" value={targetWeight} onChangeText={setTW} placeholder="65" keyboardType="decimal-pad" />
                </View>
              </View>

              {/* BMI preview */}
              {height && weight && (
                <View style={styles.bmiCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bmiLabel}>BMI</Text>
                    <Text style={styles.bmiValue}>
                      {(Number(weight) / Math.pow(Number(height) / 100, 2)).toFixed(1)}
                    </Text>
                    <Text style={styles.bmiCategory}>
                      {(() => {
                        const bmi = Number(weight) / Math.pow(Number(height) / 100, 2);
                        if (bmi < 18.5) return 'Underweight';
                        if (bmi < 25) return 'Normal weight';
                        if (bmi < 30) return 'Overweight';
                        return 'Obese';
                      })()}
                    </Text>
                  </View>
                  <FontAwesome name="bar-chart" size={32} color={C.accent} style={{ opacity: 0.5 }} />
                </View>
              )}
            </>
          )}

          {/* ── NUTRITION SECTION ── */}
          {activeSection === 'nutrition' && (
            <>
              <Text style={styles.sectionTitle}>Daily Nutrition Goals</Text>
              <Text style={styles.sectionDesc}>Set your daily macro targets to track in the Diet tab.</Text>

              <Field label="Daily Calories (kcal)" value={goalCalories} onChangeText={setGC} placeholder="2000" keyboardType="numeric" />

              <View style={styles.macroGrid}>
                {[
                  { label: 'Protein (g)', value: goalProtein, setter: setGP, color: '#4ECDC4' },
                  { label: 'Carbs (g)',   value: goalCarbs,   setter: setGCr, color: '#FFE66D' },
                  { label: 'Fats (g)',    value: goalFats,    setter: setGF, color: '#FF6B6B' },
                ].map(({ label, value, setter, color }) => (
                  <View key={label} style={[styles.macroCard, { borderTopColor: color, borderTopWidth: 3 }]}>
                    <Text style={[styles.macroLabel, { color }]}>{label}</Text>
                    <TextInput
                      style={styles.macroInput}
                      value={value}
                      onChangeText={setter}
                      placeholder="0"
                      placeholderTextColor={C.border}
                      keyboardType="numeric"
                    />
                  </View>
                ))}
              </View>

              {goalCalories && goalProtein && goalCarbs && goalFats && (
                <View style={styles.macroSummary}>
                  <Text style={styles.macroSummaryTitle}>Macro Split</Text>
                  <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 8 }}>
                    {[
                      { val: Number(goalProtein) * 4, color: '#4ECDC4' },
                      { val: Number(goalCarbs) * 4, color: '#FFE66D' },
                      { val: Number(goalFats) * 9, color: '#FF6B6B' },
                    ].map(({ val, color }, i) => {
                      const total = Number(goalProtein) * 4 + Number(goalCarbs) * 4 + Number(goalFats) * 9;
                      return <View key={i} style={{ flex: total > 0 ? val / total : 1, backgroundColor: color }} />;
                    })}
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                    {[
                      { label: 'Protein', val: Number(goalProtein), cals: Number(goalProtein) * 4, color: '#4ECDC4' },
                      { label: 'Carbs', val: Number(goalCarbs), cals: Number(goalCarbs) * 4, color: '#FFE66D' },
                      { label: 'Fats', val: Number(goalFats), cals: Number(goalFats) * 9, color: '#FF6B6B' },
                    ].map(({ label, val, cals, color }) => (
                      <View key={label} style={{ alignItems: 'center' }}>
                        <Text style={{ color, fontWeight: '800', fontSize: 13 }}>{val}g</Text>
                        <Text style={{ color: C.textSecondary, fontSize: 10 }}>{cals} kcal</Text>
                        <Text style={{ color: C.textSecondary, fontSize: 10 }}>{label}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </>
          )}

          {/* ── PHOTOS SECTION ── */}
          {activeSection === 'photos' && (
            <>
              <Text style={styles.sectionTitle}>Progress Photos</Text>
              <Text style={styles.sectionDesc}>Upload body transformation photos to see your change over time.</Text>

              {/* Caption input + upload button */}
              <View style={styles.uploadCard}>
                <FontAwesome name="camera" size={24} color={C.accent} style={{ marginBottom: 12 }} />
                <Text style={{ color: C.textPrimary, fontWeight: '700', fontSize: 16, marginBottom: 4 }}>Add Today's Photo</Text>
                <Text style={{ color: C.textSecondary, fontSize: 13, marginBottom: 16, textAlign: 'center' }}>
                  Capture your current physique to compare progress
                </Text>
                <TextInput
                  style={styles.captionInput}
                  value={caption}
                  onChangeText={setCap}
                  placeholder="Optional caption (e.g. Week 4 check-in)"
                  placeholderTextColor={C.border}
                />
                <TouchableOpacity
                  onPress={handleAddPhoto}
                  disabled={uploadingPhoto}
                  style={[styles.uploadBtn, uploadingPhoto && { opacity: 0.7 }]}>
                  {uploadingPhoto
                    ? <ActivityIndicator color="white" size="small" />
                    : <>
                      <FontAwesome name="plus" size={14} color="white" />
                      <Text style={{ color: 'white', fontWeight: '800', marginLeft: 8 }}>Upload Photo</Text>
                    </>
                  }
                </TouchableOpacity>
              </View>

              {/* Photo timeline */}
              <Text style={[styles.fieldGroupLabel, { marginTop: 4 }]}>
                Timeline ({photos.length} photos)
              </Text>

              {photosLoading ? (
                <ActivityIndicator color={C.accent} style={{ marginTop: 24 }} />
              ) : photos.length === 0 ? (
                <View style={styles.emptyPhotos}>
                  <FontAwesome name="image" size={40} color={C.border} />
                  <Text style={{ color: C.textSecondary, marginTop: 12, textAlign: 'center' }}>
                    No photos yet.{'\n'}Add your first progress photo!
                  </Text>
                </View>
              ) : (
                photos.map((p) => (
                  <PhotoCard key={p.id} photo={p} onDelete={handleDeletePhoto} />
                ))
              )}
            </>
          )}

          {/* Error */}
          {error ? (
            <View style={styles.errorBox}>
              <FontAwesome name="exclamation-circle" size={14} color={C.danger} />
              <Text style={{ color: C.danger, marginLeft: 8, fontWeight: '600' }}>{error}</Text>
            </View>
          ) : null}

          {/* Save button — only for goals/body/nutrition */}
          {activeSection !== 'photos' && (
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={[styles.saveBtn, saving && { opacity: 0.7 }]}>
              {saving
                ? <ActivityIndicator color="white" />
                : <Text style={styles.saveBtnText}>Save Preferences</Text>
              }
            </TouchableOpacity>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bgPrimary },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  title: { color: C.textPrimary, fontSize: 22, fontWeight: '900' },
  subtitle: { color: C.textSecondary, fontSize: 13, marginTop: 2 },
  closeBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: C.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: C.border,
  },

  sectionTabs: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  sectionTab: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 2, borderBottomColor: 'transparent', gap: 4,
  },
  sectionTabActive: { borderBottomColor: C.accent },
  sectionTabLabel: {
    fontSize: 10, fontWeight: '700', textTransform: 'uppercase',
    color: C.textSecondary, letterSpacing: 0.5,
  },

  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 },

  sectionTitle: { color: C.textPrimary, fontSize: 18, fontWeight: '800', marginBottom: 6 },
  sectionDesc: { color: C.textSecondary, fontSize: 13, marginBottom: 20, lineHeight: 19 },

  // Goal chips
  goalChip: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: C.card, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: C.border, marginBottom: 10,
  },
  goalChipLabel: { color: C.textSecondary, fontSize: 15, fontWeight: '600', flex: 1 },

  // Activity chips
  activityChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.card, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: C.border, marginBottom: 8,
  },
  activityLabel: { color: C.textPrimary, fontWeight: '700', fontSize: 14 },
  activitySub: { color: C.textSecondary, fontSize: 12, marginTop: 2 },

  // Body stats
  fieldGroupLabel: {
    color: C.textSecondary, fontSize: 11, fontWeight: '800',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10,
  },
  row: { flexDirection: 'row', gap: 12 },
  genderChip: {
    flex: 1, alignItems: 'center', paddingVertical: 12,
    backgroundColor: C.card, borderRadius: 12,
    borderWidth: 1, borderColor: C.border,
  },
  genderLabel: { color: C.textSecondary, fontWeight: '600', textTransform: 'capitalize' },

  bmiCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.accent + '15', borderRadius: 16, padding: 18,
    borderWidth: 1, borderColor: C.accent + '40', marginTop: 8,
  },
  bmiLabel: { color: C.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  bmiValue: { color: C.accent, fontSize: 36, fontWeight: '900', letterSpacing: -1 },
  bmiCategory: { color: C.textSecondary, fontSize: 13, marginTop: 2 },

  // Nutrition
  macroGrid: { flexDirection: 'row', gap: 10, marginTop: 4, marginBottom: 16 },
  macroCard: {
    flex: 1, backgroundColor: C.card, borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: C.border,
  },
  macroLabel: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase', marginBottom: 8 },
  macroInput: {
    color: C.textPrimary, fontSize: 20, fontWeight: '900',
    borderBottomWidth: 1, borderBottomColor: C.border, paddingBottom: 4,
  },
  macroSummary: {
    backgroundColor: C.card, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: C.border,
  },
  macroSummaryTitle: { color: C.textSecondary, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },

  // Fields
  fieldWrap: { marginBottom: 16 },
  fieldLabel: {
    color: C.textSecondary, fontSize: 11, fontWeight: '800',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8,
  },
  input: {
    backgroundColor: C.inputBg, borderRadius: 14, paddingHorizontal: 16,
    paddingVertical: 14, color: C.textPrimary,
    borderWidth: 1, borderColor: C.border, fontSize: 15,
  },

  // Photos
  uploadCard: {
    backgroundColor: C.card, borderRadius: 20, padding: 24,
    borderWidth: 1, borderColor: C.border,
    alignItems: 'center', marginBottom: 24,
    borderStyle: 'dashed',
  },
  captionInput: {
    backgroundColor: C.inputBg, borderRadius: 12, padding: 12,
    color: C.textPrimary, borderWidth: 1, borderColor: C.border,
    fontSize: 14, width: '100%', marginBottom: 16, textAlign: 'center',
  },
  uploadBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.accent, borderRadius: 14,
    paddingHorizontal: 24, paddingVertical: 14,
  },
  photoCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.card, borderRadius: 16,
    padding: 12, marginBottom: 10,
    borderWidth: 1, borderColor: C.border, gap: 12,
  },
  photoThumb: { width: 64, height: 80, borderRadius: 10 },
  photoInfo: { flex: 1 },
  photoDate: { color: C.textPrimary, fontWeight: '700', fontSize: 14 },
  photoCaption: { color: C.textSecondary, fontSize: 12, marginTop: 4 },
  photoDeleteBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: C.danger + '15', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: C.danger + '40',
  },
  emptyPhotos: {
    alignItems: 'center', paddingVertical: 40,
    backgroundColor: C.card, borderRadius: 16,
    borderWidth: 1, borderColor: C.border,
  },

  // Save
  saveBtn: {
    backgroundColor: C.accent, borderRadius: 18,
    paddingVertical: 18, alignItems: 'center', marginTop: 24,
    shadowColor: C.accent, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  saveBtnText: { color: 'white', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },

  errorBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.danger + '15', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: C.danger + '40', marginTop: 16,
  },
});
