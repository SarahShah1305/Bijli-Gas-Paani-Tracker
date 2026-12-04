import React, { useState } from 'react';
import { Alert } from 'react-native';
import { firebaseReady, signInUser, registerUser } from '../data/firebase.js';
import { t } from '../i18n/strings.js';
import { ActionButton, Field, Heading, Page, Card } from './components.js';

export default function LoginScreen({ onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!email.includes('@') || password.length < 6) return Alert.alert(t('Check your details'), t('Enter an email and a password of at least 6 characters.'));
    setBusy(true);
    try {
      const user = creating ? await registerUser(email, password) : await signInUser(email, password);
      onSignedIn(user);
    } catch (error) { Alert.alert(t('Could not sign in'), error.message); }
    finally { setBusy(false); }
  }
  return <Page><Heading subtitle={t('Plan around local utility outages')}>{t('Bijli Gas Pani')}</Heading>
    <Card><Field label={t('Email')} value={email} onChangeText={setEmail} keyboardType="email-address" placeholder={t('you@example.com')} />
      <Field label={t('Password')} value={password} onChangeText={setPassword} secureTextEntry placeholder={t('At least 6 characters')} />
      <ActionButton title={busy ? t('Loading') : t(creating ? 'Create account' : 'Sign in')} onPress={submit} disabled={busy} />
      <ActionButton secondary title={t(creating ? 'I already have an account' : 'Create account')} onPress={() => setCreating(!creating)} />
      {!firebaseReady && <Heading subtitle={t('Before Firebase is configured, this is a local demo account.')}>{t('Demo mode')}</Heading>}
    </Card>
  </Page>;
}
