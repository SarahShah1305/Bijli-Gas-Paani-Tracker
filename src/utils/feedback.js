import { Alert, Platform } from 'react-native';

function message(title, body) {
  return [title, body].filter(Boolean).join('\n\n');
}

export function showNotice(title, body = '') {
  if (Platform.OS === 'web') {
    if (typeof globalThis.alert === 'function') globalThis.alert(message(title, body));
    return;
  }
  Alert.alert(title, body);
}

export function confirmNotice(title, body, { confirmText = 'OK', cancelText = 'Cancel', destructive = false } = {}) {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof globalThis.confirm === 'function'
      ? globalThis.confirm(message(title, body))
      : true);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    Alert.alert(title, body, [
      { text: cancelText, style: 'cancel', onPress: () => finish(false) },
      { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: () => finish(true) },
    ], { cancelable: true, onDismiss: () => finish(false) });
  });
}
