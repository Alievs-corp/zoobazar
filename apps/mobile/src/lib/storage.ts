import { createMMKV } from 'react-native-mmkv';

export interface KeyValueStore {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): void;
  getAllKeys(): readonly string[];
}

export const deviceStore: KeyValueStore = createMMKV({ id: 'zoobazar' });
