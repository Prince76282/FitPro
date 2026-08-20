import React, { useEffect, useState, useMemo, memo, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, ActivityIndicator,
  Dimensions, Alert, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { useProgress } from '../../hooks';
import { useWorkoutStore } from '../../store';
import { COLORS } from '../../constants/theme';
import { MUSCLE_GROUPS, MUSCLE_COLORS, getMuscleGroup, type MuscleGroup } from '../../constants/exercises';
import { ProgressEntry, WorkoutEntry } from '../../types';
import { progressPhotoService, ProgressPhoto } from '../../services/progressPhotoService';

const { width: SCREEN_W } = Dimensions.get('window');
const CHART_W = SCREEN_W - 64; // padding 16 each side + card padding 16 each side

type FilterPeriod = '7d' | '30d' | 'all';

/* ═══════════════════════════════════
   MODULE-LEVEL HELPERS
═══════════════════════════════════ */
function filterByPeriod<T extends { date: string }>(items: T[], period: FilterPeriod): T[] {
  if (period === 'all') return items;
  const days = period === '7d' ? 7 : 30;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return items.filter((i) => new Date(i.date) >= cutoff);
}

function calcStreak(workoutEntries: WorkoutEntry[]): number {
  const days = Array.from(new Set(workoutEntries.map((e) => e.date.split('T')[0]))).sort().reverse();
  if (days.length === 0) return 0;
  let streak = 0;
  const today = new Date().toISOString().split('T')[0];
  let expect = today;
  for (const d of days) {
    if (d === expect) {
      streak++;
      const dt = new Date(expect);
      dt.setDate(dt.getDate() - 1);
      expect = dt.toISOString().split('T')[0];
    } else break;
  }
  return streak;
}

function calcPersonalBests(entries: WorkoutEntry[]): Array<{ exercise: string; weight: number; date: string }> {
  const bests: Record<string, { weight: number; date: string }> = {};
  for (const e of entries) {
    const w = e.weight ?? 0;
    if (!bests[e.exerciseName] || w > bests[e.exerciseName].weight) {
      bests[e.exerciseName] = { weight: w, date: e.date };
    }
  }
  return Object.entries(bests)
    .map(([exercise, v]) => ({ exercise, ...v }))
    .filter((b) => b.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 6);
}

/* ═══════════════════════════════════
   MODULE-LEVEL UI COMPONENTS
═══════════════════════════════════ */
interface FilterTabProps { label: string; active: boolean; onPress: () => void; }
const FilterTab = memo(({ label, active, onPress }: FilterTabProps) => (
  <TouchableOpacity
    onPress={onPress}
    style={{
      paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20,
      backgroundColor: active ? COLORS.accent : COLORS.card,
    }}>
    <Text style={{ color: active ? '#fff' : COLORS.textSecondary, fontWeight: '700', fontSize: 13 }}>{label}</Text>
  </TouchableOpacity>
));

interface StatCardProps { label: string; value: string | number; unit?: string; color?: string; icon: string; }
const StatCard = memo(({ label, value, unit, color = COLORS.accent, icon }: StatCardProps) => (
  <View style={{
    flex: 1, backgroundColor: COLORS.card, borderRadius: 14, padding: 14,
    alignItems: 'center', gap: 6,
  }}>
    <FontAwesome name={icon as any} size={20} color={color} />
    <Text style={{ color: COLORS.textPrimary, fontSize: 20, fontWeight: '800' }}>
      {value}{unit ? <Text style={{ fontSize: 12, color: COLORS.textSecondary }}> {unit}</Text> : null}
    </Text>
    <Text style={{ color: COLORS.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, textAlign: 'center' }}>{label}</Text>
  </View>
));

/* ─── Weight Line Chart ─── */
interface WeightChartProps { entries: ProgressEntry[]; }
const WeightLineChart = memo(({ entries }: WeightChartProps) => {
  if (entries.length < 2) {
    return (
      <View style={{ height: 120, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>Need at least 2 entries to show chart</Text>
      </View>
    );
  }

  const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const weights = sorted.map((e) => e.weight);
  const minW = Math.min(...weights) - 1;
  const maxW = Math.max(...weights) + 1;
  const range = maxW - minW || 1;
  const H = 120;
  const W = CHART_W;
  const pts = sorted.map((e, i) => ({
    x: (i / (sorted.length - 1)) * (W - 20) + 10,
    y: H - ((e.weight - minW) / range) * (H - 20) - 10,
    weight: e.weight,
    label: new Date(e.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
  }));

  return (
    <View style={{ height: H + 32, position: 'relative' }}>
      {/* Y-axis labels */}
      <Text style={{ position: 'absolute', left: 0, top:5, color: COLORS.textSecondary, fontSize: 9 }}>{maxW.toFixed(0)}</Text>
      <Text style={{ position: 'absolute', left: 0, bottom: 28, color: COLORS.textSecondary, fontSize: 9 }}>{minW.toFixed(0)}</Text>

      {/* Lines between points */}
      <View style={{ position: 'absolute', top: 0, left: 14, right: 0, height: H }}>
        {pts.slice(1).map((pt, i) => {
          const prev = pts[i];
          const dx = pt.x - prev.x;
          const dy = pt.y - prev.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          const angle = Math.atan2(dy, dx) * (180 / Math.PI);
          return (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: prev.x,
                top: prev.y,
                width: len,
                height: 2,
                backgroundColor: COLORS.accent,
                opacity: 0.7,
                transform: [{ rotate: `${angle}deg` }],
                transformOrigin: '0 50%',
              }}
            />
          );
        })}
      </View>

      {/* Dots */}
      {pts.map((pt, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: pt.x + 14 - 5,
            top: pt.y - 5,
            width: 10, height: 10,
            borderRadius: 5,
            backgroundColor: COLORS.accent,
            borderWidth: 2, borderColor: COLORS.card,
          }}
        />
      ))}

      {/* X labels for first/last */}
      <Text style={{ position: 'absolute', left: pts[0].x + 14 - 20, top: H + 4, color: COLORS.textSecondary, fontSize: 9, width: 40, textAlign: 'center' }}>
        {pts[0].label}
      </Text>
      <Text style={{ position: 'absolute', left: pts[pts.length - 1].x + 14 - 20, top: H + 4, color: COLORS.textSecondary, fontSize: 9, width: 40, textAlign: 'center' }}>
        {pts[pts.length - 1].label}
      </Text>
    </View>
  );
});

