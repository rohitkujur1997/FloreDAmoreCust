import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { createReadCache } from './cache-store';
export const readCache = createReadCache(AsyncStorage);
export const useCacheVersion = () => useSyncExternalStore(readCache.subscribe, readCache.version, readCache.version);
