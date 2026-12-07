import { NativeModules, Platform } from 'react-native';

interface QrScannerNativeModule {
  scanQrCode: () => Promise<string>;
}

const nativeScanner: QrScannerNativeModule | undefined = NativeModules.QrScanner;

export function isQrScannerSupported(): boolean {
  return Platform.OS === 'android' && Boolean(nativeScanner?.scanQrCode);
}

export async function scanQrCode(): Promise<string> {
  if (!nativeScanner?.scanQrCode) {
    throw new Error('Scanner QR natif non disponible sur cet appareil.');
  }
  return nativeScanner.scanQrCode();
}

/**
 * Extracts a MboaAuto vehicle code from a scanned QR URL or raw code string.
 * Examples:
 *  - "https://mboaauto.cm/parc-auto/MA-1234" -> "MA-1234"
 *  - "mboaauto://parc-auto/MA-1234" -> "MA-1234"
 *  - "MA-1234" -> "MA-1234"
 */
export function extractVehicleCodeFromQr(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/parc-auto\/([^/?#]+)/i);
  if (urlMatch?.[1]) {
    try {
      return decodeURIComponent(urlMatch[1]).trim();
    } catch {
      return urlMatch[1].trim();
    }
  }

  // Fallback: direct code (no whitespace, reasonable length)
  if (!/\s/.test(trimmed) && trimmed.length >= 3 && trimmed.length <= 64) {
    return trimmed;
  }

  return null;
}
