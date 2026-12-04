import { Alert } from 'react-native';
import {
  launchCamera,
  launchImageLibrary,
  type Asset,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import type { Lang } from '../types';

export interface PickedPhoto {
  uri: string;
  type: string;
  name: string;
}

function mapAssets(res: ImagePickerResponse): PickedPhoto[] {
  if (res.didCancel || res.errorCode || !res.assets?.length) {
    return [];
  }
  return res.assets
    .filter((a): a is Asset & { uri: string } => Boolean(a.uri))
    .map((a, idx) => {
      const isVideo = Boolean(a.type?.startsWith('video/'));
      return {
        uri: a.uri,
        type: a.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
        name:
          a.fileName ||
          (isVideo ? `video_${Date.now()}_${idx}.mp4` : `photo_${Date.now()}_${idx}.jpg`),
      };
    });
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
          Alert.alert(lang === 'fr' ? 'Erreur' : 'Error', res.errorMessage);
        }
        resolve(mapAssets(res));
      } catch {
        resolve([]);
      }
    };

    const runCamera = async () => {
      try {
        const res = await launchCamera(pickerOpts);
        if (res.errorMessage) {
          Alert.alert(lang === 'fr' ? 'Erreur' : 'Error', res.errorMessage);
        }
        resolve(mapAssets(res));
      } catch {
        resolve([]);
      }
    };

    Alert.alert(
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
      { cancelable: true, onDismiss: () => resolve([]) },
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
    type: photo.type,
    name: photo.name,
  } as unknown as Blob);
}
