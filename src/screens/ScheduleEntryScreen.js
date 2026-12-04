import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { addSchedule, deleteSchedule, updateSchedule } from '../data/schedulesRepo.js';
import { t } from '../i18n/strings.js';
import { colors } from '../theme/colors.js';
import { ActionButton, Card, Field, Heading, Page, UtilityMascot } from './components.js';
import { confirmNotice, showNotice } from '../utils/feedback.js';

const utilities = ['electricity', 'gas', 'water'];
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ScheduleEntryScreen({ uid, route, navigation, onChanged }) {
  const existing = route?.params?.schedule;
  const [utility, setUtility] = useState(existing?.utility || 'electricity');
  const [days, setDays] = useState(existing?.days || [0, 1, 2, 3, 4, 5, 6]);
  const [start, setStart] = useState(existing?.start || '09:00');
  const [end, setEnd] = useState(existing?.end || '11:00');
  const [busy, setBusy] = useState(false);
  function toggleDay(day) { setDays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort()); }
  async function save() {
    if (!days.length || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end)) return showNotice(t('Check schedule'), t('Select at least one day and use HH:mm times.'));
    setBusy(true);
    try {
      const schedule = { utility, days, start, end };
      if (existing) await updateSchedule(uid, existing.id, schedule); else await addSchedule(uid, schedule);
      await onChanged?.();
      navigation.goBack();
    } catch (error) { showNotice(t('Could not save'), error.message); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!await confirmNotice(t('Delete this schedule?'), t('This also cancels its saved outage reminders.'), { confirmText: t('Delete'), destructive: true })) return;
    try {
      await deleteSchedule(uid, existing.id);
      await onChanged?.();
      navigation.goBack();
    } catch (error) { showNotice(t('Could not delete'), error.message); }
  }
  return <Page keyboardDismissMode="interactive"><Heading subtitle="Tell us when a supply is usually off. We’ll remind you before it starts.">{t(existing ? 'Edit outage' : 'Add outage times')}</Heading><Card>
    <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>1. Which supply is off?</Text>
    <View style={{ flexDirection: 'row', gap: 8 }}>{utilities.map((item) => <Pressable key={item} accessibilityRole="radio" accessibilityState={{ selected: utility === item }} onPress={() => setUtility(item)} style={{ flex: 1, padding: 10, borderRadius: 18, alignItems: 'center', gap: 7, borderWidth: 2, borderColor: utility === item ? colors[item] : colors.border, backgroundColor: utility === item ? colors[`${item}Soft`] : '#FFFFFF' }}><UtilityMascot utility={item} size={48} /><Text style={{ color: colors.ink, fontWeight: '600' }}>{t(item[0].toUpperCase() + item.slice(1))}</Text></Pressable>)}</View>
    <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>2. Which days?</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{weekdays.map((label, day) => <Pressable key={label} accessibilityRole="checkbox" accessibilityState={{ checked: days.includes(day) }} onPress={() => toggleDay(day)} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10, borderRadius: 14, backgroundColor: days.includes(day) ? colors.primary : colors.secondarySoft }}><Text style={{ color: days.includes(day) ? '#FFFFFF' : colors.ink, fontWeight: '600' }}>{t(label)}</Text></Pressable>)}</View>
    <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>3. What time does it start and end?</Text>
    <Field label={t('Outage starts (HH:mm)')} value={start} onChangeText={setStart} placeholder="09:00" keyboardType="numbers-and-punctuation" />
    <Field label={t('Outage ends (HH:mm)')} value={end} onChangeText={setEnd} placeholder="11:00" keyboardType="numbers-and-punctuation" />
    <Text style={{ color: colors.muted, lineHeight: 21 }}>Use 24-hour time, like 14:30 for 2:30 PM. If the end time is earlier than the start, it continues overnight.</Text>
    <ActionButton title={busy ? t('Loading') : existing ? 'Save changes' : 'Save outage times'} onPress={save} disabled={busy} />
    {existing ? <ActionButton title={t('Delete schedule')} secondary onPress={remove} /> : null}
  </Card></Page>;
}
