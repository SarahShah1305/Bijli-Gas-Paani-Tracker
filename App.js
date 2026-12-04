import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Keyboard, PanResponder, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { onAuthStateChanged } from 'firebase/auth';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { auth, signOutUser } from './src/data/firebase.js';
import { getProfile, saveProfile } from './src/data/profileRepo.js';
import { listSchedules, subscribeSchedules } from './src/data/schedulesRepo.js';
import { listTasks, subscribeTasks } from './src/data/tasksRepo.js';
import { addCorrection, listCorrections } from './src/data/correctionsRepo.js';
import { subscribeProviderUpdatesForArea } from './src/data/providerRepo.js';
import { scheduleAllReminders } from './src/reminders/scheduler.js';
import { t } from './src/i18n/strings.js';
import { colors } from './src/theme/colors.js';
import { AppTabIcon } from './src/screens/components.js';
import LoginScreen from './src/screens/LoginScreen.js';
import OnboardingScreen from './src/screens/OnboardingScreen.js';
import ScheduleEntryScreen from './src/screens/ScheduleEntryScreen.js';
import DashboardScreen from './src/screens/DashboardScreen.js';
import TimelineScreen from './src/screens/TimelineScreen.js';
import ChatScreen from './src/screens/ChatScreen.js';
import SettingsScreen from './src/screens/SettingsScreen.js';
import RoutineScreen from './src/screens/RoutineScreen.js';
import { InsightsScreen } from './src/screens/InsightsScreen.js';
import ProviderScreen from './src/screens/ProviderScreen.js';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const SESSION_KEY = 'bgpt:session';

function SwipeTabScreen({ navigation, children }) {
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const responder = React.useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, gesture) => !keyboardVisible
      && Math.abs(gesture.dx) > 45
      && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.4,
    onPanResponderRelease: (_, gesture) => {
      if (Math.abs(gesture.dx) < 70) return;
      const state = navigation.getState();
      const index = state.routes.findIndex((route) => route.key === state.routes[state.index]?.key);
      const next = Math.max(0, Math.min(state.routes.length - 1, index + (gesture.dx < 0 ? 1 : -1)));
      if (next !== index) navigation.navigate(state.routes[next].name);
    },
  }), [keyboardVisible, navigation]);
  return <View style={{ flex: 1 }} {...responder.panHandlers}>{children}</View>;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
});