/* ─── Muscle Group Bar Chart ─── */
interface MuscleBarChartProps { workoutEntries: WorkoutEntry[]; }
const MuscleBarChart = memo(({ workoutEntries }: MuscleBarChartProps) => {
  const volumeByMuscle: Record<MuscleGroup, number> = {
    Chest: 0, Back: 0, Legs: 0, Shoulders: 0, Arms: 0, Core: 0,
  };

  for (const e of workoutEntries) {
    const mg = getMuscleGroup(e.exerciseName);
    const vol = e.sets * e.reps * (e.weight ?? 1);
    volumeByMuscle[mg] += vol;
  }

  const entries = MUSCLE_GROUPS.map((mg) => ({ mg, vol: volumeByMuscle[mg] })).filter((x) => x.vol > 0);
  if (entries.length === 0) {
    return (
      <View style={{ paddingVertical: 24, alignItems: 'center' }}>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>No workout data for this period</Text>
      </View>
    );
  }

  const maxVol = Math.max(...entries.map((e) => e.vol));

  return (
    <View style={{ gap: 10 }}>
      {entries.sort((a, b) => b.vol - a.vol).map(({ mg, vol }) => {
        const barW = maxVol > 0 ? (vol / maxVol) * (CHART_W - 80) : 0;
        const color = MUSCLE_COLORS[mg];
        return (
          <View key={mg} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, width: 70, textAlign: 'right' }}>{mg}</Text>
            <View style={{ flex: 1, height: 20, backgroundColor: COLORS.inputBg, borderRadius: 10, overflow: 'hidden' }}>
              <View style={{ width: barW, height: '100%', backgroundColor: color, borderRadius: 10 }} />
            </View>
            <Text style={{ color, fontSize: 11, fontWeight: '700', width: 40, textAlign: 'right' }}>
              {vol > 999 ? `${(vol / 1000).toFixed(1)}k` : vol.toFixed(0)}
            </Text>
          </View>
        );
      })}
    </View>
  );
});

