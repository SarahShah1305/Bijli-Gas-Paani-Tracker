import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { colors } from '../theme/colors.js';
import { toTwelveHourTime, toTwentyFourHourTime } from '../utils/timeOfDay.js';

export default function TimeOfDayField({ label, value, onChange, accessibilityLabel = label }) {
  const [parts, setParts] = useState(() => toTwelveHourTime(value));
  useEffect(() => {
    if (value) setParts(toTwelveHourTime(value));
  }, [value]);

  function update(nextParts) {
    setParts(nextParts);
    const time = toTwentyFourHourTime(nextParts.hour, nextParts.minute, nextParts.period);
    onChange(time);
  }

  const periodButton = (period) => {
    const selected = parts.period === period;
    return <Pressable key={period} accessibilityRole="radio" accessibilityLabel={`${accessibilityLabel} ${period}`} accessibilityState={{ selected }} onPress={() => update({ ...parts, period })} style={{ minWidth: 56, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: selected ? colors.primary : colors.secondarySoft }}>
      <Text style={{ color: selected ? '#FFFFFF' : colors.ink, fontWeight: '700' }}>{period}</Text>
    </Pressable>;
  };

  return <View style={{ gap: 8 }}>
    <Text style={{ color: colors.ink, fontWeight: '600' }}>{label}</Text>
    <View accessibilityLabel={`${accessibilityLabel}, ${parts.hour}:${parts.minute} ${parts.period}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <TextInput accessibilityLabel={`${accessibilityLabel} hour`} value={parts.hour} onChangeText={(hour) => update({ ...parts, hour: hour.replace(/\D/g, '').slice(-2) })} keyboardType="number-pad" maxLength={2} placeholder="09" style={inputStyle} />
      <Text style={{ color: colors.ink, fontSize: 22, fontWeight: '700' }}>:</Text>
      <TextInput accessibilityLabel={`${accessibilityLabel} minutes`} value={parts.minute} onChangeText={(minute) => update({ ...parts, minute: minute.replace(/\D/g, '').slice(-2) })} keyboardType="number-pad" maxLength={2} placeholder="00" style={inputStyle} />
      <View style={{ flexDirection: 'row', gap: 6, marginLeft: 'auto' }}>{['AM', 'PM'].map(periodButton)}</View>
    </View>
    <Text style={{ color: colors.muted, fontSize: 13 }}>Enter the hour and minutes, then choose AM or PM.</Text>
  </View>;
}

const inputStyle = { width: 58, minHeight: 48, textAlign: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF', color: colors.ink, borderRadius: 12, fontSize: 18, fontWeight: '600' };
