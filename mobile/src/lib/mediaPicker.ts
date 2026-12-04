import {
  launchCamera,
  launchImageLibrary,
  type Asset,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import { appAlert } from '../providers/AlertProvider';
import type { Lang } from '../types';

export interface PickedPhoto {
  uri: string;
  type: string;
  name: string;
  fileSize?: number;
}

const MAX_MEDIA_FILE_BYTES = 12 * 1024 * 1024; // Matches server 12M upload_max_filesize

function normalizeMimeType(rawType: string | undefined, fileName: string | undefined): string {
  const lower = (rawType || '').toLowerCase().trim();
  if (lower === 'image/jpg') return 'image/jpeg';
  if (lower) return lower;

  const ext = (fileName || '').split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'mp4':
    case 'm4v':
      return 'video/mp4';
    case 'mov':
      return 'video/quicktime';
    case 'webm':
      return 'video/webm';
    default:
      return 'image/jpeg';
  }
}

function normalizeFileName(rawName: string | undefined, mimeType: string, idx: number): string {
  const isVideo = mimeType.startsWith('video/');
  const defaultExt = isVideo ? 'mp4' : 'jpg';
  const cleaned = (rawName || '').replace(/[^a-zA-Z0-9._-]/g, '_');
  if (cleaned && cleaned.includes('.')) {
    return cleaned;
  }
  return isVideo
    ? `video_${Date.now()}_${idx}.${defaultExt}`
    : `photo_${Date.now()}_${idx}.${defaultExt}`;
}

function mapAssets(res: ImagePickerResponse, lang: Lang): PickedPhoto[] {
  if (res.didCancel || res.errorCode || !res.assets?.length) {
    return [];
  }

  const valid: PickedPhoto[] = [];
  let oversizedCount = 0;

  res.assets
    .filter((a): a is Asset & { uri: string } => Boolean(a.uri))
    .forEach((a, idx) => {
      if (typeof a.fileSize === 'number' && a.fileSize > MAX_MEDIA_FILE_BYTES) {
        oversizedCount += 1;
        return;
      }
      const mimeType = normalizeMimeType(a.type, a.fileName);
      valid.push({
        uri: a.uri,
        type: mimeType,
        name: normalizeFileName(a.fileName, mimeType, idx),
        fileSize: a.fileSize,
      });
    });

  if (oversizedCount > 0) {
    appAlert(
      lang === 'fr' ? 'Fichier trop volumineux' : 'File too large',
      lang === 'fr'
        ? `${oversizedCount} média(s) dépassent la limite de 12 Mo et n’ont pas été ajoutés.`
        : `${oversizedCount} media file(s) exceed the 12 MB limit and were skipped.`,
      undefined,
      { variant: 'warning' },
    );
  }

  return valid;
}

/**
 * Prompts the user to pick one or more photos (and optionally videos) from the camera or gallery.
 */
export function pickPhotos(options: {
  lang: Lang;
  selectionLimit?: number;
  allowVideo?: boolean;
}): Promise<PickedPhoto[]> {
  const { lang, selectionLimit = 1, allowVideo = false } = options;

  return new Promise((resolve) => {
    const pickerOpts = {
      mediaType: allowVideo ? ('mixed' as const) : ('photo' as const),
      quality: 0.8 as const,
      maxWidth: 1600,
      maxHeight: 1600,
    };

    const runLibrary = async () => {
      try {
        const res = await launchImageLibrary({
          ...pickerOpts,
          selectionLimit,
        });
        if (res.errorMessage) {
          appAlert(lang === 'fr' ? 'Erreur' : 'Error', res.errorMessage);
        }
        resolve(mapAssets(res, lang));
      } catch {
        resolve([]);
      }
    };

    const runCamera = async () => {
      try {
        const res = await launchCamera(pickerOpts);
        if (res.errorMessage) {
          appAlert(lang === 'fr' ? 'Erreur' : 'Error', res.errorMessage);
        }
        resolve(mapAssets(res, lang));
      } catch {
        resolve([]);
      }
    };

    appAlert(
      allowVideo
        ? lang === 'fr'
          ? 'Ajouter des photos ou vidéos'
          : 'Add photos or videos'
        : lang === 'fr'
          ? 'Ajouter une photo'
          : 'Add a photo',
      lang === 'fr' ? 'Choisissez la source' : 'Choose source',
      [
        { text: lang === 'fr' ? 'Galerie' : 'Gallery', onPress: () => { runLibrary(); } },
        { text: lang === 'fr' ? 'Appareil photo' : 'Camera', onPress: () => { runCamera(); } },
        { text: lang === 'fr' ? 'Annuler' : 'Cancel', style: 'cancel', onPress: () => resolve([]) },
      ],
      { cancelable: true, onDismiss: () => resolve([]), variant: 'media' },
    );
  });
}

/**
 * Appends a picked photo to a React Native FormData instance.
 */
export function appendPhotoToFormData(
  fd: FormData,
  fieldName: string,
  photo: PickedPhoto,
): void {
  fd.append(fieldName, {
    uri: photo.uri,
    type: photo.type || 'image/jpeg',
    name: photo.name || `photo_${Date.now()}.jpg`,
  } as unknown as Blob);
}
