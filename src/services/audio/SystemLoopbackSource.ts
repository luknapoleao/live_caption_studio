/**
 * Fonte de audio do SISTEMA (loopback).
 *
 * STUB v1: a captura nativa de loopback (WASAPI no Windows) ainda nao foi
 * implementada. Esta classe consulta o core Rust para saber se ha suporte e,
 * nao havendo, falha de forma clara. O contrato `IAudioSource` ja esta pronto
 * para receber a implementacao real na v2 sem afetar o pipeline.
 */
import type {
  AudioCallbacks,
  AudioDevice,
  AudioSourceKind,
  IAudioSource,
} from "@/types";
import { createLogger } from "@/utils/logger";

const log = createLogger("SystemLoopbackSource");

/** Consulta o core nativo (quando em Tauri) se o loopback e suportado. */
async function nativeSupported(): Promise<boolean> {
  if (typeof window === "undefined" || !("__TAURI_INTERNALS__" in window)) {
    return false;
  }
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    return await invoke<boolean>("system_audio_supported");
  } catch (err) {
    log.warn("Falha ao consultar suporte nativo de loopback.", err);
    return false;
  }
}

export class SystemLoopbackSource implements IAudioSource {
  readonly kind: AudioSourceKind = "system-loopback";

  async listDevices(): Promise<AudioDevice[]> {
    const supported = await nativeSupported();
    return [
      {
        id: "system-default",
        label: supported
          ? "Audio do Sistema (loopback)"
          : "Audio do Sistema (indisponivel na v1)",
        kind: this.kind,
        available: supported,
      },
    ];
  }

  async start(_deviceId: string | undefined, callbacks: AudioCallbacks): Promise<void> {
    const supported = await nativeSupported();
    if (!supported) {
      const error = new Error(
        "Captura de audio do sistema ainda nao disponivel nesta versao. Use microfone ou dispositivo de entrada."
      );
      callbacks.onError?.(error);
      throw error;
    }
    // Implementacao nativa entra na v2 (eventos PCM via Tauri).
    throw new Error("Loopback nativo nao implementado.");
  }

  async stop(): Promise<void> {
    // Nada a fazer no stub.
  }

  isActive(): boolean {
    return false;
  }
}
