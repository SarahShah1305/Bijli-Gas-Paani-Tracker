import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import mockSchedules from '../data/mockSchedules.js';
import { addSchedule, listSchedules, updateSchedule } from '../data/schedulesRepo.js';
import { saveProfile } from '../data/profileRepo.js';
import { scheduleTestReminder } from '../reminders/scheduler.js';
import { t } from '../i18n/strings.js';
import { colors } from '../theme/colors.js';
import { ActionButton, Card, Field, Heading, Page } from './components.js';
import { showNotice } from '../utils/feedback.js';

const utilities = ['electricity', 'gas', 'water'];

export default function SettingsScreen({ uid, profile, onProfileSaved, onSignOut, onChanged }) {
  const [leadMinutes, setLeadMinutes] = useState(String(profile?.settings?.leadMinutes ?? 60));
  const [enabledUtilities, setEnabledUtilities] = useState(profile?.settings?.enabledUtilities || utilities);
  const [language, setLanguage] = useState(profile?.settings?.language || 'en');
  const [showTest, setShowTest] = useState(false);
  function toggleUtility(utility) {
    setEnabledUtilities((current) => current.includes(utility) ? current.filter((item) => item !== utility) : [...current, utility]);
  }
  async function save() {
    const minutes = Number(leadMinutes);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) return showNotice(t('Check lead time'), t('Enter a whole number from 0 to 1440 minutes.'));
    try {
      const updated = await saveProfile(uid, { settings: { leadMinutes: minutes, enabledUtilities, language } });
      onProfileSaved(updated);
      showNotice(t('Saved'), t('Reminder settings have been updated.'));
    } catch (error) { showNotice(t('Could not save'), error.message); }
  }
  async function loadDemoData() {
    try {
      const current = await listSchedules(uid);
      for (const schedule of mockSchedules) {
        const found = current.find((item) => item.id === schedule.id);
        if (found) await updateSchedule(uid, schedule.id, schedule);
        else await addSchedule(uid, schedule);
      }
      await onChanged?.();
      showNotice(t('Demo schedules loaded'), t('Example windows are now in your schedule list.'));
    } catch (error) { showNotice(t('Could not load demo data'), error.message); }
  }
  async function testNotification() {
    try {
      const id = await scheduleTestReminder(language);
      showNotice(id ? t('Test reminder scheduled') : t('Notifications are disabled'), id ? t('The test notification is set for 10 seconds from now.') : t('Allow notifications in your phone settings, then try again.'));
    } catch (error) { showNotice(t('Could not schedule test'), error.message); }
  }

  return <Page><Heading subtitle={t('Choose when and which outage reminders you receive.')}>{t('Settings')}</Heading>
    <Card><Field label={t('Reminder lead time (minutes)')} value={leadMinutes} onChangeText={setLeadMinutes} keyboardType="number-pad" />
      <Text style={{ color: colors.ink, fontWeight: '600' }}>{t('Enabled utilities')}</Text>
      {utilities.map((utility) => {
        const checked = enabledUtilities.includes(utility);
        return <Pressable key={utility} accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => toggleUtility(utility)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 8 }}>
          <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: checked ? colors[utility] : colors.border, backgroundColor: checked ? colors[utility] : '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            {checked ? <View style={{ width: 8, height: 12, borderRightWidth: 2, borderBottomWidth: 2, borderColor: '#FFFFFF', transform: [{ rotate: '45deg' }], marginTop: -3 }} /> : null}
          </View>
          <Text style={{ color: colors.ink, fontSize: 16 }}>{t(utility[0].toUpperCase() + utility.slice(1))}</Text>
        </Pressable>;
      })}
      <ActionButton secondary title={`${t('Language')}: ${t(language === 'ur' ? 'Urdu' : 'English')}`} onPress={() => setLanguage(language === 'en' ? 'ur' : 'en')} />
      <ActionButton title={t('Save settings')} onPress={save} />
    </Card>
    <Card><Pressable onLongPress={() => setShowTest(true)}><Text style={{ color: colors.muted }}>{t('About this demo')} · {t('Long press to show local notification test')}</Text></Pressable>
      {showTest ? <ActionButton secondary title={t('Send test reminder in 10 seconds')} onPress={testNotification} /> : null}
      <ActionButton secondary title={t('Load demo data')} onPress={loadDemoData} />
      <ActionButton secondary title={t('Sign out')} onPress={onSignOut} />
    </Card>
  </Page>;
}
