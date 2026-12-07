import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

interface VoiceRecorderNativeModule {
  startRecording: () => Promise<string>;
  stopRecording: () => Promise<string>;
}

const nativeRecorder: VoiceRecorderNativeModule | undefined =
  NativeModules.VoiceRecorder;

export function isVoiceRecordingSupported(): boolean {
  return Platform.OS === 'android' && Boolean(nativeRecorder?.startRecording);
}

export async function ensureMicPermission(lang: 'fr' | 'en'): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    {
      title: lang === 'fr' ? 'Autorisation Microphone' : 'Microphone Permission',
      message:
        lang === 'fr'
          ? 'MboaAuto a besoin du microphone pour enregistrer le constat vocal.'
          : 'MboaAuto needs microphone access to record the voice inspection.',
      buttonPositive: lang === 'fr' ? 'Autoriser' : 'Allow',
      buttonNegative: lang === 'fr' ? 'Annuler' : 'Cancel',
    },
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

export async function startVoiceRecording(): Promise<string> {
  if (!nativeRecorder?.startRecording) {
    throw new Error('Enregistrement vocal natif non disponible sur cet appareil.');
  }
  return nativeRecorder.startRecording();
}

export async function stopVoiceRecording(): Promise<string> {
  if (!nativeRecorder?.stopRecording) {
    throw new Error('Enregistrement vocal natif non disponible sur cet appareil.');
  }
  return nativeRecorder.stopRecording();
}
