import AsyncStorage from '@react-native-async-storage/async-storage';

// AsyncStorage is the durable offline cache; this remains usable before Firebase is configured.
export async function loadCache(key) {
  try {
    const value = await AsyncStorage.getItem(`bgpt:${key}`);
    return value === null ? null : JSON.parse(value);
  } catch (error) {
    console.warn('Could not read local cache:', error.message);
    return null;
  }
}

export async function saveCache(key, value) {
  try {
    await AsyncStorage.setItem(`bgpt:${key}`, JSON.stringify(value));
  } catch (error) {
    console.warn('Could not save local cache:', error.message);
  }
  return value;
}