/* ─── 7-Day Volume Trend ─── */
interface VolumeTrendProps { workoutEntries: WorkoutEntry[]; }
const VolumeTrend = memo(({ workoutEntries }: VolumeTrendProps) => {
  const days: Array<{ label: string; date: string; vol: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const vol = workoutEntries
      .filter((e) => e.date.startsWith(dateStr))
      .reduce((s, e) => s + e.sets * e.reps * (e.weight ?? 1), 0);
    days.push({
      label: d.toLocaleDateString('en', { weekday: 'short' }).slice(0, 2),
      date: dateStr,
      vol,
    });
  }

  const maxVol = Math.max(...days.map((d) => d.vol), 1);
  const BAR_H = 80;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: BAR_H + 24, gap: 4 }}>
      {days.map((d, i) => {
        const barH = maxVol > 0 ? (d.vol / maxVol) * BAR_H : 0;
        const isToday = i === 6;
        return (
          <View key={d.date} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <View style={{
              width: '100%', height: Math.max(barH, 3), borderRadius: 6,
              backgroundColor: isToday ? COLORS.accent : COLORS.cardAlt,
              opacity: d.vol === 0 ? 0.3 : 1,
            }} />
            <Text style={{ color: isToday ? COLORS.accent : COLORS.textSecondary, fontSize: 10, fontWeight: isToday ? '700' : '400' }}>
              {d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
});

/* ─── Personal Best Row ─── */
interface PBRowProps { exercise: string; weight: number; date: string; rank: number; }
const PBRow = memo(({ exercise, weight, date, rank }: PBRowProps) => {
  const mg = getMuscleGroup(exercise);
  const color = MUSCLE_COLORS[mg];
  const medals = ['🥇', '🥈', '🥉'];
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
      borderBottomWidth: rank < 5 ? 1 : 0, borderBottomColor: COLORS.border, gap: 10,
    }}>
      <Text style={{ fontSize: 16, width: 24 }}>{medals[rank] ?? '  '}</Text>
      <View style={{ width: 6, height: 36, borderRadius: 3, backgroundColor: color }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: COLORS.textPrimary, fontWeight: '600', fontSize: 14 }}>{exercise}</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 11, marginTop: 2 }}>
          {new Date(date).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}
        </Text>
      </View>
      <Text style={{ color: COLORS.accent, fontWeight: '800', fontSize: 18 }}>
        {weight}<Text style={{ fontSize: 12, color: COLORS.textSecondary }}> kg</Text>
      </Text>
    </View>
  );
});

