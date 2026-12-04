import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors } from '../theme/colors.js';
import { t } from '../i18n/strings.js';
import { Card, Heading, Page } from './components.js';

const pad = (number) => String(number).padStart(2, '0');
const localTime = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export default function TimelineScreen({ schedules, navigation }) {
  const [mode, setMode] = useState('week');
  const days = useMemo(() => {
    const count = mode === 'day' ? 1 : 7;
    const values = [];
    for (let offset = 0; offset < count; offset += 1) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + offset);
      const items = (schedules || []).filter((schedule) => schedule.days?.includes(date.getDay())).map((schedule) => {
        const [sh, sm] = schedule.start.split(':').map(Number);
        const [eh, em] = schedule.end.split(':').map(Number);
        const start = new Date(date); start.setHours(sh, sm, 0, 0);
        const end = new Date(date); end.setHours(eh, em, 0, 0); if (end < start) end.setDate(end.getDate() + 1);
        return { ...schedule, startDate: start, endDate: end };
      }).sort((a, b) => a.startDate - b.startDate);
      values.push({ date, items });
    }
    return values;
  }, [mode, schedules]);
  return <Page><Heading>{t('Timeline')}</Heading>
    <View style={{ flexDirection: 'row', gap: 8 }}>{['day', 'week'].map((value) => <Pressable key={value} onPress={() => setMode(value)} style={{ padding: 10, borderRadius: 10, backgroundColor: mode === value ? colors.ink : '#EEF2F6' }}><Text style={{ color: mode === value ? '#FFF' : colors.ink }}>{t(value === 'day' ? 'Day' : 'Week')}</Text></Pressable>)}</View>
    <Card><Text style={{ color: colors.muted }}>{t('Tap a window to edit its schedule.')}</Text></Card>
    {days.map(({ date, items }) => <Card key={date.toISOString()}>
      <Text style={{ fontWeight: '700', color: colors.ink }}>{date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
      {!items.length ? <Text style={{ color: colors.muted }}>{t('No outages scheduled')}</Text> : items.map((item) => <Pressable key={item.id} onPress={() => navigation.navigate('ScheduleEntry', { schedule: item })} style={{ borderLeftWidth: 5, borderLeftColor: colors[item.utility], paddingLeft: 10, paddingVertical: 6 }}>
        <Text style={{ color: colors.ink, fontWeight: '600' }}>{t(item.utility[0].toUpperCase() + item.utility.slice(1))}</Text>
        <Text style={{ color: colors.muted }}>{localTime(item.startDate)} – {item.endDate.toDateString() !== item.startDate.toDateString() ? `${item.endDate.toLocaleDateString()} ` : ''}{localTime(item.endDate)}</Text>
      </Pressable>)}
    </Card>)}
  </Page>;
}
