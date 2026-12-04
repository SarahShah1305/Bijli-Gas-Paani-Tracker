import React, { useState } from 'react';
import { Text } from 'react-native';
import { t } from '../i18n/strings.js';
import { ActionButton, Card, Field, Heading, Page } from './components.js';

export default function OnboardingScreen({ profile, onSave }) {
  const [area, setArea] = useState(profile?.area || '');
  const [language, setLanguage] = useState(profile?.settings?.language || 'en');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  async function save() {
    if (!area.trim()) {
      setErrorMessage(t('Enter your neighbourhood or town.'));
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      await onSave({ area: area.trim(), settings: { language } });
    } catch (error) {
      setErrorMessage(error?.message || 'Could not save your area. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return <Page><Heading subtitle={t('Schedules can differ from one neighbourhood to another.')}>{t('Welcome')}</Heading>
    <Card><Field label={t('Area or neighbourhood')} value={area} onChangeText={setArea} placeholder={t('For example, Gulshan-e-Iqbal')} />
      <ActionButton title={`${t('Language')}: ${t(language === 'ur' ? 'Urdu' : 'English')}`} secondary onPress={() => setLanguage(language === 'en' ? 'ur' : 'en')} />
      {errorMessage ? <Text accessibilityRole="alert" style={{ color: '#A32626', backgroundColor: '#FFF1F0', borderRadius: 12, padding: 12, lineHeight: 21 }}>{errorMessage}</Text> : null}
      <ActionButton title={t(busy ? 'Loading' : 'Continue')} onPress={save} disabled={busy} />
    </Card></Page>;
}
