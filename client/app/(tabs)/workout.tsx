import React, { useEffect, useState, useCallback, useMemo, memo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Modal, TextInput,
  ActivityIndicator, Alert, FlatList, SafeAreaView, KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useWorkoutStore } from '../../store';
import {
  MUSCLE_GROUPS, MUSCLE_COLORS, MUSCLE_ICONS, EXERCISES, getMuscleGroup,
  type MuscleGroup,
} from '../../constants/exercises';
import { COLORS } from '../../constants/theme';
import { WorkoutEntry } from '../../types';

const C = COLORS;

/* ═══════════════════════════════════════════════════════════
   MODULE-LEVEL COMPONENTS  (prevents keyboard dismissal)
═══════════════════════════════════════════════════════════ */

interface NumberInputProps {
  label: string; value: string;
  onChangeText: (v: string) => void; suffix?: string; editable?: boolean;
}
const NumberInput = memo(({ label, value, onChangeText, suffix, editable = true }: NumberInputProps) => (
  <View style={{ flex: 1 }}>
    <Text style={{ color: C.textSecondary, fontSize: 11, fontWeight: '700', marginBottom: 5, textTransform: 'uppercase' }}>{label}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.inputBg, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingHorizontal: 10 }}>
      <TextInput
        style={{ flex: 1, color: C.textPrimary, fontSize: 16, fontWeight: '700', paddingVertical: 10, textAlign: 'center' }}
        value={value}
        onChangeText={onChangeText}
        keyboardType="decimal-pad"
        editable={editable}
        selectTextOnFocus
        placeholderTextColor={C.border}
        placeholder="0"
      />
      {suffix ? <Text style={{ color: C.textSecondary, fontSize: 12 }}>{suffix}</Text> : null}
    </View>
  </View>
));

