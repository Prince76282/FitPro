import React, { useEffect, useState, useCallback, memo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, ActivityIndicator,
  TextInput, Alert, Modal, FlatList, RefreshControl, StyleSheet,
  Platform, Image, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { useAuth } from '../../hooks';
import { useGymStore } from '../../store';
import { gymService } from '../../services/gymService';
import { mealPlanService, MealPlanItem } from '../../services/mealPlanService';
import { GymInfo, Member, Trainer, UserSearchResult, MemberPayment } from '../../types';
import { paymentRequestService, PaymentRequest, TrainerPaymentRecord } from '../../services/paymentRequestService';
import { COLORS } from '../../constants/theme';

const C = COLORS;

/* ═══════════════════════════════════════════════════════
   SHARED MODULE-LEVEL COMPONENTS
═══════════════════════════════════════════════════════ */
const Badge = memo(({ label, color }: { label: string; color: string }) => (
  <View style={[styles.badge, { backgroundColor: color + '20', borderColor: color + '50' }]}>
    <Text style={[styles.badgeText, { color }]}>{label.toUpperCase()}</Text>
  </View>
));

const InfoRow = memo(({ label, value }: { label: string; value?: string | number }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value ?? '—'}</Text>
  </View>
));

const SectionLabel = memo(({ text }: { text: string }) => (
  <Text style={styles.sectionLabel}>{text}</Text>
));

