import React, { useState } from 'react';
import { Alert, Keyboard, Pressable, Text, View } from 'react-native';
import { addTask, deleteTask } from '../data/tasksRepo.js';
import { colors } from '../theme/colors.js';
import { ActionButton, Card, Field, Heading, Page, UtilityMascot } from './components.js';

const utilities = ['electricity', 'gas', 'water'];
const labels = { electricity: 'Electricity', gas: 'Gas', water: 'Water' };

export default function RoutineScreen({ uid, tasks = [], onChanged }) {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('30');
  const [needs, setNeeds] = useState([]);
  const [saving, setSaving] = useState(false);

  function toggleNeed(utility) {
    setNeeds((current) => current.includes(utility) ? current.filter((item) => item !== utility) : [...current, utility]);
  }

  async function saveActivity() {
    const cleanName = name.trim();
    const minutes = Number(duration);
    if (!cleanName) return Alert.alert('Add an activity', 'For example, cooking lunch or doing laundry.');
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return Alert.alert('Check the time', 'Enter how many minutes this activity usually takes.');
    setSaving(true);
    try {
      await addTask(uid, { name: cleanName, durationMinutes: minutes, needs, plannedAt: null });
      setName('');
      setDuration('30');
      setNeeds([]);
      Keyboard.dismiss();
      await onChanged?.();
    } catch (error) {
      Alert.alert('Could not save activity', error.message);
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(task) {
    Alert.alert('Remove this activity?', task.name, [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try { await deleteTask(uid, task.id); await onChanged?.(); }
        catch (error) { Alert.alert('Could not remove activity', error.message); }
      } },
    ]);
  }

  return <Page keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled">
    <Heading subtitle="Save your usual activities here. The planner can help fit them around supply times.">My routine</Heading>
    <Card>
      <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '700' }}>Add an activity</Text>
      <Field label="What do you usually do?" value={name} onChangeText={setName} placeholder="e.g. Cook lunch" returnKeyType="done" blurOnSubmit onSubmitEditing={Keyboard.dismiss} />
      <Field label="How long does it take? (minutes)" value={duration} onChangeText={setDuration} keyboardType="number-pad" />
      <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '600' }}>Does it need any supply?</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {utilities.map((utility) => {
          const selected = needs.includes(utility);
          return <Pressable key={utility} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={() => toggleNeed(utility)} style={{ flex: 1, minHeight: 92, justifyContent: 'center', alignItems: 'center', gap: 5, borderWidth: 2, borderColor: selected ? colors[utility] : colors.border, backgroundColor: selected ? colors[`${utility}Soft`] : '#FFFFFF', borderRadius: 18, padding: 8 }}>
            <UtilityMascot utility={utility} size={42} />
            <Text style={{ color: colors.ink, fontWeight: '600', fontSize: 13 }}>{labels[utility]}</Text>
          </Pressable>;
        })}
      </View>
      <ActionButton title={saving ? 'Saving…' : 'Add to my routine'} onPress={saveActivity} disabled={saving} />
    </Card>

    <View style={{ gap: 10 }}>
      <Heading subtitle={tasks.length ? `${tasks.length} activities saved` : undefined}>My saved activities</Heading>
      {!tasks.length ? <Card><Text style={{ color: colors.muted, fontSize: 16, lineHeight: 23 }}>Your activities will appear here. Add cooking, laundry, or anything you want help planning.</Text></Card> : tasks.map((task) => (
        <Card key={task.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>{task.name}</Text>
            <Text style={{ color: colors.muted }}>{task.durationMinutes} minutes{task.needs?.length ? ` · needs ${task.needs.map((utility) => labels[utility] || utility).join(', ')}` : ''}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${task.name}`} onPress={() => confirmDelete(task)} style={{ padding: 12 }}><Text style={{ color: colors.danger, fontSize: 16, fontWeight: '700' }}>Remove</Text></Pressable>
        </Card>
      ))}
    </View>
  </Page>;
}
