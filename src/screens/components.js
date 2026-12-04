import React from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { colors } from '../theme/colors.js';
import { t } from '../i18n/strings.js';

export function Page({ children, scroll = true, keyboardDismissMode = 'none', keyboardShouldPersistTaps = 'always' }) {
  const content = <View style={{ padding: 20, gap: 20 }}>{children}</View>;
  return scroll
    ? <ScrollView keyboardDismissMode={keyboardDismissMode} keyboardShouldPersistTaps={keyboardShouldPersistTaps} style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 36 }}>{content}</ScrollView>
    : <View style={{ flex: 1, backgroundColor: colors.background }}>{content}</View>;
}

export function Heading({ children, subtitle }) {
  return <View style={{ gap: 10 }}><Text style={{ color: colors.ink, fontSize: 28, lineHeight: 36, fontWeight: '700' }}>{children}</Text>{subtitle ? <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 25 }}>{subtitle}</Text> : null}</View>;
}

export function Card({ children, style }) {
  return <View style={[{ backgroundColor: colors.surface, borderRadius: 22, padding: 18, gap: 16, borderWidth: 1, borderColor: colors.border }, style]}>{children}</View>;
}

export function UtilityMascot({ utility, size = 64 }) {
  const mascots = {
    electricity: require('../../assets/mascots/electricity.png'),
    gas: require('../../assets/mascots/gas.png'),
    water: require('../../assets/mascots/water.png'),
  };
  return <Image source={mascots[utility] || mascots.electricity} accessibilityLabel={t(utility[0].toUpperCase() + utility.slice(1))} style={{ width: size, height: size }} resizeMode="contain" />;
}

export function AppTabIcon({ name, color, size = 24 }) {
  const stroke = { position: 'absolute', backgroundColor: color, borderRadius: 3 };
  if (name === 'home') return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={[stroke, { width: size * 0.49, height: 3, top: size * 0.25, left: size * 0.07, transform: [{ rotate: '45deg' }] }]} />
    <View style={[stroke, { width: size * 0.49, height: 3, top: size * 0.25, right: size * 0.07, transform: [{ rotate: '-45deg' }] }]} />
    <View style={{ position: 'absolute', width: size * 0.58, height: size * 0.43, bottom: size * 0.12, borderWidth: 2.5, borderTopWidth: 0, borderColor: color, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
    <View style={{ position: 'absolute', width: size * 0.15, height: size * 0.23, bottom: size * 0.12, backgroundColor: color, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
  </View>;
  if (name === 'routine') return <View style={{ width: size, height: size, justifyContent: 'space-evenly', paddingVertical: 4 }}>
    {[0, 1, 2].map((row) => <View key={row} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color }} /><View style={{ height: 2.5, flex: 1, borderRadius: 2, backgroundColor: color }} /></View>)}
  </View>;
  if (name === 'planner') return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={[stroke, { width: 3, height: size * 0.72 }]} /><View style={[stroke, { width: size * 0.72, height: 3 }]} />
    <View style={{ width: size * 0.42, height: size * 0.42, backgroundColor: colors.background, borderRadius: 4, transform: [{ rotate: '45deg' }] }} />
    <View style={[stroke, { width: 3, height: size * 0.28, top: 0, right: 1 }]} />
  </View>;
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.58, height: size * 0.58, borderRadius: size, borderWidth: 2.5, borderColor: color, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: size * 0.18, height: size * 0.18, borderRadius: size, backgroundColor: color }} /></View>
    <View style={[stroke, { width: 4, height: size * 0.18, top: 0 }]} />
    <View style={[stroke, { width: 4, height: size * 0.18, bottom: 0 }]} />
    <View style={[stroke, { width: size * 0.18, height: 4, left: 0 }]} />
    <View style={[stroke, { width: size * 0.18, height: 4, right: 0 }]} />
  </View>;
}

export function ActionButton({ title, onPress, secondary = false, disabled = false, onLongPress }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} onLongPress={onLongPress} style={{ minHeight: 54, borderRadius: 17, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, backgroundColor: secondary ? colors.secondarySoft : colors.primary, opacity: disabled ? 0.55 : 1 }}>
    <Text style={{ color: secondary ? colors.ink : '#FFFFFF', fontWeight: '600' }}>{title}</Text>
  </Pressable>;
}

export function Field({ label, value, onChangeText, placeholder, keyboardType = 'default', multiline = false, secureTextEntry = false, returnKeyType, blurOnSubmit, onSubmitEditing }) {
  return <View style={{ gap: 9 }}><Text style={{ color: colors.ink, fontWeight: '600' }}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} keyboardType={keyboardType} multiline={multiline} secureTextEntry={secureTextEntry} returnKeyType={returnKeyType} blurOnSubmit={blurOnSubmit} onSubmitEditing={onSubmitEditing} autoCapitalize="none" style={{ backgroundColor: '#FFFFFF', borderColor: colors.border, borderWidth: 1, borderRadius: 13, padding: 13, minHeight: multiline ? 90 : 50, color: colors.ink, textAlignVertical: multiline ? 'top' : 'center' }} /></View>;
}

export function Label({ children, color = colors.ink, style }) {
  return <Text style={[{ color, fontSize: 15 }, style]}>{children}</Text>;
}
