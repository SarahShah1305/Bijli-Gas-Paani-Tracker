import React, { useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { addSchedule } from '../data/schedulesRepo.js';
import { parseScheduleText } from '../agent/parser.js';
import { confirmPlannerSchedule, sendPlannerMessage } from '../agent/tools.js';
import { t } from '../i18n/strings.js';
import { colors } from '../theme/colors.js';
import { ActionButton, Card, Field, Heading, Page } from './components.js';
import { confirmNotice, showNotice } from '../utils/feedback.js';

export default function ChatScreen({ uid, schedules, tasks, profile, onChanged }) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState([]);
  const [busy, setBusy] = useState(false);
  const starters = ['Help me plan my day', 'Fit cooking around my gas outage', 'Add a usual activity to my routine'];

  async function parseTypedSchedule() {
    if (!input.trim()) return;
    setBusy(true);
    try {
      const result = await parseScheduleText(input);
      setPending((current) => [...current, ...result.schedules]);
      if (!result.schedules.length) showNotice(t('No complete schedule found'), t('Include the utility, days, and start and end times.'));
      else showNotice(t('Review before saving'), t('Check each parsed schedule below and confirm it before it is added.'));
    } catch (error) { showNotice(t('Could not parse schedule'), error.message); }
    finally { setBusy(false); }
  }

  async function sendMessage() {
    if (!input.trim()) return;
    const userText = input.trim();
    setInput('');
    setMessages((current) => [...current, { role: 'user', text: userText }]);
    setBusy(true);
    try {
      const result = await sendPlannerMessage({ message: userText, uid, schedules, tasks, settings: profile?.settings, now: new Date() });
      setMessages((current) => [...current, { role: 'assistant', text: result.text }]);
      const proposals = result.actions.filter((action) => action.result?.requiresConfirmation).map((action) => action.result.schedule);
      if (proposals.length) setPending((current) => [...current, ...proposals]);
      if (result.actions.some((action) => action.name === 'create_task' && action.result?.saved)) onChanged?.();
    } catch (error) {
      setMessages((current) => [...current, { role: 'assistant', text: error.message }]);
    } finally { setBusy(false); }
  }

  async function confirmSchedule(index) {
    const schedule = pending[index];
    const summary = `${t(schedule.utility[0].toUpperCase() + schedule.utility.slice(1))} · ${schedule.days.map((day) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day]).join(', ')} · ${schedule.start}–${schedule.end}`;
    if (!await confirmNotice(t('Add this schedule?'), summary, { confirmText: t('Confirm and save') })) return;
    try { await (schedule.id ? addSchedule(uid, schedule) : confirmPlannerSchedule(uid, schedule)); }
    catch (error) { showNotice(t('Could not save'), error.message); return; }
    setPending((current) => current.filter((_, itemIndex) => itemIndex !== index));
    onChanged?.();
  }

  return <Page keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled">
    <Heading subtitle="Tell the planner what you need to do. It will use your saved supply times and activities.">Plan my day</Heading>
    <Card>{messages.length ? messages.map((message, index) => <View key={`${message.role}-${index}`} style={{ alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '92%', backgroundColor: message.role === 'user' ? '#E7F0FF' : '#F3F4F6', padding: 12, borderRadius: 12 }}><Text style={{ color: colors.ink }}>{message.text}</Text></View>) : <View style={{ gap: 8 }}><Text style={{ color: colors.muted, lineHeight: 22 }}>Try one of these, or write your own:</Text>{starters.map((starter) => <Pressable key={starter} onPress={() => setInput(starter)} style={{ backgroundColor: colors.secondarySoft, borderRadius: 14, padding: 12 }}><Text style={{ color: colors.primary, fontWeight: '600' }}>{starter}</Text></Pressable>)}</View>}
      <Field label={t('Message')} value={input} onChangeText={setInput} placeholder={t('Example: water is off Monday from 2 to 4 PM')} multiline returnKeyType="done" blurOnSubmit onSubmitEditing={() => Keyboard.dismiss()} />
      <ActionButton title={busy ? t('Loading') : t('Send to planner')} onPress={sendMessage} disabled={busy} />
      <ActionButton secondary title={t('Parse schedule for review')} onPress={parseTypedSchedule} disabled={busy} />
    </Card>
    {pending.map((schedule, index) => <Card key={`${schedule.utility}-${schedule.start}-${index}`} style={{ borderColor: colors[schedule.utility] }}>
      <Text style={{ fontWeight: '700', color: colors.ink }}>{t('Review schedule before saving')}</Text>
      <Text>{t(schedule.utility[0].toUpperCase() + schedule.utility.slice(1))} · {schedule.days.map((day) => t(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day])).join(', ')} · {schedule.start}–{schedule.end}</Text>
      <ActionButton title={t('Confirm and save')} onPress={() => confirmSchedule(index)} />
      <Pressable onPress={() => setPending((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Text style={{ color: colors.muted, textAlign: 'center' }}>{t('Discard')}</Text></Pressable>
    </Card>)}
  </Page>;
}
