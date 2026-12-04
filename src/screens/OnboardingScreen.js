import React, { useState } from 'react';
import { Text } from 'react-native';
import * as Location from 'expo-location';
import { t } from '../i18n/strings.js';
import { ActionButton, Card, Field, Heading, Page } from './components.js';

export default function OnboardingScreen({ profile, onSave }) {
  const [area, setArea] = useState(profile?.area || '');
  const [language, setLanguage] = useState(profile?.settings?.language || 'en');
  const [location, setLocation] = useState(profile?.location || null);
  const [locationMode, setLocationMode] = useState('gps');
  const [locationBusy, setLocationBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function useCurrentLocation() {
    setLocationBusy(true);
    setErrorMessage('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') throw new Error('Location permission was not allowed. You can enter your area yourself instead.');
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      let label = '';
      if (Location.reverseGeocodeAsync) {
        try {
          const [address] = await Location.reverseGeocodeAsync({ latitude: position.coords.latitude, longitude: position.coords.longitude });
          if (address) {
            label = [address.name, address.district, address.subregion, address.city, address.region]
              .filter((part, index, parts) => part && parts.indexOf(part) === index)
              .slice(0, 3)
              .join(', ');
          }
        } catch { /* The coordinates can still be saved; the user can type the area label. */ }
      }
      setLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy ?? null,
        label,
      });
      if (label) setArea(label);
      setLocationMode('gps');
    } catch (error) {
      setErrorMessage(error?.message || 'Could not get your location. Please enter your area manually.');
    } finally {
      setLocationBusy(false);
    }
  }

  function chooseManualLocation() {
    setLocation(null);
    setLocationMode('manual');
    setArea('');
    setErrorMessage('');
  }

  async function save() {
    if (locationMode === 'gps' && !location) {
      setErrorMessage('Use your current location, or choose “Enter my area myself” to continue without GPS.');
      return;
    }
    if (!area.trim()) {
      setErrorMessage(t('Enter your neighbourhood or town.'));
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      await onSave({
        area: area.trim(),
        location: location ? { ...location, label: area.trim() } : null,
        settings: { language },
      });
    } catch (error) {
      setErrorMessage(error?.message || 'Could not save your area. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return <Page><Heading subtitle={t('Schedules can differ from one neighbourhood to another.')}>{t('Welcome')}</Heading>
    <Card>
      <Text style={{ color: '#263248', fontSize: 17, fontWeight: '700' }}>Choose your location</Text>
      <Text style={{ color: '#667386', lineHeight: 24 }}>Use your phone location once, or type your area. We save it to your profile so the app can show the right local updates.</Text>
      <ActionButton title={locationBusy ? 'Finding your location…' : 'Use my current location'} onPress={useCurrentLocation} disabled={locationBusy || busy} />
      <ActionButton title="Enter my area myself" secondary onPress={chooseManualLocation} disabled={locationBusy || busy} />
      {locationMode === 'gps' && location ? <Text style={{ color: '#28704F', backgroundColor: '#E8F5EB', borderRadius: 12, padding: 12, lineHeight: 22 }}>Location found. Check the area below before continuing.</Text> : null}
      {locationMode === 'gps' && !location ? <Text style={{ color: '#667386', lineHeight: 22 }}>Your browser may ask to allow location. You can switch to typing your area at any time.</Text> : null}
      {locationMode === 'manual' ? <Text style={{ color: '#667386', lineHeight: 22 }}>Type the neighbourhood name your local utility provider uses. No GPS coordinates will be saved.</Text> : null}
      <Field label={t('Area or neighbourhood')} value={area} onChangeText={setArea} placeholder={t('For example, Gulshan-e-Iqbal')} />
      {location ? <Text style={{ color: '#667386', fontSize: 13, lineHeight: 20 }}>GPS location is saved only when you choose this option. This is a one time lookup; the app does not track you continuously.</Text> : null}
      <ActionButton title={`${t('Language')}: ${t(language === 'ur' ? 'Urdu' : 'English')}`} secondary onPress={() => setLanguage(language === 'en' ? 'ur' : 'en')} />
      {errorMessage ? <Text accessibilityRole="alert" style={{ color: '#A32626', backgroundColor: '#FFF1F0', borderRadius: 12, padding: 12, lineHeight: 21 }}>{errorMessage}</Text> : null}
      <ActionButton title={t(busy ? 'Loading' : 'Continue')} onPress={save} disabled={busy || locationBusy} />
    </Card></Page>;
}
