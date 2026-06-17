/**
 * Tipos relacionados a captura de audio.
 */

/** Categorias de fonte de audio suportadas pela aplicacao. */
export type AudioSourceKind = "microphone" | "input-device" | "system-loopback";

/** Representa um dispositivo/fonte de audio selecionavel pelo usuario. */
export interface AudioDevice {
  /** Identificador unico (deviceId do MediaDevices ou id nativo). */
  id: string;
  /** Rotulo amigavel exibido na UI. */
  label: string;
  kind: AudioSourceKind;
  /** Indica se a fonte requer suporte nativo ainda nao disponivel (v2). */
  available: boolean;
}

/** Estado da captura de audio. */
export type AudioCaptureState = "idle" | "starting" | "capturing" | "error";

/**
 * Bloco de audio PCM mono (Float32, -1..1) entregue continuamente pela captura.
 * O `CaptionPipeline` acumula esses blocos ate formar um segmento de fala.
 */
export interface PcmChunk {
  samples: Float32Array;
  sampleRate: number;
  /** Timestamp (ms) de quando o bloco foi capturado. */
  timestamp: number;
}

/** Callbacks aceitos por uma fonte de audio. */
export interface AudioCallbacks {
  /** Recebe blocos PCM continuos. */
  onPcm?: (chunk: PcmChunk) => void;
  /** Recebe o nivel de volume normalizado (0..1) para o medidor. */
  onVolume?: (level: number) => void;
  /** Notifica erros de captura. */
  onError?: (error: Error) => void;
}

/**
 * Contrato comum para qualquer fonte de audio (microfone, dispositivo de
 * entrada ou loopback do sistema). Permite trocar a implementacao sem afetar
 * o pipeline (principio da inversao de dependencia - SOLID).
 */
export interface IAudioSource {
  readonly kind: AudioSourceKind;
  listDevices(): Promise<AudioDevice[]>;
  start(deviceId: string | undefined, callbacks: AudioCallbacks): Promise<void>;
  stop(): Promise<void>;
  isActive(): boolean;
}
