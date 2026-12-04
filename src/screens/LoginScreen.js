import React, { useState } from 'react';
import { Text } from 'react-native';
import { firebaseReady, signInUser, registerUser } from '../data/firebase.js';
import { t } from '../i18n/strings.js';
import { ActionButton, Field, Heading, Page, Card } from './components.js';

export default function LoginScreen({ onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  function readableAuthError(error) {
    switch (error?.code) {
      case 'auth/email-already-in-use': return 'This email already has an account. Choose Sign in instead.';
      case 'auth/invalid-email': return 'Enter a valid email address.';
      case 'auth/weak-password': return 'Choose a stronger password with at least 6 characters.';
      case 'auth/operation-not-allowed': return 'Email and password sign-in is disabled. In Firebase, open Authentication → Sign-in method and enable Email/Password.';
      case 'auth/unauthorized-domain': return 'Firebase has not allowed this website yet. In Firebase, open Authentication → Settings → Authorized domains and add bijli-gas-pani-tracker.vercel.app.';
      case 'auth/network-request-failed': return 'Could not reach Firebase. Check your internet connection and try again.';
      default: return error?.message || 'Please try again.';
    }
  }

  async function submit() {
    if (!email.includes('@') || password.length < 6) {
      setErrorMessage(t('Enter an email and a password of at least 6 characters.'));
      return;
    }
    setErrorMessage('');
    setBusy(true);
    try {
      const user = creating ? await registerUser(email, password) : await signInUser(email, password);
      onSignedIn(user);
    } catch (error) { setErrorMessage(readableAuthError(error)); }
    finally { setBusy(false); }
  }
  return <Page><Heading subtitle={t('Plan around local utility outages')}>{t('Bijli Gas Pani')}</Heading>
    <Card><Field label={t('Email')} value={email} onChangeText={setEmail} keyboardType="email-address" placeholder={t('you@example.com')} />
      <Field label={t('Password')} value={password} onChangeText={setPassword} secureTextEntry placeholder={t('At least 6 characters')} />
      <ActionButton title={busy ? t('Loading') : t(creating ? 'Create account' : 'Sign in')} onPress={submit} disabled={busy} />
      <ActionButton secondary title={t(creating ? 'I already have an account' : 'Create account')} onPress={() => { setCreating(!creating); setErrorMessage(''); }} />
      {errorMessage ? <Text accessibilityRole="alert" style={{ color: '#A32626', backgroundColor: '#FFF1F0', borderRadius: 12, padding: 12, lineHeight: 21 }}>{errorMessage}</Text> : null}
      {!firebaseReady && <Heading subtitle={t('Before Firebase is configured, this is a local demo account.')}>{t('Demo mode')}</Heading>}
    </Card>
  </Page>;
}