/* ═══════════════════════════════════════════════════════
   USER SEARCH MODAL (add member or trainer)
═══════════════════════════════════════════════════════ */
interface UserSearchModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSelect: (user: UserSearchResult) => Promise<void>;
}
const UserSearchModal = memo(({ visible, title, onClose, onSelect }: UserSearchModalProps) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) { setQuery(''); setResults([]); }
  }, [visible]);

  const search = useCallback(async (q: string) => {
    setQuery(q);
    if (q.length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await gymService.searchUsers(q);
      setResults(res);
    } catch {} finally { setSearching(false); }
  }, []);

  const handleSelect = async (user: UserSearchResult) => {
    setAdding(user.id);
    try { await onSelect(user); onClose(); }
    catch (e: any) { Alert.alert('Error', e.message || 'Failed'); }
    finally { setAdding(null); }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <FontAwesome name="times" size={20} color={C.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={{ padding: 20 }}>
          <View style={styles.searchBar}>
            <FontAwesome name="search" size={16} color={C.textSecondary} style={{ marginRight: 10 }} />
            <TextInput
              style={{ flex: 1, color: C.textPrimary, fontSize: 15 }}
              placeholder="Search by name or email…"
              placeholderTextColor={C.border}
              value={query}
              onChangeText={search}
              autoFocus
              autoCapitalize="none"
            />
            {searching && <ActivityIndicator size="small" color={C.accent} />}
          </View>
        </View>

        <FlatList
          data={results}
          keyExtractor={(u) => u.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          ListEmptyComponent={
            query.length >= 2 && !searching ? (
              <View style={{ alignItems: 'center', paddingTop: 40 }}>
                <FontAwesome name="user-o" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No users found</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => handleSelect(item)}
              style={styles.searchResult}
              disabled={adding === item.id}>
              <View style={styles.listAvatar}>
                <FontAwesome name="user" size={16} color={C.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listTitle}>{item.name}</Text>
                <Text style={styles.listSubtitle}>{item.email}</Text>
                <Text style={{ color: C.textSecondary, fontSize: 10, marginTop: 2, textTransform: 'uppercase' }}>{item.role}</Text>
              </View>
              {adding === item.id
                ? <ActivityIndicator size="small" color={C.accent} />
                : <FontAwesome name="plus-circle" size={22} color={C.accent} />}
            </TouchableOpacity>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
});

/* ═══════════════════════════════════════════════════════
   RECORD PAYMENT MODAL
═══════════════════════════════════════════════════════ */
interface RecordPaymentModalProps {
  visible: boolean;
  gymId: string;
  members: Member[];
  onClose: () => void;
  onSaved: () => void;
}
const RecordPaymentModal = memo(({ visible, gymId, members, onClose, onSaved }: RecordPaymentModalProps) => {
  const [memberId, setMemberId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
  const [paidUntil, setPaidUntil] = useState(() => {
    const d = new Date(); d.setMonth(d.getMonth() + 1);
    return d.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!visible) { setMemberId(''); setAmount(''); setNotes(''); setErr(''); }
  }, [visible]);

  const save = async () => {
    if (!memberId) { setErr('Select a member'); return; }
    if (!amount || isNaN(Number(amount))) { setErr('Enter a valid amount'); return; }
    setSaving(true); setErr('');
    try {
      await gymService.recordPayment(gymId, memberId, Number(amount), method, notes || undefined, paidUntil);
      onSaved(); onClose();
    } catch (e: any) { setErr(e.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const setAmt = useCallback((v: string) => setAmount(v), []);
  const setPU = useCallback((v: string) => setPaidUntil(v), []);
  const setN = useCallback((v: string) => setNotes(v), []);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Record Payment</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <FontAwesome name="times" size={20} color={C.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          {err ? <View style={styles.errorBox}><Text style={styles.errorText}>{err}</Text></View> : null}

          <SectionLabel text="Select Member" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            {members.map((m) => (
              <TouchableOpacity
                key={m.id}
                onPress={() => setMemberId(m.userId)}
                style={[styles.memberChip, memberId === m.userId && styles.memberChipActive]}>
                <Text style={{ color: memberId === m.userId ? 'white' : C.textSecondary, fontWeight: '600', fontSize: 13 }}>
                  {m.name || m.email}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <SectionLabel text="Amount" />
          <TextInput
            style={styles.input}
            placeholder="0.00"
            placeholderTextColor={C.border}
            value={amount}
            onChangeText={setAmt}
            keyboardType="decimal-pad"
          />

          <SectionLabel text="Payment Method" />
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
            {(['cash', 'card', 'transfer'] as const).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setMethod(m)}
                style={[styles.methodChip, method === m && styles.methodChipActive]}>
                <Text style={{ color: method === m ? 'white' : C.textSecondary, fontWeight: '700', textTransform: 'capitalize' }}>{m}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <SectionLabel text="Paid Until (YYYY-MM-DD)" />
          <TextInput style={styles.input} value={paidUntil} onChangeText={setPU} placeholderTextColor={C.border} />

          <SectionLabel text="Notes (optional)" />
          <TextInput
            style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
            placeholder="Any notes…"
            placeholderTextColor={C.border}
            value={notes}
            onChangeText={setN}
            multiline
          />

          <TouchableOpacity onPress={save} disabled={saving} style={[styles.primaryButton, { marginTop: 8 }]}>
            {saving ? <ActivityIndicator color="white" /> : <Text style={styles.primaryButtonText}>Save Payment</Text>}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
});

/* ═══════════════════════════════════════════════════════
   MEMBER PAYMENT HISTORY MODAL
═══════════════════════════════════════════════════════ */
const MemberHistoryModal = memo(({ visible, member, onClose }: { visible: boolean; member: Member | null; onClose: () => void }) => {
  const [payments, setPayments] = useState<MemberPayment[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !member) return;
    setLoading(true);
    gymService.getMemberPayments(member.userId).then(setPayments).catch(() => {}).finally(() => setLoading(false));
  }, [visible, member]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
        <View style={styles.modalHeader}>
          <View>
            <Text style={styles.modalTitle}>{member?.name || 'Member'}</Text>
            <Text style={{ color: C.textSecondary, fontSize: 12 }}>{member?.email}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <FontAwesome name="times" size={20} color={C.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <View style={styles.card}>
            <InfoRow label="Membership Status" value={member?.membershipStatus} />
            <InfoRow label="Membership Type" value={member?.membershipType} />
            <InfoRow label="Joined" value={member?.joinDate ? new Date(member.joinDate).toLocaleDateString() : '—'} />
            <InfoRow label="Next Due" value={member?.nextDueDate ? new Date(member.nextDueDate).toLocaleDateString() : '—'} />
          </View>

          <SectionLabel text={`Payment History (${payments.length})`} />
          {loading ? <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} /> : null}
          {payments.map((p) => (
            <View key={p.id} style={styles.paymentRow}>
              <View>
                <Text style={{ color: C.textPrimary, fontWeight: '700' }}>
                  {new Date(p.paymentDate).toLocaleDateString()}
                </Text>
                <Text style={{ color: C.textSecondary, fontSize: 12, textTransform: 'capitalize' }}>
                  {p.paymentMethod} · {p.status}
                </Text>
                {p.notes ? <Text style={{ color: C.textSecondary, fontSize: 11, marginTop: 2 }}>{p.notes}</Text> : null}
              </View>
              <Text style={{ color: C.success, fontWeight: '800', fontSize: 16 }}>₹{p.amount}</Text>
            </View>
          ))}
          {!loading && payments.length === 0 && (
            <View style={{ alignItems: 'center', paddingVertical: 32 }}>
              <FontAwesome name="money" size={32} color={C.border} />
              <Text style={{ color: C.textSecondary, marginTop: 10 }}>No payments recorded yet</Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
});

/* ═══════════════════════════════════════════════════════
   EDIT GYM MODAL
═══════════════════════════════════════════════════════ */
const EditGymModal = memo(({ visible, gym, onClose, onSave }: any) => {
  const [form, setForm] = useState<Partial<GymInfo>>({});
  const [equipInput, setEquipInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!visible) return;
    setForm({
      name: gym?.name ?? '', address: gym?.address ?? '',
      phone: gym?.phone ?? '', email: gym?.email ?? '',
      description: gym?.description ?? '', feeAmount: gym?.feeAmount,
      upiId: gym?.upiId ?? '',
    });
    setEquipInput(gym?.equipment?.join(', ') ?? '');
    setErr('');
  }, [visible, gym]);

  const save = async () => {
    if (!form.name?.trim()) { setErr('Gym name is required'); return; }
    setSaving(true);
    try {
      const equipment = equipInput.split(',').map((e) => e.trim()).filter(Boolean);
      await onSave({ ...form, equipment });
      onClose();
    } catch (e: any) { setErr(e.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const setName  = useCallback((v: string) => setForm((f) => ({ ...f, name: v })), []);
  const setAddr  = useCallback((v: string) => setForm((f) => ({ ...f, address: v })), []);
  const setPhone = useCallback((v: string) => setForm((f) => ({ ...f, phone: v })), []);
  const setEmail = useCallback((v: string) => setForm((f) => ({ ...f, email: v })), []);
  const setFee   = useCallback((v: string) => setForm((f) => ({ ...f, feeAmount: Number(v) || undefined })), []);
  const setDesc  = useCallback((v: string) => setForm((f) => ({ ...f, description: v })), []);
  const setUpi   = useCallback((v: string) => setForm((f) => ({ ...f, upiId: v })), []);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{gym ? 'Edit Gym' : 'Create Gym'}</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <FontAwesome name="times" size={20} color={C.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          {err ? <View style={styles.errorBox}><Text style={styles.errorText}>{err}</Text></View> : null}

          <View style={styles.card}>
            <SectionLabel text="Basic Info" />
            <TextInput style={styles.input} placeholder="Gym Name *" value={form.name} onChangeText={setName} placeholderTextColor={C.border} />
            <TextInput style={styles.input} placeholder="Address" value={form.address} onChangeText={setAddr} placeholderTextColor={C.border} />
            <TextInput style={styles.input} placeholder="Phone" value={form.phone} onChangeText={setPhone} keyboardType="phone-pad" placeholderTextColor={C.border} />
            <TextInput style={styles.input} placeholder="Email" value={form.email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholderTextColor={C.border} />
            <TextInput style={styles.input} placeholder="Monthly Fee Amount" value={String(form.feeAmount || '')} onChangeText={setFee} keyboardType="numeric" placeholderTextColor={C.border} />
          </View>

          <View style={styles.card}>
            <SectionLabel text="UPI / Payments" />
            <TextInput
              style={styles.input}
              placeholder="UPI ID (e.g. gymname@upi)"
              value={form.upiId ?? ''}
              onChangeText={setUpi}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholderTextColor={C.border}
            />
            <Text style={{ color: C.textSecondary, fontSize: 11, marginTop: -4 }}>
              Members will use this UPI ID to pay monthly fees via Google Pay / PhonePe / Paytm.
            </Text>
          </View>

          <View style={styles.card}>
            <SectionLabel text="Description" />
            <TextInput
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              placeholder="About your gym…"
              value={form.description}
              onChangeText={setDesc}
              multiline
              placeholderTextColor={C.border}
            />
          </View>

          <View style={styles.card}>
            <SectionLabel text="Equipment (comma-separated)" />
            <TextInput
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              placeholder="Treadmill, Squat Rack, Bench Press…"
              value={equipInput}
              onChangeText={setEquipInput}
              multiline
              placeholderTextColor={C.border}
            />
          </View>

          <TouchableOpacity onPress={save} disabled={saving} style={styles.primaryButton}>
            {saving ? <ActivityIndicator color="white" /> : <Text style={styles.primaryButtonText}>Save Gym Profile</Text>}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
});

/* ═══════════════════════════════════════════════════════
   ASSIGN TRAINER MODAL
═══════════════════════════════════════════════════════ */
interface AssignTrainerModalProps {
  visible: boolean;
  gymId: string;
  member: Member | null;
  trainers: Trainer[];
  onClose: () => void;
  onAssigned: () => void;
}
const AssignTrainerModal = memo(({ visible, gymId, member, trainers, onClose, onAssigned }: AssignTrainerModalProps) => {
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) { setSelectedTrainerId(''); }
  }, [visible]);

  const assign = async () => {
    if (!selectedTrainerId) { Alert.alert('Select a trainer first'); return; }
    if (!member) return;
    setSaving(true);
    try {
      await gymService.assignTrainer(gymId, selectedTrainerId, member.userId);
      onAssigned();
      onClose();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to assign trainer');
    } finally { setSaving(false); }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
        <View style={styles.modalHeader}>
          <View>
            <Text style={styles.modalTitle}>Assign Trainer</Text>
            {member && <Text style={{ color: C.textSecondary, fontSize: 13 }}>to {member.name || member.email}</Text>}
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <FontAwesome name="times" size={20} color={C.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <SectionLabel text={`Available Trainers (${trainers.length})`} />
          {trainers.length === 0 ? (
            <View style={styles.emptyCard}>
              <FontAwesome name="id-card" size={32} color={C.border} />
              <Text style={{ color: C.textSecondary, marginTop: 10 }}>No trainers added yet</Text>
            </View>
          ) : (
            trainers.map((t) => (
              <TouchableOpacity
                key={t.id}
                onPress={() => setSelectedTrainerId(selectedTrainerId === t.id ? '' : t.id)}
                style={[
                  styles.listItem,
                  selectedTrainerId === t.id && { borderColor: C.accent, backgroundColor: C.accent + '10' },
                ]}>
                <View style={[styles.listAvatar, { backgroundColor: C.successBg }]}>
                  <FontAwesome name="id-card" size={14} color={C.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{t.name || 'Trainer'}</Text>
                  <Text style={styles.listSubtitle}>{t.email}</Text>
                </View>
                {selectedTrainerId === t.id && (
                  <FontAwesome name="check-circle" size={22} color={C.accent} />
                )}
              </TouchableOpacity>
            ))
          )}
          <TouchableOpacity
            onPress={assign}
            disabled={saving || !selectedTrainerId}
            style={[styles.primaryButton, { marginTop: 24, opacity: selectedTrainerId ? 1 : 0.5 }]}>
            {saving ? <ActivityIndicator color="white" /> : <Text style={styles.primaryButtonText}>Assign Trainer</Text>}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
});

/* ═══════════════════════════════════════════════════════
   CREATE MEAL PLAN MODAL  (Manual ✏️  |  AI 🤖)
═══════════════════════════════════════════════════════ */
const MEAL_COLOR: Record<string, string> = {
  breakfast: '#FF9F43', lunch: '#4ECDC4', dinner: '#45B7D1', snack: '#A29BFE',
};
const MEAL_ICON: Record<string, string> = {
  breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎',
};
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
type MealType = typeof MEAL_TYPES[number];

const emptyForm = () => ({
  mealType: 'breakfast' as MealType,
  name: '', calories: '', protein: '', carbs: '', fats: '', notes: '',
});

interface CreateMealPlanModalProps {
  visible: boolean;
  gymId: string;
  member: Member | null;
  onClose: () => void;
}
const CreateMealPlanModal = memo(({ visible, gymId, member, onClose }: CreateMealPlanModalProps) => {
  const [mode, setMode]           = useState<'manual' | 'ai'>('manual');
  const [title, setTitle]         = useState('');
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [meals, setMeals]         = useState<MealPlanItem[]>([]);
  const [expandedIdx, setExpanded] = useState<number | null>(null);
  const [form, setForm]           = useState(emptyForm());
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving]       = useState(false);
  const [err, setErr]             = useState('');

  useEffect(() => {
    if (!visible) {
      setMode('manual'); setTitle(''); setMeals([]); setExpanded(null);
      setForm(emptyForm()); setErr('');
      setTargetDate(new Date().toISOString().split('T')[0]);
    }
  }, [visible]);

  /* form field setters (stable refs for perf) */
  const setFormField = useCallback((field: string) => (v: string) => setForm((f) => ({ ...f, [field]: v })), []);

  /* ── Manual: add a meal to the list ── */
  const addMeal = useCallback(() => {
    if (!form.name.trim()) { setErr('Enter a meal name'); return; }
    const cal = Number(form.calories);
    if (!cal || cal <= 0) { setErr('Enter valid calories'); return; }
    setMeals((prev) => [
      ...prev,
      {
        mealType: form.mealType,
        name: form.name.trim(),
        calories: cal,
        protein: Number(form.protein) || 0,
        carbs: Number(form.carbs) || 0,
        fats: Number(form.fats) || 0,
        notes: form.notes.trim() || undefined,
      },
    ]);
    setForm(emptyForm());
    setErr('');
  }, [form]);

  const removeMeal = useCallback((idx: number) => {
    setMeals((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  /* ── AI: generate plan ── */
  const generateWithAI = async () => {
    if (!member) return;
    setGenerating(true); setErr('');
    try {
      const result = await mealPlanService.generateAIPlan(member.userId);
      if (result?.meals && Array.isArray(result.meals)) {
        setMeals(result.meals as MealPlanItem[]);
        if (!title) setTitle(result.title || `AI Plan – ${member.name || 'Member'}`);
      } else {
        setErr('AI could not generate a plan. Try again or switch to manual.');
      }
    } catch (e: any) {
      setErr(e.message || 'AI generation failed');
    } finally { setGenerating(false); }
  };

  /* ── Save ── */
  const savePlan = async () => {
    if (!member) return;
    if (!title.trim()) { setErr('Enter a plan title'); return; }
    if (meals.length === 0) { setErr('Add at least one meal'); return; }
    setSaving(true); setErr('');
    try {
      await mealPlanService.createPlan({
        memberId: member.userId,
        title: title.trim(),
        targetDate,
        meals,
        gymId: gymId || undefined,
      });
      Alert.alert('✅ Saved', `"${title}" saved for ${member.name || 'member'}.`);
      onClose();
    } catch (e: any) {
      setErr(e.message || 'Failed to save plan');
    } finally { setSaving(false); }
  };

  /* Macro totals */
  const totals = meals.reduce(
    (a, m) => ({ cal: a.cal + m.calories, pro: a.pro + m.protein, carb: a.carb + m.carbs, fat: a.fat + m.fats }),
    { cal: 0, pro: 0, carb: 0, fat: 0 },
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
        {/* Header */}
        <View style={styles.modalHeader}>
          <View>
            <Text style={styles.modalTitle}>Diet Plan</Text>
            {member && <Text style={{ color: C.textSecondary, fontSize: 13 }}>for {member.name || member.email}</Text>}
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <FontAwesome name="times" size={20} color={C.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Error */}
          {!!err && <View style={styles.errorBox}><Text style={styles.errorText}>{err}</Text></View>}

          {/* Title + Date */}
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
            <TextInput
              style={[styles.input, { flex: 2, marginBottom: 0 }]}
              placeholder="Plan title *"
              placeholderTextColor={C.border}
              value={title}
              onChangeText={(v) => setTitle(v)}
            />
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={C.border}
              value={targetDate}
              onChangeText={(v) => setTargetDate(v)}
            />
          </View>

          {/* Mode toggle */}
          <View style={{ flexDirection: 'row', marginBottom: 16, gap: 8 }}>
            {(['manual', 'ai'] as const).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setMode(m)}
                style={{
                  flex: 1, borderRadius: 10, padding: 12, alignItems: 'center',
                  borderWidth: 1.5,
                  backgroundColor: mode === m ? (m === 'ai' ? '#7C3AED20' : C.accent + '20') : C.card,
                  borderColor: mode === m ? (m === 'ai' ? '#7C3AED' : C.accent) : C.border,
                }}>
                <Text style={{ fontSize: 18, marginBottom: 2 }}>{m === 'manual' ? '✏️' : '🤖'}</Text>
                <Text style={{ color: mode === m ? (m === 'ai' ? '#A78BFA' : C.accent) : C.textSecondary, fontWeight: '700', fontSize: 13 }}>
                  {m === 'manual' ? 'Manual' : 'AI Generate'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ────────── MANUAL MODE ────────── */}
          {mode === 'manual' && (
            <View style={[styles.card, { marginBottom: 16 }]}>
              <Text style={{ color: C.textPrimary, fontWeight: '800', fontSize: 14, marginBottom: 12 }}>✏️ Add a Meal</Text>

              {/* Meal type chips */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {MEAL_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setForm((f) => ({ ...f, mealType: t }))}
                    style={{
                      borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
                      borderWidth: 1.5,
                      backgroundColor: form.mealType === t ? MEAL_COLOR[t] + '20' : C.cardAlt,
                      borderColor: form.mealType === t ? MEAL_COLOR[t] : C.border,
                    }}>
                    <Text style={{ color: form.mealType === t ? MEAL_COLOR[t] : C.textSecondary, fontWeight: '700', fontSize: 12 }}>
                      {MEAL_ICON[t]} {t.charAt(0).toUpperCase() + t.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Meal name */}
              <TextInput
                style={[styles.input, { marginBottom: 10 }]}
                placeholder="Meal name  e.g. Grilled Chicken + Rice"
                placeholderTextColor={C.border}
                value={form.name}
                onChangeText={setFormField('name')}
              />

              {/* Macro grid */}
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                {[
                  { field: 'calories', label: 'Cal (kcal)', color: C.accent },
                  { field: 'protein',  label: 'Protein (g)', color: '#4ECDC4' },
                ].map(({ field, label, color }) => (
                  <View key={field} style={{ flex: 1 }}>
                    <Text style={{ color, fontSize: 10, fontWeight: '700', marginBottom: 4, textTransform: 'uppercase' }}>{label}</Text>
                    <TextInput
                      style={[styles.input, { marginBottom: 0, borderColor: color + '60' }]}
                      placeholder="0"
                      placeholderTextColor={C.border}
                      value={form[field as keyof typeof form] as string}
                      onChangeText={setFormField(field)}
                      keyboardType="numeric"
                    />
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                {[
                  { field: 'carbs', label: 'Carbs (g)', color: '#FFE66D' },
                  { field: 'fats',  label: 'Fats (g)',  color: '#FF6B6B' },
                ].map(({ field, label, color }) => (
                  <View key={field} style={{ flex: 1 }}>
                    <Text style={{ color, fontSize: 10, fontWeight: '700', marginBottom: 4, textTransform: 'uppercase' }}>{label}</Text>
                    <TextInput
                      style={[styles.input, { marginBottom: 0, borderColor: color + '60' }]}
                      placeholder="0"
                      placeholderTextColor={C.border}
                      value={form[field as keyof typeof form] as string}
                      onChangeText={setFormField(field)}
                      keyboardType="numeric"
                    />
                  </View>
                ))}
              </View>

              {/* Notes */}
              <TextInput
                style={[styles.input, { marginBottom: 14, minHeight: 60, textAlignVertical: 'top' }]}
                placeholder="Notes / instructions (optional)"
                placeholderTextColor={C.border}
                value={form.notes}
                onChangeText={setFormField('notes')}
                multiline
              />

              <TouchableOpacity onPress={addMeal} style={[styles.primaryButton, { backgroundColor: C.accent }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <FontAwesome name="plus" size={14} color="white" />
                  <Text style={styles.primaryButtonText}>Add to Plan</Text>
                </View>
              </TouchableOpacity>
            </View>
          )}

          {/* ────────── AI MODE ────────── */}
          {mode === 'ai' && (
            <TouchableOpacity
              onPress={generateWithAI}
              disabled={generating}
              style={[styles.primaryButton, { backgroundColor: '#7C3AED', marginBottom: 16 }]}>
              {generating ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ActivityIndicator color="white" size="small" />
                  <Text style={styles.primaryButtonText}>Generating AI Plan…</Text>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={{ fontSize: 18 }}>🤖</Text>
                  <Text style={styles.primaryButtonText}>
                    {meals.length > 0 ? 'Regenerate with AI' : 'Generate Full Day Plan with AI'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          )}

          {/* ────────── MEAL LIST (shared) ────────── */}
          {meals.length > 0 && (
            <>
              {/* Macro summary */}
              <View style={[styles.card, { marginBottom: 12 }]}>
                <Text style={{ color: C.textPrimary, fontWeight: '800', fontSize: 13, marginBottom: 10 }}>📊 Daily Totals</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                  {[
                    { label: 'Calories', value: totals.cal, unit: 'kcal', color: C.accent },
                    { label: 'Protein',  value: totals.pro, unit: 'g',    color: '#4ECDC4' },
                    { label: 'Carbs',    value: totals.carb, unit: 'g',   color: '#FFE66D' },
                    { label: 'Fats',     value: totals.fat, unit: 'g',    color: '#FF6B6B' },
                  ].map(({ label, value, unit, color }) => (
                    <View key={label} style={{ alignItems: 'center' }}>
                      <Text style={{ color, fontSize: 20, fontWeight: '900' }}>{Math.round(value)}</Text>
                      <Text style={{ color: C.textSecondary, fontSize: 9, textTransform: 'uppercase' }}>{unit}</Text>
                      <Text style={{ color: C.textSecondary, fontSize: 9 }}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={{ color: C.textSecondary, fontSize: 12, marginBottom: 8, fontWeight: '600' }}>
                MEALS ({meals.length}) — tap to expand · × to remove
              </Text>

              {meals.map((meal, idx) => {
                const color = MEAL_COLOR[meal.mealType] ?? C.accent;
                return (
                  <View key={idx} style={[styles.listItem, { borderLeftWidth: 3, borderLeftColor: color, paddingRight: 8 }]}>
                    <TouchableOpacity style={{ flex: 1 }} onPress={() => setExpanded(expandedIdx === idx ? null : idx)}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                        <Text style={{ fontSize: 14 }}>{MEAL_ICON[meal.mealType] ?? '🍽️'}</Text>
                        <View style={[styles.badge, { backgroundColor: color + '20', borderColor: color + '50' }]}>
                          <Text style={[styles.badgeText, { color }]}>{meal.mealType.toUpperCase()}</Text>
                        </View>
                        <Text style={[styles.listTitle, { flex: 1 }]} numberOfLines={1}>{meal.name}</Text>
                      </View>
                      <Text style={styles.listSubtitle}>{meal.calories} kcal · {meal.protein}g P · {meal.carbs}g C · {meal.fats}g F</Text>
                      {expandedIdx === idx && meal.notes ? (
                        <Text style={{ color: C.textSecondary, fontSize: 11, fontStyle: 'italic', marginTop: 4 }}>{meal.notes}</Text>
                      ) : null}
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => removeMeal(idx)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <FontAwesome name="times-circle" size={18} color={C.danger} />
                    </TouchableOpacity>
                  </View>
                );
              })}

              {/* Save button */}
              <TouchableOpacity
                onPress={savePlan}
                disabled={saving}
                style={[styles.primaryButton, { marginTop: 16 }]}>
                {saving ? <ActivityIndicator color="white" /> : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <FontAwesome name="check" size={14} color="white" />
                    <Text style={styles.primaryButtonText}>Save Diet Plan</Text>
                  </View>
                )}
              </TouchableOpacity>
            </>
          )}

          {meals.length === 0 && mode === 'manual' && (
            <View style={styles.emptyCard}>
              <Text style={{ fontSize: 32 }}>🥗</Text>
              <Text style={{ color: C.textSecondary, marginTop: 10, textAlign: 'center' }}>
                No meals added yet.{'\n'}Fill the form above and tap "Add to Plan".
              </Text>
            </View>
          )}

        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
});

/* ═══════════════════════════════════════════════════════
   OWNER VIEW
═══════════════════════════════════════════════════════ */
function OwnerView() {
  const {
    gym, members, trainers, payments,
    fetchMyGym, fetchMembers, fetchTrainers, fetchAllPayments,
    createGym, updateGym, addMember, removeMember, addTrainer, removeTrainer,
  } = useGymStore();
  type OwnerTab = 'info' | 'members' | 'trainers' | 'payments' | 'requests' | 'trainerpay';
  const [activeTab, setActiveTab] = useState<OwnerTab>('info');
  const [editModal, setEditModal] = useState(false);
  const [addMemberModal, setAddMemberModal] = useState(false);
  const [addTrainerModal, setAddTrainerModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [assignTrainerTarget, setAssignTrainerTarget] = useState<Member | null>(null);
  const [mealPlanTarget, setMealPlanTarget] = useState<Member | null>(null);

  // Payment requests state
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [reqLoading, setReqLoading] = useState(false);
  const [sendReqModal, setSendReqModal] = useState(false);
  const [reqMemberId, setReqMemberId] = useState('');
  const [reqAmount, setReqAmount] = useState('');
  const [reqDueDate, setReqDueDate] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toISOString().split('T')[0]; });
  const [reqNotes, setReqNotes] = useState('');
  const [sendingReq, setSendingReq] = useState(false);

  // Trainer payments state
  const [trainerPayments, setTrainerPayments] = useState<TrainerPaymentRecord[]>([]);
  const [tpLoading, setTpLoading] = useState(false);
  const [payTrainerModal, setPayTrainerModal] = useState(false);
  const [tpTrainerId, setTpTrainerId] = useState('');
  const [tpAmount, setTpAmount] = useState('');
  const [tpMethod, setTpMethod] = useState<'cash' | 'bank' | 'upi'>('cash');
  const [tpPeriod, setTpPeriod] = useState('');
  const [tpNotes, setTpNotes] = useState('');
  const [savingTP, setSavingTP] = useState(false);

  const setReqAmt = useCallback((v: string) => setReqAmount(v), []);
  const setReqDD  = useCallback((v: string) => setReqDueDate(v), []);
  const setReqN   = useCallback((v: string) => setReqNotes(v), []);
  const setTpAmt  = useCallback((v: string) => setTpAmount(v), []);
  const setTpPer  = useCallback((v: string) => setTpPeriod(v), []);
  const setTpN    = useCallback((v: string) => setTpNotes(v), []);

  const load = useCallback(async () => {
    try { await fetchMyGym(); } catch {}
  }, [fetchMyGym]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!gym) return;
    if (activeTab === 'members') fetchMembers(gym.id).catch(() => {});
    if (activeTab === 'trainers') fetchTrainers(gym.id).catch(() => {});
    if (activeTab === 'payments') fetchAllPayments().catch(() => {});
    if (activeTab === 'requests') {
      setReqLoading(true);
      paymentRequestService.getGymRequests().then(setPaymentRequests).catch(() => {}).finally(() => setReqLoading(false));
    }
    if (activeTab === 'trainerpay') {
      setTpLoading(true);
      paymentRequestService.getTrainerPayments().then(setTrainerPayments).catch(() => {}).finally(() => setTpLoading(false));
    }
  }, [activeTab, gym]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
      if (gym) {
        if (activeTab === 'members') await fetchMembers(gym.id);
        if (activeTab === 'trainers') await fetchTrainers(gym.id);
        if (activeTab === 'payments') await fetchAllPayments();
        if (activeTab === 'requests') {
          paymentRequestService.getGymRequests().then(setPaymentRequests).catch(() => {});
        }
        if (activeTab === 'trainerpay') {
          paymentRequestService.getTrainerPayments().then(setTrainerPayments).catch(() => {});
        }
      }
    } finally { setRefreshing(false); }
  };

  const handleSendRequest = async () => {
    if (!reqMemberId) { Alert.alert('Error', 'Select a member'); return; }
    if (!reqAmount || isNaN(Number(reqAmount))) { Alert.alert('Error', 'Enter valid amount'); return; }
    setSendingReq(true);
    try {
      await paymentRequestService.createRequest({
        memberId: reqMemberId, amount: Number(reqAmount),
        dueDate: reqDueDate || undefined, notes: reqNotes || undefined,
      });
      setSendReqModal(false);
      setReqMemberId(''); setReqAmount(''); setReqNotes('');
      paymentRequestService.getGymRequests().then(setPaymentRequests).catch(() => {});
    } catch (e: any) { Alert.alert('Error', e.message || 'Failed'); }
    finally { setSendingReq(false); }
  };

  const handleCancelRequest = (id: string) => {
    Alert.alert('Cancel Request', 'Cancel this payment request?', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel Request', style: 'destructive', onPress: async () => {
        try {
          await paymentRequestService.cancelRequest(id);
          setPaymentRequests((prev) => prev.map((r) => r.id === id ? { ...r, status: 'cancelled' } : r));
        } catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const handleMarkPaid = (id: string) => {
    Alert.alert('Mark as Paid', 'Mark this request as paid?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Mark Paid', onPress: async () => {
        try {
          await paymentRequestService.markPaid(id);
          setPaymentRequests((prev) => prev.map((r) => r.id === id ? { ...r, status: 'paid' } : r));
        } catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const handlePayTrainer = async () => {
    if (!tpTrainerId) { Alert.alert('Error', 'Select a trainer'); return; }
    if (!tpAmount || isNaN(Number(tpAmount))) { Alert.alert('Error', 'Enter valid amount'); return; }
    setSavingTP(true);
    try {
      await paymentRequestService.payTrainer({
        trainerId: tpTrainerId, amount: Number(tpAmount),
        paymentMethod: tpMethod, period: tpPeriod || undefined, notes: tpNotes || undefined,
      });
      setPayTrainerModal(false);
      setTpTrainerId(''); setTpAmount(''); setTpPeriod(''); setTpNotes('');
      paymentRequestService.getTrainerPayments().then(setTrainerPayments).catch(() => {});
    } catch (e: any) { Alert.alert('Error', e.message || 'Failed'); }
    finally { setSavingTP(false); }
  };

  const handleRemoveMember = (m: Member) => {
    Alert.alert('Remove Member', `Remove ${m.name || m.email}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { try { await removeMember(m.id); } catch (e: any) { Alert.alert('Error', e.message); } } },
    ]);
  };

  const handleRemoveTrainer = (t: Trainer) => {
    Alert.alert('Remove Trainer', `Remove ${t.name || t.email}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: async () => {
          if (!gym) return;
          try { await removeTrainer(gym.id, t.id); }
          catch (e: any) { Alert.alert('Error', e.message); }
        },
      },
    ]);
  };

  const TABS = [
    { key: 'info',       icon: 'info-circle', label: 'Info' },
    { key: 'members',    icon: 'users',        label: 'Members' },
    { key: 'trainers',   icon: 'id-card',      label: 'Trainer' },
    { key: 'payments',   icon: 'money',        label: 'Payment' },
    { key: 'requests',   icon: 'envelope',     label: 'Request' },
    { key: 'trainerpay', icon: 'credit-card',  label: 'Trainer' },
  ] as const;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Tab bar */}
      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setActiveTab(t.key)}
            style={[styles.tabItem, activeTab === t.key && styles.tabItemActive]}>
            <FontAwesome name={t.icon as any} size={14} color={activeTab === t.key ? C.accent : C.textSecondary} />
            <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>

        {/* ── Info Tab ── */}
        {activeTab === 'info' && (
          !gym ? (
            <View style={styles.emptyState}>
              <FontAwesome name="building-o" size={60} color={C.border} />
              <Text style={styles.emptyTitle}>Your Gym, Your Rules</Text>
              <Text style={styles.emptySubtitle}>Set up your gym profile to start managing members and tracking revenue.</Text>
              <TouchableOpacity onPress={() => setEditModal(true)} style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>Create My Gym</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.titleText}>{gym.name}</Text>
                    <Text style={styles.subtitleText}>{gym.address || 'No address set'}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setEditModal(true)} style={styles.iconBtn}>
                    <FontAwesome name="pencil" size={14} color={C.accent} />
                  </TouchableOpacity>
                </View>
                <InfoRow label="Monthly Fee" value={`  ₹ ${gym.feeAmount ?? '—'}`} />
                <InfoRow label="Phone" value={gym.phone} />
                <InfoRow label="Email" value={gym.email} />
                <InfoRow label="UPI ID" value={gym.upiId} />
                <InfoRow label="Members" value={members.length} />
                <InfoRow label="Trainers" value={trainers.length} />
                {gym.description ? <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 12, lineHeight: 20 }}>{gym.description}</Text> : null}
              </View>

              {gym.equipment.length > 0 && (
                <View style={styles.card}>
                  <SectionLabel text="Equipment" />
                  <View style={styles.pillRow}>
                    {gym.equipment.map((e, i) => (
                      <View key={i} style={styles.pill}><Text style={styles.pillText}>{e}</Text></View>
                    ))}
                  </View>
                </View>
              )}

              {/* Quick stats */}
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                {[
                  { label: 'Members', value: members.length, icon: 'users', color: C.accent },
                  { label: 'Trainers', value: trainers.length, icon: 'id-card', color: C.success },
                  { label: 'Payments', value: payments.length, icon: 'money', color: C.warning },
                ].map((s) => (
                  <View key={s.label} style={[styles.statCard, { flex: 1 }]}>
                    <FontAwesome name={s.icon as any} size={20} color={s.color} />
                    <Text style={{ color: C.textPrimary, fontSize: 22, fontWeight: '800', marginTop: 6 }}>{s.value}</Text>
                    <Text style={{ color: C.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>{s.label}</Text>
                  </View>
                ))}
              </View>
            </>
          )
        )}

        {/* ── Members Tab ── */}
        {activeTab === 'members' && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.tabSectionTitle}>Members ({members.length})</Text>
              {gym && (
                <TouchableOpacity onPress={() => setAddMemberModal(true)} style={styles.addBtn}>
                  <FontAwesome name="plus" size={12} color="white" />
                  <Text style={styles.addBtnText}>Add Member</Text>
                </TouchableOpacity>
              )}
            </View>
            {members.length === 0 ? (
              <View style={styles.emptyCard}>
                <FontAwesome name="users" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No members yet</Text>
              </View>
            ) : (
              members.map((m) => (
                <View key={m.id} style={[styles.listItem, { flexDirection: 'column', alignItems: 'stretch', gap: 0 }]}>
                  {/* Top row: avatar + info + status + remove */}
                  <TouchableOpacity
                    onPress={() => setSelectedMember(m)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={styles.listAvatar}>
                      <FontAwesome name="user" size={16} color={C.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{m.name || 'Member'}</Text>
                      <Text style={styles.listSubtitle}>{m.email}</Text>
                      {m.nextDueDate && (
                        <Text style={{ fontSize: 10, color: C.textSecondary, marginTop: 2 }}>
                          Due: {new Date(m.nextDueDate).toLocaleDateString()}
                        </Text>
                      )}
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 8 }}>
                      <Badge label={m.membershipStatus} color={m.membershipStatus === 'active' ? C.success : C.warning} />
                      <TouchableOpacity onPress={() => handleRemoveMember(m)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                        <FontAwesome name="trash-o" size={14} color={C.danger} />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                  {/* Action buttons row */}
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.border + '40' }}>
                    <TouchableOpacity
                      onPress={() => { fetchTrainers(gym!.id).catch(() => {}); setAssignTrainerTarget(m); }}
                      style={styles.memberActionBtn}>
                      {/* <FontAwesome name="id-card" size={11} color={C.success} /> */}
                      <Text style={[styles.memberActionBtnText, { color: C.success }]}>Assign Trainer</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setMealPlanTarget(m)}
                      style={styles.memberActionBtn}>
                      <FontAwesome name="cutlery" size={11} color="#A29BFE" />
                      <Text style={[styles.memberActionBtnText, { color: '#A29BFE' }]}>Diet Plan</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setSelectedMember(m)}
                      style={styles.memberActionBtn}>
                      <FontAwesome name="money" size={11} color={C.warning} />
                      <Text style={[styles.memberActionBtnText, { color: C.warning }]}>History</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {/* ── Trainers Tab ── */}
        {activeTab === 'trainers' && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.tabSectionTitle}>Trainers ({trainers.length})</Text>
              {gym && (
                <TouchableOpacity onPress={() => setAddTrainerModal(true)} style={styles.addBtn}>
                  <FontAwesome name="plus" size={12} color="white" />
                  <Text style={styles.addBtnText}>Add Trainer</Text>
                </TouchableOpacity>
              )}
            </View>
            {trainers.length === 0 ? (
              <View style={styles.emptyCard}>
                <FontAwesome name="id-card" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No trainers yet</Text>
              </View>
            ) : (
              trainers.map((t) => (
                <View key={t.id} style={styles.listItem}>
                  <View style={[styles.listAvatar, { backgroundColor: C.successBg }]}>
                    <FontAwesome name="id-card" size={14} color={C.success} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listTitle}>{t.name || 'Trainer'}</Text>
                    <Text style={styles.listSubtitle}>{t.email}</Text>
                    {t.phone ? <Text style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{t.phone}</Text> : null}
                  </View>
                  <TouchableOpacity onPress={() => handleRemoveTrainer(t)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                    <FontAwesome name="trash-o" size={16} color={C.danger} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </>
        )}

        {/* ── Payments Tab ── */}
        {activeTab === 'payments' && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.tabSectionTitle}>Payments ({payments.length})</Text>
              {gym && (
                <TouchableOpacity onPress={() => setPaymentModal(true)} style={styles.addBtn}>
                  <FontAwesome name="plus" size={12} color="white" />
                  <Text style={styles.addBtnText}>Record</Text>
                </TouchableOpacity>
              )}
            </View>
            {/* Revenue summary */}
            {payments.length > 0 && (
              <View style={[styles.card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }]}>
                <View>
                  <Text style={{ color: C.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>Total Revenue (Recorded)</Text>
                  <Text style={{ color: C.success, fontSize: 24, fontWeight: '900', marginTop: 4 }}>
                    ₹{payments.reduce((s, p) => s + p.amount, 0).toFixed(2)}
                  </Text>
                </View>
                <FontAwesome name="money" size={32} color={C.success} style={{ opacity: 0.5 }} />
              </View>
            )}
            {payments.length === 0 ? (
              <View style={styles.emptyCard}>
                <FontAwesome name="money" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No payments recorded yet</Text>
              </View>
            ) : (
              payments.map((p) => (
                <View key={p.id} style={styles.paymentRow}>
                  <View style={styles.listAvatar}>
                    <FontAwesome name="money" size={14} color={C.success} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listTitle}>{p.memberName || 'Member'}</Text>
                    <Text style={styles.listSubtitle}>
                      {new Date(p.paymentDate).toLocaleDateString()} · {p.paymentMethod}
                    </Text>
                    {p.notes ? <Text style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{p.notes}</Text> : null}
                  </View>
                  <Text style={{ color: C.success, fontWeight: '800', fontSize: 16 }}>₹{p.amount}</Text>
                </View>
              ))
            )}
          </>
        )}

        {/* ── Payment Requests Tab ── */}
        {activeTab === 'requests' && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.tabSectionTitle}>Payment Requests ({paymentRequests.length})</Text>
              {gym && (
                <TouchableOpacity onPress={() => setSendReqModal(true)} style={styles.addBtn}>
                  <FontAwesome name="plus" size={12} color="white" />
                  <Text style={styles.addBtnText}>Send</Text>
                </TouchableOpacity>
              )}
            </View>
            {reqLoading ? <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} /> : null}
            {!reqLoading && paymentRequests.length === 0 && (
              <View style={styles.emptyCard}>
                <FontAwesome name="envelope-o" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No payment requests sent</Text>
              </View>
            )}
            {paymentRequests.map((r) => {
              const statusColor = r.status === 'paid' ? C.success : r.status === 'cancelled' ? C.danger : C.warning;
              return (
                <View key={r.id} style={styles.listItem}>
                  <View style={[styles.listAvatar, { backgroundColor: statusColor + '20' }]}>
                    <FontAwesome name="envelope" size={14} color={statusColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listTitle}>{r.member?.name || 'Member'}</Text>
                    <Text style={styles.listSubtitle}>
                      ₹{r.amount} · {r.dueDate ? `Due ${new Date(r.dueDate).toLocaleDateString()}` : 'No due date'}
                    </Text>
                    {r.notes ? <Text style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{r.notes}</Text> : null}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Badge label={r.status} color={statusColor} />
                    {r.status === 'pending' && (
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity onPress={() => handleMarkPaid(r.id)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                          <FontAwesome name="check-circle" size={18} color={C.success} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleCancelRequest(r.id)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                          <FontAwesome name="times-circle" size={18} color={C.danger} />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}

            {/* Send Request Modal */}
            <Modal visible={sendReqModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSendReqModal(false)}>
              <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Send Payment Request</Text>
                  <TouchableOpacity onPress={() => setSendReqModal(false)} style={styles.closeBtn}>
                    <FontAwesome name="times" size={20} color={C.textSecondary} />
                  </TouchableOpacity>
                </View>
                <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
                  <SectionLabel text="Select Member" />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                    {members.map((m) => (
                      <TouchableOpacity key={m.id} onPress={() => setReqMemberId(m.userId)}
                        style={[styles.memberChip, reqMemberId === m.userId && styles.memberChipActive]}>
                        <Text style={{ color: reqMemberId === m.userId ? 'white' : C.textSecondary, fontWeight: '600', fontSize: 13 }}>
                          {m.name || m.email}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <SectionLabel text="Amount (₹)" />
                  <TextInput style={styles.input} value={reqAmount} onChangeText={setReqAmt} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={C.border} />
                  <SectionLabel text="Due Date (YYYY-MM-DD)" />
                  <TextInput style={styles.input} value={reqDueDate} onChangeText={setReqDD} placeholderTextColor={C.border} />
                  <SectionLabel text="Notes (optional)" />
                  <TextInput style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]} value={reqNotes} onChangeText={setReqN} multiline placeholder="Reason for request…" placeholderTextColor={C.border} />
                  <TouchableOpacity onPress={handleSendRequest} disabled={sendingReq} style={[styles.primaryButton, { marginTop: 8 }]}>
                    {sendingReq ? <ActivityIndicator color="white" /> : <Text style={styles.primaryButtonText}>Send Request</Text>}
                  </TouchableOpacity>
                </ScrollView>
              </SafeAreaView>
            </Modal>
          </>
        )}

        {/* ── Trainer Payments Tab ── */}
        {activeTab === 'trainerpay' && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.tabSectionTitle}>Trainer Payments ({trainerPayments.length})</Text>
              {gym && trainers.length > 0 && (
                <TouchableOpacity onPress={() => { fetchTrainers(gym.id).catch(() => {}); setPayTrainerModal(true); }} style={styles.addBtn}>
                  <FontAwesome name="plus" size={12} color="white" />
                  <Text style={styles.addBtnText}>Pay</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Total paid summary */}
            {trainerPayments.length > 0 && (
              <View style={[styles.card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }]}>
                <View>
                  <Text style={{ color: C.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>Total Paid to Trainers</Text>
                  <Text style={{ color: C.accent, fontSize: 24, fontWeight: '900', marginTop: 4 }}>
                    ₹{trainerPayments.reduce((s, p) => s + p.amount, 0).toFixed(2)}
                  </Text>
                </View>
                <FontAwesome name="credit-card" size={32} color={C.accent} style={{ opacity: 0.5 }} />
              </View>
            )}

            {tpLoading ? <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} /> : null}
            {!tpLoading && trainerPayments.length === 0 && (
              <View style={styles.emptyCard}>
                <FontAwesome name="credit-card" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No trainer payments yet</Text>
              </View>
            )}
            {trainerPayments.map((p) => (
              <View key={p.id} style={styles.listItem}>
                <View style={[styles.listAvatar, { backgroundColor: C.accent + '20' }]}>
                  <FontAwesome name="id-card" size={14} color={C.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{p.trainer?.name || 'Trainer'}</Text>
                  <Text style={styles.listSubtitle}>
                    {new Date(p.paidDate).toLocaleDateString()} · {p.paymentMethod}
                    {p.period ? ` · ${p.period}` : ''}
                  </Text>
                  {p.notes ? <Text style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{p.notes}</Text> : null}
                </View>
                <Text style={{ color: C.accent, fontWeight: '900', fontSize: 17 }}>₹{p.amount}</Text>
              </View>
            ))}

            {/* Pay Trainer Modal */}
            <Modal visible={payTrainerModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPayTrainerModal(false)}>
              <SafeAreaView style={{ flex: 1, backgroundColor: C.bgPrimary }}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Pay Trainer</Text>
                  <TouchableOpacity onPress={() => setPayTrainerModal(false)} style={styles.closeBtn}>
                    <FontAwesome name="times" size={20} color={C.textSecondary} />
                  </TouchableOpacity>
                </View>
                <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
                  <SectionLabel text="Select Trainer" />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                    {trainers.map((t) => (
                      <TouchableOpacity key={t.id} onPress={() => setTpTrainerId(t.id)}
                        style={[styles.memberChip, tpTrainerId === t.id && styles.memberChipActive]}>
                        <Text style={{ color: tpTrainerId === t.id ? 'white' : C.textSecondary, fontWeight: '600', fontSize: 13 }}>
                          {t.name || t.email}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <SectionLabel text="Amount (₹)" />
                  <TextInput style={styles.input} value={tpAmount} onChangeText={setTpAmt} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={C.border} />
                  <SectionLabel text="Payment Method" />
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                    {(['cash', 'bank', 'upi'] as const).map((m) => (
                      <TouchableOpacity key={m} onPress={() => setTpMethod(m)}
                        style={[styles.methodChip, tpMethod === m && styles.methodChipActive]}>
                        <Text style={{ color: tpMethod === m ? 'white' : C.textSecondary, fontWeight: '700', textTransform: 'uppercase', fontSize: 12 }}>{m}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <SectionLabel text="Period ( jan 2026)" />
                  <TextInput style={styles.input} value={tpPeriod} onChangeText={setTpPer} placeholder="Monthly period…" placeholderTextColor={C.border} />
                  <SectionLabel text="Notes (optional)" />
                  <TextInput style={[styles.input, { minHeight: 60, textAlignVertical: 'top' }]} value={tpNotes} onChangeText={setTpN} multiline placeholder="Any notes…" placeholderTextColor={C.border} />
                  <TouchableOpacity onPress={handlePayTrainer} disabled={savingTP} style={[styles.primaryButton, { marginTop: 8 }]}>
                    {savingTP ? <ActivityIndicator color="white" /> : <Text style={styles.primaryButtonText}>Record Payment</Text>}
                  </TouchableOpacity>
                </ScrollView>
              </SafeAreaView>
            </Modal>
          </>
        )}
      </ScrollView>

      {/* Modals */}
      <EditGymModal
        visible={editModal}
        gym={gym}
        onClose={() => setEditModal(false)}
        onSave={async (d: Partial<GymInfo>) => {
          if (gym) await updateGym(gym.id, d);
          else await createGym(d);
          await load();
        }}
      />

      {gym && (
        <UserSearchModal
          visible={addMemberModal}
          title="Add Member"
          onClose={() => setAddMemberModal(false)}
          onSelect={async (u) => {
            await addMember(gym.id, u.id);
            await fetchMembers(gym.id);
          }}
        />
      )}

      {gym && (
        <UserSearchModal
          visible={addTrainerModal}
          title="Add Trainer"
          onClose={() => setAddTrainerModal(false)}
          onSelect={async (u) => {
            await addTrainer(gym.id, u.id);
            await fetchTrainers(gym.id);
          }}
        />
      )}

      {gym && (
        <RecordPaymentModal
          visible={paymentModal}
          gymId={gym.id}
          members={members}
          onClose={() => setPaymentModal(false)}
          onSaved={() => fetchAllPayments().catch(() => {})}
        />
      )}

      <MemberHistoryModal
        visible={!!selectedMember}
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />

      {/* Assign Trainer Modal */}
      {gym && (
        <AssignTrainerModal
          visible={!!assignTrainerTarget}
          gymId={gym.id}
          member={assignTrainerTarget}
          trainers={trainers}
          onClose={() => setAssignTrainerTarget(null)}
          onAssigned={() => {
            Alert.alert('Done', `Trainer assigned to ${assignTrainerTarget?.name || 'member'}`);
          }}
        />
      )}

      {/* Create Meal Plan Modal */}
      {gym && (
        <CreateMealPlanModal
          visible={!!mealPlanTarget}
          gymId={gym.id}
          member={mealPlanTarget}
          onClose={() => setMealPlanTarget(null)}
        />
      )}
    </SafeAreaView>
  );
}


function TrainerView() {
  const { user } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Member | null>(null);
  const [mealPlanTarget, setMealPlanTarget] = useState<Member | null>(null);
  type TrainerTab = 'members' | 'salary';
  const [activeTab, setActiveTab] = useState<TrainerTab>('members');
  const [salaryHistory, setSalaryHistory] = useState<TrainerPaymentRecord[]>([]);
  const [salaryLoading, setSalaryLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    gymService.getMembers().then(setMembers).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (activeTab === 'salary') {
      setSalaryLoading(true);
      paymentRequestService.getMyTrainerPayments().then(setSalaryHistory).catch(() => {}).finally(() => setSalaryLoading(false));
    }
  }, [activeTab]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (activeTab === 'members') {
        const res = await gymService.getMembers();
        setMembers(res);
      } else {
        const res = await paymentRequestService.getMyTrainerPayments();
        setSalaryHistory(res);
      }
    } catch {} finally { setRefreshing(false); }
  };

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={C.accent} />;

  const TRAINER_TABS = [
    { key: 'members', icon: 'users',       label: 'Members' },
    { key: 'salary',  icon: 'credit-card', label: 'My Salary' },
  ] as const;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.tabBar}>
        {TRAINER_TABS.map((t) => (
          <TouchableOpacity key={t.key} onPress={() => setActiveTab(t.key)}
            style={[styles.tabItem, activeTab === t.key && styles.tabItemActive]}>
            <FontAwesome name={t.icon as any} size={14} color={activeTab === t.key ? C.accent : C.textSecondary} />
            <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>

      
        {activeTab === 'members' && (
          <>
            <Text style={styles.pageTitle}>My Members</Text>
            <Text style={styles.pageSubtitle}>{members.length} assigned to you</Text>

            {members.length === 0 ? (
              <View style={styles.emptyState}>
                <FontAwesome name="users" size={50} color={C.border} />
                <Text style={styles.emptyTitle}>No Members Yet</Text>
                <Text style={styles.emptySubtitle}>Ask your gym owner to assign members to you.</Text>
              </View>
            ) : (
              members.map((m) => (
                <View key={m.id} style={[styles.listItem, { flexDirection: 'column', alignItems: 'stretch', gap: 0 }]}>
                  <TouchableOpacity onPress={() => setSelected(m)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={styles.listAvatar}>
                      <FontAwesome name="user" size={16} color={C.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{m.name || 'Member'}</Text>
                      <Text style={styles.listSubtitle}>{m.email}</Text>
                    </View>
                    <FontAwesome name="chevron-right" size={14} color={C.border} />
                  </TouchableOpacity>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.border + '40' }}>
                    <TouchableOpacity onPress={() => setMealPlanTarget(m)} style={styles.memberActionBtn}>
                      <FontAwesome name="cutlery" size={11} color="#A29BFE" />
                      <Text style={[styles.memberActionBtnText, { color: '#A29BFE' }]}>Create Diet Plan</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setSelected(m)} style={styles.memberActionBtn}>
                      <FontAwesome name="history" size={11} color={C.accent} />
                      <Text style={[styles.memberActionBtnText, { color: C.accent }]}>View History</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {/* ── Salary Tab ── */}
        {activeTab === 'salary' && (
          <>
            <Text style={styles.pageTitle}>Salary History</Text>
            <Text style={styles.pageSubtitle}>Payments from the gym owner</Text>

            {salaryLoading ? <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} /> : null}

            {!salaryLoading && salaryHistory.length > 0 && (
              <View style={[styles.card, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }]}>
                <View>
                  <Text style={{ color: C.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>Total Received</Text>
                  <Text style={{ color: C.success, fontSize: 26, fontWeight: '900', marginTop: 4 }}>
                    ₹{salaryHistory.reduce((s, p) => s + p.amount, 0).toFixed(2)}
                  </Text>
                </View>
                <FontAwesome name="bank" size={28} color={C.success} style={{ opacity: 0.5 }} />
              </View>
            )}

            {!salaryLoading && salaryHistory.length === 0 && (
              <View style={styles.emptyCard}>
                <FontAwesome name="money" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No salary payments yet</Text>
                <Text style={{ color: C.textSecondary, fontSize: 12, marginTop: 4 }}>Payments from the owner will appear here</Text>
              </View>
            )}

            {salaryHistory.map((p) => (
              <View key={p.id} style={styles.listItem}>
                <View style={[styles.listAvatar, { backgroundColor: C.success + '20' }]}>
                  <FontAwesome name="money" size={14} color={C.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>₹{p.amount}</Text>
                  <Text style={styles.listSubtitle}>
                    {new Date(p.paidDate).toLocaleDateString()} · {p.paymentMethod}
                    {p.period ? ` · ${p.period}` : ''}
                  </Text>
                  {p.notes ? <Text style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{p.notes}</Text> : null}
                </View>
                <Badge label={p.status} color={C.success} />
              </View>
            ))}
          </>
        )}
      </ScrollView>
      <MemberHistoryModal visible={!!selected} member={selected} onClose={() => setSelected(null)} />
      <CreateMealPlanModal
        visible={!!mealPlanTarget}
        gymId={user?.gymId ?? ''}
        member={mealPlanTarget}
        onClose={() => setMealPlanTarget(null)}
      />
    </SafeAreaView>
  );
}


function MemberView() {
  const { user } = useAuth();
  const [gym, setGym] = useState<GymInfo | null>(null);
  const [gymLoading, setGymLoading] = useState(true);
  type MemberTab = 'info' | 'members' | 'trainers' | 'payments';
  const [activeTab, setActiveTab] = useState<MemberTab>('info');

  const [gymMembers, setGymMembers] = useState<Member[]>([]);
  const [gymTrainers, setGymTrainers] = useState<Trainer[]>([]);
  const [myRequests, setMyRequests] = useState<PaymentRequest[]>([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!user?.gymId) { setGymLoading(false); return; }
    gymService.getGym(user.gymId).then(setGym).catch(() => {}).finally(() => setGymLoading(false));
  }, [user?.gymId]);

  useEffect(() => {
    if (!gym) return;
    setTabLoading(true);
    const load = async () => {
      try {
        if (activeTab === 'members') {
          const res = await gymService.getMembers(gym.id);
          setGymMembers(res);
        } else if (activeTab === 'trainers') {
          const res = await gymService.getTrainers(gym.id);
          setGymTrainers(res);
        } else if (activeTab === 'payments') {
          const res = await paymentRequestService.getMyRequests();
          setMyRequests(res);
        }
      } catch {}
      finally { setTabLoading(false); }
    };
    void load();
  }, [activeTab, gym]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (user?.gymId) {
        const g = await gymService.getGym(user.gymId);
        setGym(g);
      }
      if (gym) {
        if (activeTab === 'members') setGymMembers(await gymService.getMembers(gym.id));
        else if (activeTab === 'trainers') setGymTrainers(await gymService.getTrainers(gym.id));
        else if (activeTab === 'payments') setMyRequests(await paymentRequestService.getMyRequests());
      }
    } catch {} finally { setRefreshing(false); }
  };

  if (gymLoading) return <ActivityIndicator style={{ flex: 1 }} color={C.accent} />;

  const MEMBER_TABS = [
    { key: 'info',     icon: 'building', label: 'Gym Info' },
    { key: 'members',  icon: 'users',    label: 'Members' },
    { key: 'trainers', icon: 'id-card',  label: 'Trainers' },
    { key: 'payments', icon: 'money',    label: 'My Dues' },
  ] as const;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Tab bar */}
      <View style={styles.tabBar}>
        {MEMBER_TABS.map((t) => (
          <TouchableOpacity key={t.key} onPress={() => setActiveTab(t.key)}
            style={[styles.tabItem, activeTab === t.key && styles.tabItemActive]}>
            <FontAwesome name={t.icon as any} size={14} color={activeTab === t.key ? C.accent : C.textSecondary} />
            <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>

        {/* ── Info Tab ── */}
        {activeTab === 'info' && (
          !gym ? (
            <View style={styles.emptyState}>
              <FontAwesome name="building-o" size={60} color={C.border} />
              <Text style={styles.emptyTitle}>Not in a Gym</Text>
              <Text style={styles.emptySubtitle}>Ask your gym owner to add you as a member.</Text>
            </View>
          ) : (
            <>
              <View style={styles.heroCard}>
                <View style={styles.heroIcon}>
                  <FontAwesome name="building" size={30} color="white" />
                </View>
                <Text style={styles.heroTitle}>{gym.name}</Text>
                <Text style={styles.heroSubtitle}>{gym.address ?? ''}</Text>
              </View>

              <View style={styles.card}>
                <SectionLabel text="Gym Details" />
                <InfoRow label="Monthly Fee amount" value={`${gym.feeCurrency} ${gym.feeAmount ?? '—'}`} />
                <InfoRow label="Phone" value={gym.phone} />
                <InfoRow label="Email" value={gym.email} />
                {gym.upiId ? <InfoRow label="UPI ID" value={gym.upiId} /> : null}
                {gym.description ? <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 10, lineHeight: 20 }}>{gym.description}</Text> : null}
              </View>

              {gym.equipment.length > 0 && (
                <View style={styles.card}>
                  <SectionLabel text="Available Equipment" />
                  <View style={styles.pillRow}>
                    {gym.equipment.map((e, i) => (
                      <View key={i} style={styles.pill}><Text style={styles.pillText}>{e}</Text></View>
                    ))}
                  </View>
                </View>
              )}
            </>
          )
        )}

        
        {activeTab === 'members' && (
          <>
            <Text style={styles.tabSectionTitle}>All Members ({gymMembers.length})</Text>
            <Text style={{ color: C.textSecondary, fontSize: 13, marginBottom: 16 }}>Everyone training at {gym?.name ?? 'your gym'}</Text>
            {tabLoading ? <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} /> : null}
            {!tabLoading && gymMembers.length === 0 && (
              <View style={styles.emptyCard}>
                <FontAwesome name="users" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No members found</Text>
              </View>
            )}
            {gymMembers.map((m) => (
              <View key={m.id} style={styles.listItem}>
                <View style={styles.listAvatar}>
                  <FontAwesome name="user" size={16} color={C.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{m.name || 'Member'}</Text>
                  <Text style={styles.listSubtitle}>{m.email}</Text>
                </View>
                <Badge label={m.membershipStatus} color={m.membershipStatus === 'active' ? C.success : C.warning} />
              </View>
            ))}
          </>
        )}

        {/* ── Trainers Tab ── */}
        {activeTab === 'trainers' && (
          <>
            <Text style={styles.tabSectionTitle}>Trainers ({gymTrainers.length})</Text>
            <Text style={{ color: C.textSecondary, fontSize: 13, marginBottom: 16 }}>Certified trainers at {gym?.name ?? 'your gym'}</Text>
            {tabLoading ? <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} /> : null}
            {!tabLoading && gymTrainers.length === 0 && (
              <View style={styles.emptyCard}>
                <FontAwesome name="id-card" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No trainers found</Text>
              </View>
            )}
            {gymTrainers.map((t) => (
              <View key={t.id} style={styles.listItem}>
                <View style={[styles.listAvatar, { backgroundColor: C.successBg }]}>
                  <FontAwesome name="id-card" size={14} color={C.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{t.name || 'Trainer'}</Text>
                  <Text style={styles.listSubtitle}>{t.email}</Text>
                  {t.phone ? <Text style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{t.phone}</Text> : null}
                </View>
                <Badge label="TRAINER" color={C.success} />
              </View>
            ))}
          </>
        )}

        
        {activeTab === 'payments' && (
          <>
            <Text style={styles.tabSectionTitle}>My Payment Requests</Text>
            <Text style={{ color: C.textSecondary, fontSize: 13, marginBottom: 16 }}>Dues and requests from {gym?.name ?? 'your gym'}</Text>
            {tabLoading ? <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} /> : null}

            {/* Summary cards */}
            {!tabLoading && myRequests.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                {[
                  { label: 'Pending', count: myRequests.filter((r) => r.status === 'pending').length, color: C.warning },
                  { label: 'Paid', count: myRequests.filter((r) => r.status === 'paid').length, color: C.success },
                  { label: 'Total', count: myRequests.length, color: C.accent },
                ].map((s) => (
                  <View key={s.label} style={[styles.statCard, { flex: 1 }]}>
                    <Text style={{ color: s.color, fontSize: 24, fontWeight: '900' }}>{s.count}</Text>
                    <Text style={{ color: C.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', marginTop: 4 }}>{s.label}</Text>
                  </View>
                ))}
              </View>
            )}

            {!tabLoading && myRequests.length === 0 && (
              <View style={styles.emptyCard}>
                <FontAwesome name="check-circle" size={36} color={C.border} />
                <Text style={{ color: C.textSecondary, marginTop: 12 }}>No payment requests</Text>
                <Text style={{ color: C.textSecondary, fontSize: 12, marginTop: 4 }}>You're all clear! 🎉</Text>
              </View>
            )}

            {myRequests.map((r) => {
              const statusColor = r.status === 'paid' ? C.success : r.status === 'cancelled' ? C.danger : C.warning;
              const isPending = r.status === 'pending';
              const isOverdue = isPending && r.dueDate && new Date(r.dueDate) < new Date();

              const openPaymentApp = (app: 'gpay' | 'phonepe' | 'paytm' | 'upi') => {
                const upiId = gym?.upiId;
                const amount = r.amount.toFixed(2);
                const note = encodeURIComponent(`Gym fee - ${gym?.name ?? 'Membership'}`);
                const payeeName = encodeURIComponent(gym?.name ?? 'Gym');

                const urls: Record<string, string> = {
                  gpay: upiId
                    ? `tez://upi/pay?pa=${upiId}&pn=${payeeName}&am=${amount}&cu=INR&tn=${note}`
                    : 'https://pay.google.com',
                  phonepe: upiId
                    ? `phonepe://pay?pa=${upiId}&pn=${payeeName}&am=${amount}&cu=INR&tn=${note}`
                    : 'phonepe://',
                  paytm: upiId
                    ? `paytmmp://cash?aid=${upiId}&amount=${amount}`
                    : 'paytm://',
                  upi: upiId
                    ? `upi://pay?pa=${upiId}&pn=${payeeName}&am=${amount}&cu=INR&tn=${note}`
                    : '',
                };

                const url = urls[app];
                if (!url) {
                  Alert.alert('UPI Not Set', 'The gym has not set a UPI ID yet. Please pay in person or contact the owner.');
                  return;
                }
                Linking.canOpenURL(url).then((can) => {
                  if (can) {
                    Linking.openURL(url);
                  } else {
                    // Fallback: open Play/App Store or generic UPI
                    const fallbacks: Record<string, string> = {
                      gpay: 'https://play.google.com/store/apps/details?id=com.google.android.apps.nbu.paisa.user',
                      phonepe: 'https://play.google.com/store/apps/details?id=com.phonepe.app',
                      paytm: 'https://play.google.com/store/apps/details?id=net.one97.paytm',
                      upi: urls.upi,
                    };
                    Linking.openURL(fallbacks[app] ?? '').catch(() => {
                      Alert.alert('Cannot Open', 'Could not open the payment app. Please pay manually.');
                    });
                  }
                });
              };

              const handlePayNow = () => {
                Alert.alert(
                  `Pay ₹${r.amount}`,
                  gym?.upiId
                    ? `Pay via UPI to ${gym.upiId}\n(${gym.name})`
                    : 'Choose a payment app (you\'ll enter the UPI ID manually)',
                  [
                    { text: '📱 Google Pay', onPress: () => openPaymentApp('gpay') },
                    { text: '💜 PhonePe', onPress: () => openPaymentApp('phonepe') },
                    { text: '🔵 Paytm', onPress: () => openPaymentApp('paytm') },
                    { text: '🏦 Any UPI App', onPress: () => openPaymentApp('upi') },
                    { text: 'Cancel', style: 'cancel' },
                  ]
                );
              };

              return (
                <View key={r.id} style={[styles.listItem, { flexDirection: 'column', alignItems: 'stretch', gap: 0 }, isOverdue ? { borderColor: C.danger + '60' } : {}]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={[styles.listAvatar, { backgroundColor: statusColor + '20' }]}>
                      <FontAwesome name="money" size={14} color={statusColor} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.listTitle, { fontSize: 18 }]}>₹{r.amount}</Text>
                        {isOverdue && <Badge label="OVERDUE" color={C.danger} />}
                      </View>
                      <Text style={styles.listSubtitle}>
                        {r.dueDate ? `Due ${new Date(r.dueDate).toLocaleDateString()}` : 'No due date'}
                      </Text>
                      {r.notes ? <Text style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{r.notes}</Text> : null}
                      <Text style={{ fontSize: 10, color: C.textSecondary, marginTop: 2 }}>
                        Sent {new Date(r.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <Badge label={r.status} color={statusColor} />
                  </View>

                  {/* Pay Now button for pending requests */}
                  {isPending && (
                    <TouchableOpacity
                      onPress={handlePayNow}
                      style={{
                        marginTop: 12, paddingVertical: 12, borderRadius: 12,
                        backgroundColor: C.success, alignItems: 'center',
                        flexDirection: 'row', justifyContent: 'center', gap: 8,
                      }}>
                      <FontAwesome name="send" size={13} color="white" />
                      <Text style={{ color: 'white', fontWeight: '800', fontSize: 14 }}>Pay Now · ₹{r.amount}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/* ═══════════════════════════════════════════════════════
   ROOT
═══════════════════════════════════════════════════════ */
export default function GymScreen() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role === 'owner') return <OwnerView />;
  if (user.role === 'trainer') return <TrainerView />;
  return <MemberView />;
}

/* ═══════════════════════════════════════════════════════
   STYLES
═══════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bgPrimary },
  scrollContent: { padding: 20, paddingBottom: 120 },
  pageTitle: { color: C.textPrimary, fontSize: 26, fontWeight: '800', marginBottom: 4 },
  pageSubtitle: { color: C.textSecondary, fontSize: 13, marginBottom: 24 },

  tabBar: {
    flexDirection: 'row', backgroundColor: C.card,
    borderBottomWidth: 1, borderBottomColor: C.border,
    paddingTop: Platform.OS === 'ios' ? 0 : 4,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabItemActive: { borderBottomColor: C.accent },
  tabLabel: { fontSize: 10, color: C.textSecondary, fontWeight: '700', textTransform: 'uppercase', marginTop: 3 },
  tabLabelActive: { color: C.accent },

  card: { backgroundColor: C.card, borderRadius: 20, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: C.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  statCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  titleText: { color: C.textPrimary, fontSize: 20, fontWeight: '900' },
  subtitleText: { color: C.textSecondary, fontSize: 13, marginTop: 2 },
  sectionLabel: { color: C.textSecondary, fontSize: 11, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border + '40' },
  infoLabel: { color: C.textSecondary, fontSize: 14 },
  infoValue: { color: C.textPrimary, fontWeight: '700', fontSize: 14, maxWidth: '60%', textAlign: 'right' },

  input: { backgroundColor: C.inputBg, borderRadius: 14, padding: 14, color: C.textPrimary, borderWidth: 1, borderColor: C.border, marginBottom: 12, fontSize: 15 },
  primaryButton: { backgroundColor: C.accent, borderRadius: 16, padding: 16, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  primaryButtonText: { color: 'white', fontWeight: '900', fontSize: 16 },

  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  badgeText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },

  listItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.card, padding: 14, borderRadius: 16,
    marginBottom: 10, borderWidth: 1, borderColor: C.border, gap: 12,
  },
  listAvatar: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.cardAlt, alignItems: 'center', justifyContent: 'center' },
  listTitle: { color: C.textPrimary, fontWeight: '700', fontSize: 15 },
  listSubtitle: { color: C.textSecondary, fontSize: 12, marginTop: 2 },

  paymentRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.card, padding: 14, borderRadius: 16,
    marginBottom: 10, borderWidth: 1, borderColor: C.border, gap: 12,
  },

  tabSectionTitle: { color: C.textPrimary, fontSize: 18, fontWeight: '800' },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.accent, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, gap: 6 },
  addBtnText: { color: 'white', fontWeight: '700', fontSize: 13 },

  heroCard: { backgroundColor: C.accent, borderRadius: 24, padding: 30, alignItems: 'center', marginBottom: 20 },
  heroIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  heroTitle: { color: 'white', fontSize: 22, fontWeight: '900' },
  heroSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 13, textAlign: 'center', marginTop: 6 },

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  pill: { backgroundColor: C.cardAlt, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  pillText: { color: C.accent, fontSize: 12, fontWeight: '700' },

  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: C.border },
  modalTitle: { fontSize: 20, fontWeight: '900', color: C.textPrimary },
  closeBtn: { width: 40, height: 40, backgroundColor: C.card, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },

  errorBox: { backgroundColor: C.dangerBg, borderRadius: 12, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: C.danger },
  errorText: { color: C.danger, fontWeight: '600' },

  emptyState: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20 },
  emptyTitle: { color: C.textPrimary, fontSize: 20, fontWeight: '900', marginTop: 20 },
  emptySubtitle: { color: C.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  emptyCard: { backgroundColor: C.card, borderRadius: 16, padding: 40, alignItems: 'center', borderWidth: 1, borderColor: C.border },

  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.inputBg, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: C.border },
  searchResult: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, padding: 14, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: C.border, gap: 12 },

  memberChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: C.card, marginRight: 8, borderWidth: 1, borderColor: C.border },
  memberChipActive: { backgroundColor: C.accent, borderColor: C.accent },
  methodChip: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: C.card, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  methodChipActive: { backgroundColor: C.accent, borderColor: C.accent },
  iconBtn: { padding: 10, backgroundColor: C.cardAlt, borderRadius: 12 },

  memberActionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, backgroundColor: C.cardAlt, borderRadius: 10,
    paddingVertical: 8, borderWidth: 1, borderColor: C.border,
  },
  memberActionBtnText: {
    fontSize: 11, fontWeight: '700',
  },
});
