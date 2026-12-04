import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { findConflicts, findFreeSlot } from '../reminders/conflicts.js';
import { getNextOutages } from '../reminders/nextOutage.js';
import { getOutageMessage } from '../reminders/messages.js';
import { t } from '../i18n/strings.js';
import { colors } from '../theme/colors.js';
import { ActionButton, AppTabIcon, Card, Field, Heading, Page, UtilityMascot } from './components.js';
import { showNotice } from '../utils/feedback.js';

function localDateTime(date) {
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatCountdown(minutes) {
  const value = Math.max(0, Math.floor(minutes));
  const hours = Math.floor(value / 60);
  const remainingMinutes = value % 60;
  if (!hours) return `${remainingMinutes} ${remainingMinutes === 1 ? 'minute' : 'minutes'}`;
  const hourText = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  return remainingMinutes ? `${hourText} ${remainingMinutes} ${remainingMinutes === 1 ? 'minute' : 'minutes'}` : hourText;
}

export default function DashboardScreen({ schedules, tasks, providerUpdates = [], profile, navigation, onCorrection }) {
  const [now, setNow] = useState(new Date());
  const [selected, setSelected] = useState(null);
  const [actualStart, setActualStart] = useState('');
  const [actualEnd, setActualEnd] = useState('');
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(timer); }, []);
  const outages = useMemo(() => getNextOutages(schedules, now), [schedules, now]);
  const conflicts = (tasks || []).flatMap((task) => findConflicts(task, schedules).map((conflict) => ({ task, conflict })));
  async function saveCorrection() {
    if (!selected || !actualStart || !actualEnd) return showNotice(t('Add actual times'), t('Enter when the outage actually started and ended.'));
    try {
      await onCorrection({ scheduleId: selected.scheduleId, date: localDateTime(selected.start).slice(0, 10), scheduledStart: localDateTime(selected.start), actualStart, actualEnd });
      setSelected(null);
      showNotice(t('Saved'), t('Thanks for helping improve your schedule.'));
    } catch (error) { showNotice(t('Could not save'), error.message); }
  }
  const next = outages.filter((item) => !item.isActive).sort((a, b) => a.start - b.start)[0];
  return <Page>
    <Heading subtitle={profile?.area ? `Your area: ${profile.area}` : 'Your home supply times and daily plan.'}>Today at home</Heading>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}><ActionButton title="Add supply times" onPress={() => navigation.navigate('ScheduleEntry')} /></View>
      <View style={{ flex: 1 }}><ActionButton secondary title="My routine" onPress={() => navigation.navigate('Routine')} /></View>
    </View>
    <View style={{ gap: 10 }}>
      <Heading subtitle="Your next electricity, gas, and water timings.">Supply updates</Heading>
      {providerUpdates.filter((item) => item.status === 'scheduled' && item.date >= localDateTime(now).slice(0, 10)).map((item) => (
        <Card key={`official-${item.id}`} style={{ backgroundColor: colors[`${item.utility}Soft`], borderColor: colors[`${item.utility}Soft`] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><UtilityMascot utility={item.utility} size={50} /><View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700' }}>Official {item.utility} update</Text>
            <Text style={{ color: colors.muted }}>{item.companyName} · {item.area}</Text>
            <Text style={{ color: colors.ink, fontWeight: '600' }}>{item.date} · {item.start}–{item.end}</Text>
          </View></View>
          {item.message ? <Text style={{ color: colors.ink, lineHeight: 21 }}>{item.message}</Text> : null}
        </Card>
      ))}
      {!outages.length ? <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
        <UtilityMascot utility="electricity" size={76} />
        <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>Add your usual supply times</Text>
        <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>We’ll show the next outage here and remind you before it starts.</Text>
        <ActionButton title="Add my supply times" onPress={() => navigation.navigate('ScheduleEntry')} />
      </Card> : outages.map((outage) => {
        const message = getOutageMessage(outage.utility, profile?.settings?.language || 'en');
        const utilityName = t(outage.utility[0].toUpperCase() + outage.utility.slice(1));
        return <Card key={`${outage.utility}-${outage.scheduleId}`} style={{ backgroundColor: colors[`${outage.utility}Soft`], borderColor: colors[`${outage.utility}Soft`] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <UtilityMascot utility={outage.utility} size={62} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ color: colors.muted, fontWeight: '700' }}>{utilityName}</Text>
              <Text style={{ color: colors.ink, fontSize: 19, fontWeight: '700' }}>{outage.isActive ? 'Supply is off now' : `${formatCountdown(outage.minutesUntilStart)} until off`}</Text>
              <Text style={{ color: colors.muted }}>{localDateTime(outage.start).slice(11)} – {localDateTime(outage.end).slice(11)}</Text>
            </View>
          </View>
          <Text style={{ color: colors.ink, lineHeight: 21 }}>{message.body}</Text>
          <ActionButton secondary title="Was the timing different?" onPress={() => {
            setSelected(outage);
            const date = localDateTime(outage.start).slice(0, 10);
            setActualStart(`${date}T${new Date().toTimeString().slice(0, 5)}`);
            setActualEnd(`${date}T${new Date().toTimeString().slice(0, 5)}`);
          }} />
        </Card>;
      })}
    </View>
    <Card style={{ backgroundColor: '#F0F5E9' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}><Text style={{ color: colors.ink, fontSize: 21, fontWeight: '700' }}>My routine</Text><Text style={{ color: colors.muted }}>Cooking, laundry, and other daily activities</Text></View>
        <AppTabIcon name="routine" color={colors.accent} size={28} />
      </View>
      {tasks.length ? tasks.slice(0, 2).map((task) => <Text key={task.id} style={{ color: colors.ink, fontSize: 16 }}>•  {task.name} · {task.durationMinutes} min</Text>) : <Text style={{ color: colors.muted, lineHeight: 21 }}>Add activities you do each day. The planner can help fit them around outages.</Text>}
      <ActionButton title={tasks.length ? 'View or add activities' : 'Add my daily activities'} onPress={() => navigation.navigate('Routine')} />
    </Card>
    <Card><Heading subtitle="Utility providers can request verified access to post official changes for their service area.">For utility companies</Heading><ActionButton secondary title="Company dashboard / request access" onPress={() => navigation.getParent()?.navigate('ProviderAccess')} /></Card>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}><ActionButton secondary title="Weekly timings" onPress={() => navigation.getParent()?.navigate('Timeline')} /></View>
      <View style={{ flex: 1 }}><ActionButton secondary title="Insights" onPress={() => navigation.getParent()?.navigate('Insights')} /></View>
    </View>
    {next && next.minutesUntilStart <= 60 ? <Card style={{ backgroundColor: '#F7EECF' }}><Text style={{ fontWeight: '700', color: colors.ink }}>Before the next outage</Text><Text style={{ color: colors.ink }}>{getOutageMessage(next.utility, profile?.settings?.language || 'en').body}</Text></Card> : null}
    {conflicts.length ? <Card style={{ borderColor: colors.danger }}><Text style={{ color: colors.danger, fontWeight: '700' }}>{t('Task conflicts')}</Text>{conflicts.map(({ task, conflict }) => {
      const free = findFreeSlot(task, schedules, new Date(task.plannedAt));
      return <Text key={`${task.id}-${conflict.scheduleId}`} style={{ color: colors.ink }}>{task.name} {t('overlaps')} {t(conflict.utility[0].toUpperCase() + conflict.utility.slice(1))}. {free ? `${t('Try')}: ${localDateTime(free).replace('T', ' ')}` : t('No free time in the next 7 days.')}</Text>;
    })}</Card> : null}
    <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
      <View style={{ flex: 1, backgroundColor: '#0007', justifyContent: 'center', padding: 20 }}><Card>
        <Heading>{t('Record actual outage')}</Heading><Text style={{ color: colors.muted }}>{t('Scheduled start')}: {selected ? localDateTime(selected.start) : ''}</Text>
        <Field label={t('Actual start (YYYY-MM-DDTHH:mm)')} value={actualStart} onChangeText={setActualStart} />
        <Field label={t('Actual end (YYYY-MM-DDTHH:mm)')} value={actualEnd} onChangeText={setActualEnd} />
        <ActionButton title={t('Save')} onPress={saveCorrection} /><ActionButton secondary title={t('Cancel')} onPress={() => setSelected(null)} />
      </Card></View>
    </Modal>
  </Page>;
}
