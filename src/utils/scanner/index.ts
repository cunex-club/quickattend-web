import type {
  BarcodeFormat,
  BrowserMultiFormatReader,
  IScannerControls,
} from "@zxing/browser";

type ZXingDecodeError = {
  name?: string;
  message?: string;
  getKind?: () => string;
};

type ZXingDecodePayload = {
  text: string;
  format?: string;
};

type ZXingScannerConfig = {
  delayBetweenScanAttempts?: number;
  delayBetweenScanSuccess?: number;
};

type ZXingScannerStartOptions = ZXingScannerConfig & {
  videoElement: HTMLVideoElement | string;
  deviceId?: string;
  formats?: BarcodeFormat[];
  onDecode: (payload: ZXingDecodePayload) => void;
  onError?: (error: ZXingDecodeError) => void;
};

const SCAN_LOOP_ERRORS = new Set([
  "NotFoundException",
  "ChecksumException",
  "FormatException",
]);

const isScanLoopError = (error: ZXingDecodeError): boolean => {
  // error.name comes from the (possibly minified) exception class name and
  // isn't reliable in production builds — getKind() returns the class's
  // static `kind` string, which survives minification.
  const kind = error.getKind?.() ?? error.name;

  if (!kind) {
    return false;
  }

  return SCAN_LOOP_ERRORS.has(kind);
};

export class ZXingScanner {
  private reader: BrowserMultiFormatReader | null = null;
  private controls: IScannerControls | null = null;
  private generation = 0;

  async start({
    videoElement,
    deviceId,
    formats,
    onDecode,
    onError,
    delayBetweenScanAttempts,
    delayBetweenScanSuccess,
  }: ZXingScannerStartOptions): Promise<void> {
    if (typeof window === "undefined") {
      throw new Error("ZXing scanner can only run in the browser.");
    }

    if (this.controls) {
      this.stop();
    }
    const generation = ++this.generation;
    const isCancelled = () => generation !== this.generation;

    const { BrowserMultiFormatReader } = await import("@zxing/browser");
    if (isCancelled()) {
      return;
    }

    const reader = new BrowserMultiFormatReader(undefined, {
      delayBetweenScanAttempts,
      delayBetweenScanSuccess,
    });

    if (formats?.length) {
      reader.possibleFormats = formats;
    }

    const controls = await reader.decodeFromVideoDevice(
      deviceId,
      videoElement,
      (result, error, loopControls) => {
        if (isCancelled()) {
          loopControls.stop();
          return;
        }

        if (result) {
          onDecode({
            text: result.getText(),
            format: result.getBarcodeFormat().toString(),
          });
          return;
        }

        if (!error || isScanLoopError(error)) {
          return;
        }

        onError?.({
          name: error.name,
          message: error.message,
        });

        loopControls.stop();
      },
    );

    if (isCancelled()) {
      controls.stop();
      return;
    }

    this.reader = reader;
    this.controls = controls;
  }

  stop(): void {
    this.generation += 1;
    this.controls?.stop();
    this.controls = null;
    this.reader = null;
  }

  get isScanning(): boolean {
    return this.controls !== null;
  }

  static async listVideoInputDevices(): Promise<MediaDeviceInfo[]> {
    const { BrowserMultiFormatReader } = await import("@zxing/browser");

    return BrowserMultiFormatReader.listVideoInputDevices();
  }
}

export const createZXingScanner = () => new ZXingScanner();

export type {
  BarcodeFormat,
  ZXingDecodePayload,
  ZXingScannerConfig,
  ZXingScannerStartOptions,
};
