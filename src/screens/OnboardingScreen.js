import React, { useState } from 'react';
import { Alert } from 'react-native';
import { t } from '../i18n/strings.js';
import { ActionButton, Card, Field, Heading, Page } from './components.js';

export default function OnboardingScreen({ profile, onSave }) {
  const [area, setArea] = useState(profile?.area || '');
  const [language, setLanguage] = useState(profile?.settings?.language || 'en');
  async function save() {
    if (!area.trim()) return Alert.alert(t('Area needed'), t('Enter your neighbourhood or town.'));
    await onSave({ area: area.trim(), settings: { language } });
  }
  return <Page><Heading subtitle={t('Schedules can differ from one neighbourhood to another.')}>{t('Welcome')}</Heading>
    <Card><Field label={t('Area or neighbourhood')} value={area} onChangeText={setArea} placeholder={t('For example, Gulshan-e-Iqbal')} />
      <ActionButton title={`${t('Language')}: ${t(language === 'ur' ? 'Urdu' : 'English')}`} secondary onPress={() => setLanguage(language === 'en' ? 'ur' : 'en')} />
      <ActionButton title={t('Continue')} onPress={save} />
    </Card></Page>;
}
