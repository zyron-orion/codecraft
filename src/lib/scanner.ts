import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

const FORMATS = [
  BarcodeFormat.QR_CODE,
  BarcodeFormat.DATA_MATRIX,
  BarcodeFormat.PDF_417,
  BarcodeFormat.AZTEC,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
];

const PRETTY: Record<string, string> = {
  QR_CODE: 'QR Code',
  DATA_MATRIX: 'Data Matrix',
  PDF_417: 'PDF417',
  AZTEC: 'Aztec',
  CODE_128: 'Code 128',
  CODE_39: 'Code 39',
  EAN_13: 'EAN-13',
  EAN_8: 'EAN-8',
  UPC_A: 'UPC-A',
  UPC_E: 'UPC-E',
  ITF: 'ITF',
  CODABAR: 'Codabar',
};

export interface ScanOutcome {
  ok: boolean;
  text?: string;
  format?: string;
  error?: string;
}

function makeReader(tryHarder: boolean) {
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, FORMATS);
  if (tryHarder) hints.set(DecodeHintType.TRY_HARDER, true);
  return new BrowserMultiFormatReader(hints, {
    delayBetweenScanAttempts: 150,
    delayBetweenScanSuccess: 1200,
  });
}

export function prettyFormat(format?: string): string {
  if (!format) return 'Unknown';
  return PRETTY[format] || format;
}

/** zxing returns a numeric enum; convert it to the readable format name. */
const NUMBERED_FORMATS: Record<number, string> = {
  0: 'AZTEC',
  1: 'CODABAR',
  2: 'CODE_39',
  3: 'CODE_93',
  4: 'CODE_128',
  5: 'DATA_MATRIX',
  6: 'EAN_8',
  7: 'EAN_13',
  8: 'ITF',
  9: 'MAXICODE',
  10: 'PDF_417',
  11: 'QR_CODE',
  12: 'RSS_14',
  13: 'RSS_EXPANDED',
  14: 'UPC_A',
  15: 'UPC_E',
  16: 'UPC_EAN_EXTENSION',
};

function nameOfFormat(format?: unknown): string {
  if (format === undefined || format === null) return 'Unknown';
  if (typeof format === 'string') return prettyFormat(format);
  const name = NUMBERED_FORMATS[format as number];
  return name ? prettyFormat(name) : 'Unknown';
}

export async function decodeImageFile(file: File, tryHarder = true): Promise<ScanOutcome> {
  const reader = makeReader(tryHarder);
  const url = URL.createObjectURL(file);
  try {
    const result = await reader.decodeFromImageUrl(url);
    return { ok: true, text: result.getText(), format: nameOfFormat(result.getBarcodeFormat()) };
  } catch {
    return { ok: false, error: 'not-found' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function listCameras(): Promise<MediaDeviceInfo[]> {
  try {
    const devices = await BrowserMultiFormatReader.listVideoInputDevices();
    return devices;
  } catch {
    return [];
  }
}

export interface CameraSession {
  stop: () => void;
}

export async function startCamera(
  video: HTMLVideoElement,
  deviceId: string | undefined,
  onResult: (outcome: ScanOutcome) => void,
  tryHarder = true,
): Promise<CameraSession> {
  const reader = makeReader(tryHarder);
  let stopped = false;
  let controls: IScannerControls | null = null;

  controls = await reader.decodeFromVideoDevice(deviceId || undefined, video, (result, error) => {
    if (stopped) return;
    if (result) {
      onResult({ ok: true, text: result.getText(), format: nameOfFormat(result.getBarcodeFormat()) });
    } else if (error && error.name !== 'NotFoundException') {
      // keep the stream alive; transient decode errors are expected
    }
  });

  return {
    stop: () => {
      stopped = true;
      try {
        controls?.stop();
      } catch {
        /* ignore */
      }
    },
  };
}
