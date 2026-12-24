import * as FileSystem from 'expo-file-system';
import { Alert, Linking, Platform, Share } from 'react-native';

import { AppDatabase } from '@/types/family';

const WEB_STORAGE_KEY = '@family_tree_app_db_v2';
const NATIVE_DB_FILE = `${FileSystem.documentDirectory ?? ''}family-tree-db-v2.json`;

export function generateId(prefix = 'id'): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

export async function loadDatabase(): Promise<AppDatabase | null> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.localStorage) {
        return null;
      }
      const raw = window.localStorage.getItem(WEB_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AppDatabase;
    }

    if (!FileSystem.documentDirectory) return null;
    const info = await FileSystem.getInfoAsync(NATIVE_DB_FILE);
    if (!info.exists) return null;

    const raw = await FileSystem.readAsStringAsync(NATIVE_DB_FILE);
    if (!raw) return null;
    return JSON.parse(raw) as AppDatabase;
  } catch (error) {
    console.warn('Failed to load family database:', error);
    return null;
  }
}

export async function saveDatabase(db: AppDatabase): Promise<void> {
  try {
    const serialized = JSON.stringify(db);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(WEB_STORAGE_KEY, serialized);
      }
      return;
    }

    if (!FileSystem.documentDirectory) return;
    await FileSystem.writeAsStringAsync(NATIVE_DB_FILE, serialized);
  } catch (error) {
    console.warn('Failed to save family database:', error);
  }
}

export async function copyTextValue(label: string, value: string): Promise<boolean> {
  const trimmed = value.trim();
  if (!trimmed) return false;

  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(trimmed);
      return true;
    }
  } catch {
    // Fall through to legacy/native share fallback
  }

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = trimmed;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (ok) return true;
    } catch {
      // Ignore
    }
  }

  try {
    await Share.share({
      title: label,
      message: trimmed,
    });
    return true;
  } catch {
    return false;
  }
}

export async function openExternalUrl(url: string): Promise<void> {
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Cannot open link', `Your device could not open: ${url}`);
    }
  } catch {
    Alert.alert('Cannot open link', `Unable to open: ${url}`);
  }
}