function MainTabs({ user, schedules, tasks, providerUpdates, profile, onProfileSaved, onSignOut, onCorrection, onChanged }) {
  const language = profile?.settings?.language || 'en';
  const labels = language === 'ur'
    ? { home: 'گھر', routine: 'میرا معمول', planner: 'منصوبہ', settings: 'ترتیبات' }
    : { home: 'Home', routine: 'My routine', planner: 'Planner', settings: 'Settings' };
  const tabStyle = { headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.ink, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 12, fontWeight: '600' }, tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: colors.border, height: 68, paddingTop: 6, paddingBottom: 7 } };
  return <Tab.Navigator screenOptions={tabStyle}>
    <Tab.Screen name="Home" options={{ title: labels.home, tabBarIcon: ({ color }) => <AppTabIcon name="home" color={color} /> }}>{(props) => <SwipeTabScreen navigation={props.navigation}><DashboardScreen {...props} uid={user.uid} schedules={schedules} tasks={tasks} providerUpdates={providerUpdates} profile={profile} onCorrection={onCorrection} /></SwipeTabScreen>}</Tab.Screen>
    <Tab.Screen name="Routine" options={{ title: labels.routine, tabBarIcon: ({ color }) => <AppTabIcon name="routine" color={color} /> }}>{(props) => <SwipeTabScreen navigation={props.navigation}><RoutineScreen uid={user.uid} tasks={tasks} onChanged={onChanged} /></SwipeTabScreen>}</Tab.Screen>
    <Tab.Screen name="Planner" options={{ title: labels.planner, tabBarIcon: ({ color }) => <AppTabIcon name="planner" color={color} /> }}>{(props) => <SwipeTabScreen navigation={props.navigation}><ChatScreen uid={user.uid} schedules={schedules} tasks={tasks} profile={profile} onChanged={onChanged} /></SwipeTabScreen>}</Tab.Screen>
    <Tab.Screen name="Settings" options={{ title: labels.settings, tabBarIcon: ({ color }) => <AppTabIcon name="settings" color={color} /> }}>{(props) => <SwipeTabScreen navigation={props.navigation}><SettingsScreen uid={user.uid} profile={profile} onProfileSaved={onProfileSaved} onSignOut={onSignOut} onChanged={onChanged} /></SwipeTabScreen>}</Tab.Screen>
  </Tab.Navigator>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [providerSnapshot, setProviderSnapshot] = useState({ uid: null, area: null, rows: [] });
  const providerUpdates = providerSnapshot.uid === user?.uid && providerSnapshot.area === profile?.area
    ? providerSnapshot.rows
    : [];

  useEffect(() => {
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (nextUser) => { setUser(nextUser); setSessionReady(true); });
      return unsubscribe;
    }
    AsyncStorage.getItem(SESSION_KEY).then((value) => {
      if (value) setUser(JSON.parse(value));
    }).catch(() => {}).finally(() => setSessionReady(true));
  }, []);

  useEffect(() => {
    if (!user?.uid) return undefined;
    let active = true;
    getProfile(user.uid).then((value) => { if (active) setProfile(value); });
    const stopSchedules = subscribeSchedules(user.uid, (rows) => {
      if (!active) return;
      setSchedules(rows);
      scheduleAllReminders(rows, profile?.settings || {}).catch((error) => console.warn('Reminder sync failed:', error.message));
    });
    const stopTasks = subscribeTasks(user.uid, (rows) => { if (active) setTasks(rows); });
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        Promise.all([listSchedules(user.uid), listTasks(user.uid), listCorrections(user.uid), getProfile(user.uid)]).then(([nextSchedules, nextTasks, , nextProfile]) => {
          if (active) { setSchedules(nextSchedules); setTasks(nextTasks); setProfile(nextProfile); }
        });
      }
    });
    return () => { active = false; stopSchedules(); stopTasks(); foreground.remove(); };
  }, [user?.uid, profile?.settings]);

  useEffect(() => {
    if (!user?.uid || !profile?.area) return undefined;
    const uid = user.uid;
    const area = profile.area;
    return subscribeProviderUpdatesForArea(area, (rows) => setProviderSnapshot({ uid, area, rows }));
  }, [user?.uid, profile?.area]);

  async function onSignedIn(nextUser) {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ uid: nextUser.uid, email: nextUser.email || '' }));
    setUser(nextUser);
  }
  async function onSignOut() {
    await signOutUser();
    await AsyncStorage.removeItem(SESSION_KEY);
    setProfile(null);
    setSchedules([]);
    setTasks([]);
    setUser(null);
  }
  async function handleProfileSave(next) {
    const value = await saveProfile(user.uid, next);
    setProfile(value);
  }
  async function handleCorrection(correction) {
    return addCorrection(user.uid, { ...correction, id: `${Date.now()}` });
  }
  async function refreshData() {
    if (!user?.uid) return;
    const [nextSchedules, nextTasks] = await Promise.all([listSchedules(user.uid), listTasks(user.uid)]);
    setSchedules(nextSchedules);
    setTasks(nextTasks);
  }

  if (!sessionReady || (user && !profile)) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}><ActivityIndicator color={colors.ink} /><StatusBar style="dark" /></View>;
  return <NavigationContainer>
    <StatusBar style="dark" />
    {!user ? <Stack.Navigator screenOptions={{ headerShown: false }}><Stack.Screen name="Login">{() => <LoginScreen onSignedIn={onSignedIn} />}</Stack.Screen></Stack.Navigator>
      : !profile?.area ? <Stack.Navigator><Stack.Screen name="Welcome" options={{ title: t('Welcome') }}>{() => <OnboardingScreen profile={profile} onSave={handleProfileSave} />}</Stack.Screen></Stack.Navigator>
        : <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.ink }}><Stack.Screen name="Home" options={{ headerShown: false }}>{() => <MainTabs user={user} schedules={schedules} tasks={tasks} providerUpdates={providerUpdates} profile={profile} onProfileSaved={setProfile} onSignOut={onSignOut} onCorrection={handleCorrection} onChanged={refreshData} />}</Stack.Screen><Stack.Screen name="ScheduleEntry" initialParams={{ uid: user.uid }} options={{ title: t('Schedule') }}>{(props) => <ScheduleEntryScreen {...props} uid={user.uid} onChanged={refreshData} />}</Stack.Screen><Stack.Screen name="Timeline" options={{ title: t('Timeline', profile?.settings?.language || 'en') }}>{(props) => <TimelineScreen {...props} schedules={schedules} />}</Stack.Screen><Stack.Screen name="Insights" options={{ title: t('Insights', profile?.settings?.language || 'en') }}>{() => <InsightsScreen schedules={schedules} />}</Stack.Screen><Stack.Screen name="ProviderAccess" options={{ title: 'Utility company' }}>{() => <ProviderScreen uid={user.uid} profile={profile} />}</Stack.Screen></Stack.Navigator>}
  </NavigationContainer>;
}