interface ExerciseCardProps {
  item: WorkoutEntry; onDelete: (id: string, name: string) => void; muscleColor: string;
}
const ExerciseCard = memo(({ item, onDelete, muscleColor }: ExerciseCardProps) => {
  const volume = item.sets * item.reps * (item.weight ?? 1);
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 10, borderLeftWidth: 3, borderLeftColor: muscleColor }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.textPrimary, fontWeight: '800', fontSize: 15 }}>{item.exerciseName}</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
            <View style={{ backgroundColor: C.cardAlt, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: muscleColor, fontWeight: '800', fontSize: 14 }}>{item.sets}</Text>
              <Text style={{ color: C.textSecondary, fontSize: 11 }}>sets</Text>
            </View>
            <View style={{ backgroundColor: C.cardAlt, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: muscleColor, fontWeight: '800', fontSize: 14 }}>{item.reps}</Text>
              <Text style={{ color: C.textSecondary, fontSize: 11 }}>reps</Text>
            </View>
            {item.weight ? (
              <View style={{ backgroundColor: C.cardAlt, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={{ color: C.accent, fontWeight: '800', fontSize: 14 }}>{item.weight}</Text>
                <Text style={{ color: C.textSecondary, fontSize: 11 }}>kg</Text>
              </View>
            ) : null}
          </View>
          <Text style={{ color: C.border, fontSize: 11, marginTop: 6 }}>
            Volume: {item.weight ? `${volume} kg` : `${item.sets * item.reps} reps`}
          </Text>
          {item.notes ? <Text style={{ color: C.textSecondary, fontSize: 12, fontStyle: 'italic', marginTop: 4 }}>{item.notes}</Text> : null}
        </View>
        <TouchableOpacity onPress={() => onDelete(item.id, item.exerciseName)} style={{ padding: 6, marginLeft: 8 }}>
          <FontAwesome name="trash-o" size={16} color={C.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
});

interface MuscleChipProps { group: MuscleGroup; active: boolean; count: number; onPress: () => void; }
const MuscleChip = memo(({ group, active, count, onPress }: MuscleChipProps) => (
  <TouchableOpacity
    onPress={onPress}
    style={{
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8,
      backgroundColor: active ? MUSCLE_COLORS[group] : C.card,
      flexDirection: 'row', alignItems: 'center', gap: 5,
    }}>
    <Text style={{ color: active ? 'white' : C.textSecondary, fontWeight: '700', fontSize: 13 }}>{group}</Text>
    {count > 0 && (
      <View style={{ backgroundColor: active ? 'rgba(255,255,255,0.3)' : C.cardAlt, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 }}>
        <Text style={{ color: active ? 'white' : MUSCLE_COLORS[group], fontSize: 11, fontWeight: '800' }}>{count}</Text>
      </View>
    )}
  </TouchableOpacity>
));

/* ═══════════════════════════════════════════════════════════
   EXERCISE PICKER MODAL
═══════════════════════════════════════════════════════════ */
interface PickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (name: string, group: MuscleGroup) => void;
}
function ExercisePickerModal({ visible, onClose, onSelect }: PickerProps) {
  const [activeGroup, setActiveGroup] = useState<MuscleGroup>('Chest');
  const [customName, setCustomName] = useState('');
  const [customGroup, setCustomGroup] = useState<MuscleGroup>('Core');

  const handleCustomAdd = () => {
    if (!customName.trim()) return;
    onSelect(customName.trim(), customGroup);
    setCustomName('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.border }}>
          <Text style={{ color: C.textPrimary, fontSize: 20, fontWeight: '800' }}>Pick Exercise</Text>
          <TouchableOpacity onPress={onClose}><FontAwesome name="times" size={22} color={C.textSecondary} /></TouchableOpacity>
        </View>

        {/* Muscle group tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 52, borderBottomWidth: 1, borderBottomColor: C.border }}>
          <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}>
            {MUSCLE_GROUPS.map((g) => (
              <TouchableOpacity key={g} onPress={() => setActiveGroup(g)}
                style={{ paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, backgroundColor: activeGroup === g ? MUSCLE_COLORS[g] : C.card }}>
                <Text style={{ color: activeGroup === g ? 'white' : C.textSecondary, fontWeight: '700', fontSize: 13 }}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {/* Exercise grid */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 28 }}>
            {EXERCISES[activeGroup].map((ex) => (
              <TouchableOpacity key={ex} onPress={() => onSelect(ex, activeGroup)}
                style={{ backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: C.border }}>
                <Text style={{ color: C.textPrimary, fontWeight: '600' }}>{ex}</Text>
                <Text style={{ color: MUSCLE_COLORS[activeGroup], fontSize: 11, marginTop: 2 }}>{activeGroup}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Custom exercise */}
          <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 16 }}>
            <Text style={{ color: C.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 12 }}>Custom Exercise</Text>
            <TextInput
              style={{ backgroundColor: C.inputBg, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, color: C.textPrimary, borderWidth: 1, borderColor: C.border, marginBottom: 10 }}
              placeholder="Exercise name..."
              placeholderTextColor={C.border}
              value={customName}
              onChangeText={setCustomName}
              returnKeyType="done"
            />
            <Text style={{ color: C.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 8 }}>Muscle Group</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {MUSCLE_GROUPS.map((g) => (
                  <TouchableOpacity key={g} onPress={() => setCustomGroup(g)}
                    style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: customGroup === g ? MUSCLE_COLORS[g] : C.cardAlt }}>
                    <Text style={{ color: customGroup === g ? 'white' : C.textSecondary, fontWeight: '600', fontSize: 12 }}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <TouchableOpacity onPress={handleCustomAdd} disabled={!customName.trim()}
              style={{ backgroundColor: customName.trim() ? C.accent : C.border, borderRadius: 12, paddingVertical: 13, alignItems: 'center' }}>
              <Text style={{ color: 'white', fontWeight: '800' }}>Add Custom Exercise</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════════════════
   LOG EXERCISE MODAL
═══════════════════════════════════════════════════════════ */
interface LogModalProps {
  visible: boolean; exercise: string; muscleGroup: MuscleGroup;
  onClose: () => void; onSave: (sets: string, reps: string, weight: string, notes: string) => Promise<void>;
}
function LogExerciseModal({ visible, exercise, muscleGroup, onClose, onSave }: LogModalProps) {
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('12');
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const color = MUSCLE_COLORS[muscleGroup];

  useEffect(() => {
    if (visible) { setSets('3'); setReps('12'); setWeight(''); setNotes(''); }
  }, [visible, exercise]);

  const handleSave = async () => {
    if (!sets || !reps) return;
    setSaving(true);
    try { await onSave(sets, reps, weight, notes); }
    finally { setSaving(false); }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" transparent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: C.bgPrimary, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, borderTopWidth: 1, borderColor: C.border }}>
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>{muscleGroup}</Text>
              <Text style={{ color: C.textPrimary, fontSize: 20, fontWeight: '800', marginTop: 2 }}>{exercise}</Text>
            </View>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
              <FontAwesome name={MUSCLE_ICONS[muscleGroup] as any} size={16} color={color} />
            </View>
          </View>

          {/* Sets/Reps/Weight row */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 14 }}>
            <NumberInput label="Sets" value={sets} onChangeText={setSets} editable={!saving} />
            <NumberInput label="Reps" value={reps} onChangeText={setReps} editable={!saving} />
            <NumberInput label="Weight" value={weight} onChangeText={setWeight} suffix="kg" editable={!saving} />
          </View>

          {/* Notes */}
          <TextInput
            style={{ backgroundColor: C.inputBg, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, color: C.textPrimary, borderWidth: 1, borderColor: C.border, marginBottom: 18, minHeight: 48 }}
            placeholder="Notes (optional)..."
            placeholderTextColor={C.border}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <TouchableOpacity onPress={handleSave} disabled={saving || !sets || !reps}
            style={{ backgroundColor: color, borderRadius: 14, paddingVertical: 16, alignItems: 'center' }}>
            {saving ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontWeight: '800', fontSize: 16 }}>Save Set</Text>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN WORKOUT SCREEN
═══════════════════════════════════════════════════════════ */
export default function WorkoutScreen() {
  const { entries, isLoading, fetchEntries, addEntry, deleteEntry } = useWorkoutStore();
  const [showPicker, setShowPicker] = useState(false);
  const [logExercise, setLogExercise] = useState<{ name: string; group: MuscleGroup } | null>(null);
  const [filterGroup, setFilterGroup] = useState<MuscleGroup | null>(null);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => { void fetchEntries(today); }, []);

  // Augment entries with muscle group
  const enriched = useMemo(() =>
    entries.map((e) => ({ ...e, muscleGroup: getMuscleGroup(e.exerciseName) })),
    [entries]
  );

  const filtered = useMemo(() =>
    filterGroup ? enriched.filter((e) => e.muscleGroup === filterGroup) : enriched,
    [enriched, filterGroup]
  );

  // Counts per muscle group for today
  const groupCounts = useMemo(() => {
    const counts: Partial<Record<MuscleGroup, number>> = {};
    enriched.forEach((e) => { counts[e.muscleGroup] = (counts[e.muscleGroup] ?? 0) + 1; });
    return counts;
  }, [enriched]);

  // Stats
  const totalVolume = enriched.reduce((s, e) => s + e.sets * e.reps * (e.weight ?? 1), 0);
  const totalSets = enriched.reduce((s, e) => s + e.sets, 0);

  const handleSelectExercise = useCallback((name: string, group: MuscleGroup) => {
    setShowPicker(false);
    setLogExercise({ name, group });
  }, []);

  const handleSaveLog = useCallback(async (sets: string, reps: string, weight: string, notes: string) => {
    if (!logExercise) return;
    await addEntry({
      date: new Date().toISOString(),
      exerciseName: logExercise.name,
      sets: Number(sets) || 1,
      reps: Number(reps) || 1,
      weight: weight ? Number(weight) : undefined,
      intensity: 'medium',
      notes: notes || undefined,
    });
    setLogExercise(null);
  }, [logExercise, addEntry]);

  const handleDelete = useCallback((id: string, name: string) => {
    Alert.alert('Delete', `Remove "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteEntry(id) },
    ]);
  }, [deleteEntry]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Page title */}
        <View style={{ paddingHorizontal: 16, paddingTop: 50, paddingBottom: 30 }}>
          <Text style={{ color: C.textPrimary, fontSize: 24, fontWeight: '800' }}>Workout Log</Text>
          <Text style={{ color: C.textSecondary, fontSize: 13 }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </Text>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 16 }}>
          {[
            { label: 'Exercises', value: enriched.length, color: C.accent },
            { label: 'Total Sets', value: totalSets, color: '#A855F7' },
            { label: 'Volume', value: totalVolume, color: C.success },
          ].map((s) => (
            <View key={s.label} style={{ flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 12, borderTopWidth: 2, borderTopColor: s.color }}>
              <Text style={{ color: C.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>{s.label}</Text>
              <Text style={{ color: s.color, fontSize: 22, fontWeight: '800', marginTop: 4 }}>{s.value}</Text>
            </View>
          ))}
        </View>

        {/* Muscle group filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', paddingHorizontal: 16, gap: 0 }}>
            <TouchableOpacity onPress={() => setFilterGroup(null)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8, backgroundColor: filterGroup === null ? C.accent : C.card }}>
              <Text style={{ color: filterGroup === null ? 'white' : C.textSecondary, fontWeight: '700', fontSize: 13 }}>All</Text>
            </TouchableOpacity>
            {MUSCLE_GROUPS.map((g) => (
              <MuscleChip
                key={g}
                group={g}
                active={filterGroup === g}
                count={groupCounts[g] ?? 0}
                onPress={() => setFilterGroup(filterGroup === g ? null : g)}
              />
            ))}
          </View>
        </ScrollView>

        {/* Exercise list */}
        <View style={{ paddingHorizontal: 16 }}>
          {isLoading ? (
            <ActivityIndicator size="large" color={C.accent} style={{ marginTop: 40 }} />
          ) : filtered.length === 0 ? (
            <View style={{ backgroundColor: C.card, borderRadius: 20, padding: 40, alignItems: 'center' }}>
              <FontAwesome name="heartbeat" size={44} color={C.border} />
              <Text style={{ color: C.textPrimary, fontSize: 17, fontWeight: '700', marginTop: 14 }}>
                {filterGroup ? `No ${filterGroup} exercises yet` : 'No workouts today'}
              </Text>
              <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 6, textAlign: 'center' }}>
                Tap the button below to log your first exercise
              </Text>
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <ExerciseCard
                  item={item}
                  onDelete={handleDelete}
                  muscleColor={MUSCLE_COLORS[getMuscleGroup(item.exerciseName)]}
                />
              )}
            />
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        onPress={() => setShowPicker(true)}
        style={{
          position: 'absolute', bottom: 100, alignSelf: 'center',
          backgroundColor: C.accent, borderRadius: 30,
          flexDirection: 'row', alignItems: 'center',
          paddingHorizontal: 28, paddingVertical: 16, gap: 10,
          elevation: 8, shadowColor: C.accent, shadowOpacity: 0.5, shadowRadius: 12,
        }}>
        <FontAwesome name="plus" size={16} color="white" />
        <Text style={{ color: 'white', fontWeight: '800', fontSize: 15 }}>Add Exercise</Text>
      </TouchableOpacity>

      <ExercisePickerModal
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        onSelect={handleSelectExercise}
      />

      {logExercise && (
        <LogExerciseModal
          visible={!!logExercise}
          exercise={logExercise.name}
          muscleGroup={logExercise.group}
          onClose={() => setLogExercise(null)}
          onSave={handleSaveLog}
        />
      )}
    </SafeAreaView>
  );
}
