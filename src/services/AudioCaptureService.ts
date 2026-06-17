/**
 * AudioCaptureService
 *
 * Fachada sobre as implementacoes de `IAudioSource`. Seleciona a fonte correta
 * conforme o tipo (microfone, dispositivo de entrada, loopback do sistema),
 * encaminha os callbacks de PCM/volume e expoe uma API estavel para os hooks.
 */
import type {
  AudioCallbacks,
  AudioDevice,
  AudioSourceKind,
  IAudioSource,
} from "@/types";
import { MicrophoneAudioSource } from "./audio/MicrophoneAudioSource";
import { SystemLoopbackSource } from "./audio/SystemLoopbackSource";
import { createLogger } from "@/utils/logger";

const log = createLogger("AudioCaptureService");

export class AudioCaptureService {
  private current: IAudioSource | null = null;

  /** Cria a fonte apropriada para o tipo informado. */
  private createSource(kind: AudioSourceKind): IAudioSource {
    switch (kind) {
      case "system-loopback":
        return new SystemLoopbackSource();
      case "input-device":
      case "microphone":
      default:
        return new MicrophoneAudioSource(kind);
    }
  }

  /** Lista os dispositivos disponiveis para um tipo de fonte. */
  async listDevices(kind: AudioSourceKind): Promise<AudioDevice[]> {
    const source = this.createSource(kind);
    return source.listDevices();
  }

  /** Lista todos os dispositivos de todos os tipos (para a UI de selecao). */
  async listAllDevices(): Promise<AudioDevice[]> {
    const mic = await this.createSource("microphone").listDevices();
    const loop = await this.createSource("system-loopback").listDevices();
    return [...mic, ...loop];
  }

  /** Inicia a captura com a fonte/dispositivo escolhidos. */
  async start(
    kind: AudioSourceKind,
    deviceId: string | undefined,
    callbacks: AudioCallbacks
  ): Promise<void> {
    await this.stop();
    this.current = this.createSource(kind);
    log.info(`Iniciando captura (kind=${kind}, device=${deviceId ?? "default"}).`);
    await this.current.start(deviceId, callbacks);
  }

  /** Encerra a captura atual, se houver. */
  async stop(): Promise<void> {
    if (this.current) {
      await this.current.stop();
      this.current = null;
    }
  }

  isActive(): boolean {
    return this.current?.isActive() ?? false;
  }
}
