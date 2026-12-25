import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ImageSource } from 'expo-image';
import { Alert, Platform } from 'react-native';

import { generateId } from '@/utils/storage';

export interface SampleHighlightPhoto {
  uri: string;
  label: string;
  source: ImageSource;
}

export const SAMPLE_HIGHLIGHT_PHOTOS: SampleHighlightPhoto[] = [
  {
    uri: 'sample://birthday',
    label: 'Birthday',
    source: require('@/assets/images/samples/birthday.jpg'),
  },
  {
    uri: 'sample://anniversary',
    label: 'Anniversary',
    source: require('@/assets/images/samples/anniversary.jpg'),
  },
  {
    uri: 'sample://graduation',
    label: 'Graduation',
    source: require('@/assets/images/samples/graduation.jpg'),
  },
  {
    uri: 'sample://gathering',
    label: 'Gathering',
    source: require('@/assets/images/samples/gathering.jpg'),
  },
];

const SAMPLE_SOURCE_MAP: Record<string, ImageSource> = Object.fromEntries(
  SAMPLE_HIGHLIGHT_PHOTOS.map((item) => [item.uri, item.source])
);

export function resolveImageSource(uri: string): ImageSource {
  return SAMPLE_SOURCE_MAP[uri] ?? { uri };
}

const PHOTOS_DIR = `${FileSystem.documentDirectory ?? ''}family-tree-photos/`;

/**
 * Downscales a data URL or blob URI on Web so images persist cleanly inside localStorage
 * without blowing past the ~5MB quota.
 */
async function compressWebImageToDataUrl(
  uri: string,
  maxDimension: number,
  quality = 0.72
): Promise<string> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return uri;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(uri);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl || uri);
      } catch {
        resolve(uri);
      }
    };
    img.onerror = () => resolve(uri);
    img.src = uri;
  });
}

async function persistPickedAsset(
  asset: ImagePicker.ImagePickerAsset,
  maxWebDimension: number
): Promise<string> {
  if (Platform.OS === 'web') {
    const sourceUri = asset.base64
      ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
      : asset.uri;
    return compressWebImageToDataUrl(sourceUri, maxWebDimension, 0.72);
  }

  // On iOS/Android, copy out of the temporary ImagePicker cache into documentDirectory
  if (!FileSystem.documentDirectory) {
    return asset.uri;
  }

  try {
    const dirInfo = await FileSystem.getInfoAsync(PHOTOS_DIR);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(PHOTOS_DIR, { intermediates: true });
    }
    const extMatch = asset.uri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const destUri = `${PHOTOS_DIR}${generateId('img')}.${ext}`;
    await FileSystem.copyAsync({ from: asset.uri, to: destUri });
    return destUri;
  } catch (err) {
    console.warn('Failed to copy image to permanent storage, falling back to asset URI:', err);
    return asset.uri;
  }
}

export async function pickImagesFromDevice(options?: {
  allowsMultiple?: boolean;
  aspect?: [number, number];
  maxWebDimension?: number;
}): Promise<string[]> {
  const allowsMultiple = options?.allowsMultiple ?? false;
  const maxWebDimension = options?.maxWebDimension ?? 960;

  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Permission Needed',
        'Please allow photo library access in your device settings to select images.'
      );
      return [];
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: allowsMultiple,
    allowsEditing: !allowsMultiple,
    aspect: options?.aspect,
    quality: 0.78,
    base64: Platform.OS === 'web',
    selectionLimit: allowsMultiple ? 6 : 1,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return [];
  }

  const persisted = await Promise.all(
    result.assets.map((asset) => persistPickedAsset(asset, maxWebDimension))
  );
  return persisted.filter(Boolean);
}

export function isValidImageInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    Boolean(SAMPLE_SOURCE_MAP[trimmed]) ||
    /^https?:\/\/.+/i.test(trimmed) ||
    /^data:image\/.+;base64,.+/i.test(trimmed) ||
    /^file:\/\/.+/i.test(trimmed) ||
    /^content:\/\/.+/i.test(trimmed)
  );
}