/* ─── Weight History Row ─── */
interface HistoryRowProps { entry: ProgressEntry; onDelete: (id: string) => void; }
const HistoryRow = memo(({ entry, onDelete }: HistoryRowProps) => (
  <View style={{
    backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  }}>
    <View>
      <Text style={{ color: COLORS.textPrimary, fontWeight: '600' }}>
        {new Date(entry.date).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
      </Text>
      {entry.notes ? <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>{entry.notes}</Text> : null}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Text style={{ color: COLORS.accent, fontWeight: '800', fontSize: 18 }}>
        {entry.weight}<Text style={{ fontSize: 12, color: COLORS.textSecondary }}> kg</Text>
      </Text>
      <TouchableOpacity onPress={() => onDelete(entry.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <FontAwesome name="trash-o" size={16} color={COLORS.danger} />
      </TouchableOpacity>
    </View>
  </View>
));

/* ═══════════════════════════════════
   MAIN SCREEN
═══════════════════════════════════ */
export default function ProgressScreen() {
  const router = useRouter();
  const { entries: progressEntries, stats, fetchEntries, calculateStats, isLoading, deleteEntry } = useProgress();
  const { entries: workoutEntries, fetchEntries: fetchWorkouts } = useWorkoutStore();
  const [period, setPeriod] = useState<FilterPeriod>('7d');
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        await Promise.all([fetchEntries(), fetchWorkouts()]);
      } catch {}
    };
    void load();
    setPhotosLoading(true);
    progressPhotoService.getAll()
      .then(setPhotos)
      .catch(() => {})
      .finally(() => setPhotosLoading(false));
  }, []);

  useEffect(() => { calculateStats(); }, [progressEntries]);

  const filteredProgress = useMemo(() => filterByPeriod(progressEntries, period), [progressEntries, period]);
  const filteredWorkouts = useMemo(() => filterByPeriod(workoutEntries, period), [workoutEntries, period]);

  const streak = useMemo(() => calcStreak(workoutEntries), [workoutEntries]);
  const personalBests = useMemo(() => calcPersonalBests(workoutEntries), [workoutEntries]);
  const totalWorkoutDays = useMemo(() => new Set(filteredWorkouts.map((e) => e.date.split('T')[0])).size, [filteredWorkouts]);

  const handleDeleteProgress = useCallback((id: string) => {
    Alert.alert('Delete Entry', 'Remove this weight entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => { try { await deleteEntry(id); } catch {} },
      },
    ]);
  }, [deleteEntry]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bgPrimary }}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  const weightChange = stats ? stats.weightChange : 0;
  const changeColor = weightChange <= 0 ? COLORS.success : COLORS.danger;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bgPrimary  }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 50 , paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>

        {/* ── Header ── */}
        <Text style={{ color: COLORS.textPrimary, fontSize: 26,  fontWeight: '800', marginBottom: 4 }}>Analytics</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 20 }}>Your fitness journey at a glance</Text>

        {/* ── Period filter ── */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
          {(['7d', '30d', 'all'] as FilterPeriod[]).map((p) => (
            <FilterTab key={p} label={p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : 'All Time'} active={period === p} onPress={() => setPeriod(p)} />
          ))}
        </View>

        {/* ── Top stats row ── */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
          <StatCard label="Streak" value={streak} unit="days" color={COLORS.warning} icon="fire" />
          <StatCard label="Workouts" value={totalWorkoutDays} color={COLORS.success} icon="calendar-check-o" />
          {stats ? (
            <StatCard
              label="Weight Δ"
              value={`${weightChange > 0 ? '+' : ''}${weightChange}`}
              unit="kg"
              color={changeColor}
              icon={weightChange <= 0 ? 'arrow-down' : 'arrow-up'}
            />
          ) : (
            <StatCard label="Weight Δ" value="—" color={COLORS.textSecondary} icon="line-chart" />
          )}
        </View>

        {/* ── 7-Day Volume Trend ── */}
        <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 16 }}>7-Day Volume</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8 }}>Sets × Reps × Weight</Text>
          </View>
          <VolumeTrend workoutEntries={workoutEntries} />
        </View>

        {/* ── Muscle Group Split ── */}
        <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 16 }}>
          <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 16, marginBottom: 16 }}>Muscle Group Volume</Text>
          <MuscleBarChart workoutEntries={filteredWorkouts} />
        </View>

        {/* ── Weight Progress Chart ── */}
        {filteredProgress.length > 0 && (
          <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 16 }}>Weight Trend</Text>
              {stats && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <FontAwesome
                    name={weightChange <= 0 ? 'arrow-down' : 'arrow-up'}
                    size={12}
                    color={changeColor}
                  />
                  <Text style={{ color: changeColor, fontWeight: '700', fontSize: 13 }}>
                    {weightChange > 0 ? '+' : ''}{weightChange} kg
                  </Text>
                </View>
              )}
            </View>
            <WeightLineChart entries={filteredProgress} />
          </View>
        )}

        {/* ── Personal Bests ── */}
        {personalBests.length > 0 && (
          <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 16 }}>
            <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 16, marginBottom: 4 }}>Personal Bests</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginBottom: 12 }}>Max weight lifted per exercise</Text>
            {personalBests.map((pb, i) => (
              <PBRow key={pb.exercise} exercise={pb.exercise} weight={pb.weight} date={pb.date} rank={i} />
            ))}
          </View>
        )}

        {/* ── Weight History ── */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 }}>
            Weight Log — {filteredProgress.length}
          </Text>
        </View>

        {filteredProgress.length === 0 ? (
          <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 32, alignItems: 'center', marginBottom: 16 }}>
            <FontAwesome name="line-chart" size={40} color={COLORS.border} />
            <Text style={{ color: COLORS.textSecondary, marginTop: 12, textAlign: 'center' }}>
              No weight entries yet.{'\n'}Tap + to log your first entry.
            </Text>
          </View>
        ) : (
          [...filteredProgress].reverse().map((e) => (
            <HistoryRow key={e.id} entry={e} onDelete={handleDeleteProgress} />
          ))
        )}

        {/* ── Progress Photos ── */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 12 }}>
          <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 }}>
            Body Transformation — {photos.length} photos
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(modals)/preferences')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.accent + '20', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 }}>
            <FontAwesome name="camera" size={12} color={COLORS.accent} />
         
          </TouchableOpacity>
        </View>

        {photosLoading ? <ActivityIndicator color={COLORS.accent} style={{ marginBottom: 16 }} /> : null}

        {!photosLoading && photos.length === 0 ? (
          <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 32, alignItems: 'center', marginBottom: 16 }}>
            <FontAwesome name="camera" size={40} color={COLORS.border} />
            <Text style={{ color: COLORS.textSecondary, marginTop: 12, textAlign: 'center' }}>
              No transformation photos yet.{'\n'}Add photos in Preferences → Photos.
            </Text>
          </View>
        ) : (
          photos.length > 0 && (
            <>
              {/* Before / After strip if 2+ photos */}
              {photos.length >= 2 && (
                <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 14, marginBottom: 14, flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>
                      📅 Before · {new Date(photos[photos.length - 1].date).toLocaleDateString()}
                    </Text>
                    <Image source={{ uri: photos[photos.length - 1].imageUrl }} style={{ width: '100%', height: 180, borderRadius: 10 }} resizeMode="cover" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.accent, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>
                      🏆 Latest · {new Date(photos[0].date).toLocaleDateString()}
                    </Text>
                    <Image source={{ uri: photos[0].imageUrl }} style={{ width: '100%', height: 180, borderRadius: 10 }} resizeMode="cover" />
                  </View>
                </View>
              )}

              {/* Full timeline */}
              <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 14, marginBottom: 16 }}>
                <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 15, marginBottom: 12 }}>
                  Full Timeline
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }}>
                  {photos.map((p) => (
                    <View key={p.id} style={{ marginHorizontal: 4, width: 100 }}>
                      <Image source={{ uri: p.imageUrl }} style={{ width: 100, height: 130, borderRadius: 10 }} resizeMode="cover" />
                      <Text style={{ color: COLORS.textSecondary, fontSize: 10, marginTop: 4, textAlign: 'center' }}>
                        {new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </Text>
                      {p.caption ? <Text style={{ color: COLORS.textSecondary, fontSize: 9, textAlign: 'center', marginTop: 2 }} numberOfLines={1}>{p.caption}</Text> : null}
                    </View>
                  ))}
                </ScrollView>
              </View>
            </>
          )
        )}
      </ScrollView>

      {/* ── FAB ── */}
      <TouchableOpacity
        onPress={() => router.push('/(modals)/add-progress')}
        style={{
          position: 'absolute', bottom: 24, right: 20,
          backgroundColor: COLORS.accent, borderRadius: 30,
          flexDirection: 'row', alignItems: 'center',
          paddingHorizontal: 20, paddingVertical: 14, gap: 8, elevation: 6,
          shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8,
        }}>
        <FontAwesome name="plus" size={14} color="white" />
        <Text style={{ color: 'red', fontWeight: '700' }}>Log Weight</Text>
      </TouchableOpacity>
    </View>
  );
}
