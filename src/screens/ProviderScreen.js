import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors } from '../theme/colors.js';
import {
  createProviderUpdate, getProviderAccess, getProviderApplication,
  setProviderUpdateStatus, submitProviderApplication, subscribeProviderCompanyUpdates,
} from '../data/providerRepo.js';
import { ActionButton, Card, Field, Heading, Page, UtilityMascot } from './components.js';
import { showNotice } from '../utils/feedback.js';
import TimeOfDayField from '../components/TimeOfDayField.js';

const utilities = ['electricity', 'gas', 'water'];
const label = (value) => value[0].toUpperCase() + value.slice(1);

export default function ProviderScreen({ uid, profile }) {
  const [access, setAccess] = useState(null);
  const [application, setApplication] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [requestedUtility, setRequestedUtility] = useState('electricity');
  const [requestedArea, setRequestedArea] = useState(profile?.area || '');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('11:00');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function reload() {
    setLoading(true); setError('');
    try {
      const [approved, submitted] = await Promise.all([getProviderAccess(uid), getProviderApplication(uid)]);
      setAccess(approved?.approved ? approved : null);
      setApplication(submitted);
    } catch (e) { setError(e.message || 'Could not load company access.'); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    let active = true;
    Promise.all([getProviderAccess(uid), getProviderApplication(uid)])
      .then(([approved, submitted]) => {
        if (!active) return;
        setAccess(approved?.approved ? approved : null);
        setApplication(submitted);
      })
      .catch((e) => { if (active) setError(e.message || 'Could not load company access.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [uid]);
  useEffect(() => {
    if (!access) return undefined;
    return subscribeProviderCompanyUpdates(uid, setUpdates);
  }, [uid, access?.approved]);

  async function apply() {
    if (!companyName.trim() || !registrationNumber.trim() || !contactPhone.trim() || !requestedArea.trim()) {
      return showNotice('Complete all fields', 'Add the company name, registration number, official phone, and service area.');
    }
    setSaving(true);
    try {
      await submitProviderApplication(uid, { companyName, registrationNumber, contactPhone, requestedUtility, requestedArea });
      setApplication({ status: 'pending', companyName: companyName.trim() });
      showNotice('Request sent', 'The project owner must review the company details before publishing is enabled.');
    } catch (e) { showNotice('Could not send request', e.message); }
    finally { setSaving(false); }
  }

  async function publish() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end)) {
      return showNotice('Check date and times', 'Use YYYY-MM-DD for the date and enter valid hours, minutes, and AM or PM.');
    }
    setSaving(true);
    try {
      await createProviderUpdate(uid, access, { date, start, end, message });
      setMessage('');
      showNotice('Update published', `People in ${access.area} can now see it.`);
    } catch (e) { showNotice('Could not publish', e.message); }
    finally { setSaving(false); }
  }

  async function cancelUpdate(id) {
    try { await setProviderUpdateStatus(id, 'cancelled'); }
    catch (e) { showNotice('Could not cancel update', e.message); }
  }

  if (loading) return <Page><Heading>Utility company access</Heading><Text style={{ color: colors.muted }}>Checking your account…</Text></Page>;
  if (error) return <Page><Heading subtitle="Company publishing access is not available yet.">Utility company access</Heading><Card><Text style={{ color: colors.ink }}>{error}</Text><ActionButton title="Try again" onPress={reload} /></Card></Page>;

  if (access) return <Page>
    <Heading subtitle="Official supply changes for your approved service area.">Company dashboard</Heading>
    <Card style={{ backgroundColor: colors[`${access.utility}Soft`] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><UtilityMascot utility={access.utility} size={58} /><View style={{ flex: 1 }}><Text style={{ color: colors.ink, fontSize: 19, fontWeight: '700' }}>{access.companyName}</Text><Text style={{ color: colors.muted }}>{label(access.utility)} · {access.area}</Text><Text style={{ color: colors.muted }}>Verified company account</Text></View></View>
    </Card>
    <Heading subtitle="This update will appear for people whose saved area matches your service area.">Post a supply update</Heading>
    <Card>
      <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-12-04" />
      <TimeOfDayField label="Supply off from" value={start} onChange={setStart} accessibilityLabel="Supply off from" />
      <TimeOfDayField label="Supply back at" value={end} onChange={setEnd} accessibilityLabel="Supply back at" />
      <Field label="Note for residents (optional)" value={message} onChangeText={setMessage} placeholder="Planned maintenance in your area" multiline />
      <ActionButton title={saving ? 'Publishing…' : 'Publish area update'} disabled={saving} onPress={publish} />
    </Card>
    <Heading subtitle="Only updates from your company are shown here.">Your updates</Heading>
    {!updates.length ? <Card><Text style={{ color: colors.muted }}>No company updates yet.</Text></Card> : updates.map((item) => <Card key={item.id}>
      <Text style={{ color: colors.ink, fontWeight: '700' }}>{item.date} · {item.start}–{item.end}</Text>
      <Text style={{ color: colors.muted }}>{item.status === 'cancelled' ? 'Cancelled' : 'Published'}{item.message ? ` · ${item.message}` : ''}</Text>
      {item.status !== 'cancelled' ? <ActionButton secondary title="Cancel this update" onPress={() => cancelUpdate(item.id)} /> : null}
    </Card>)}
  </Page>;

  if (application) return <Page><Heading subtitle="A project owner checks the company details before access is granted.">Company request received</Heading><Card><Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>{application.companyName || 'Your company'}</Text><Text style={{ color: colors.muted }}>Status: waiting for review</Text><Text style={{ color: colors.muted, lineHeight: 22 }}>A phone number by itself cannot verify a utility company. Publishing becomes available only after the project owner reviews your registration details and grants access.</Text><ActionButton secondary title="Check request status" onPress={reload} /></Card></Page>;

  return <Page>
    <Heading subtitle="Utility providers can request permission to post official outage changes for their service area.">For utility companies</Heading>
    <Card><Text style={{ color: colors.ink, lineHeight: 22 }}>Enter your company registration details and an official contact number. A project owner will verify the request before granting publishing access. No SMS verification is performed in this app.</Text></Card>
    <Card>
      <Field label="Company name" value={companyName} onChangeText={setCompanyName} placeholder="For example, your utility provider" />
      <Field label="Company registration number" value={registrationNumber} onChangeText={setRegistrationNumber} placeholder="Registration / licence number" />
      <Field label="Official company phone" value={contactPhone} onChangeText={setContactPhone} placeholder="Include country code" keyboardType="phone-pad" />
      <Text style={{ color: colors.ink, fontWeight: '700' }}>Which service do you provide?</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>{utilities.map((item) => <Pressable key={item} onPress={() => setRequestedUtility(item)} style={{ flex: 1, borderRadius: 14, padding: 8, alignItems: 'center', borderWidth: 2, borderColor: requestedUtility === item ? colors[item] : colors.border, backgroundColor: requestedUtility === item ? colors[`${item}Soft`] : '#FFFFFF' }}><UtilityMascot utility={item} size={42} /><Text style={{ color: colors.ink, fontWeight: '600' }}>{label(item)}</Text></Pressable>)}</View>
      <Field label="Exact service area" value={requestedArea} onChangeText={setRequestedArea} placeholder="Use the same area name residents select" />
      <Text style={{ color: colors.muted, lineHeight: 21 }}>Residents will see your update when their saved area exactly matches this service area.</Text>
      <ActionButton title={saving ? 'Sending…' : 'Send company request'} disabled={saving} onPress={apply} />
    </Card>
  </Page>;
}
