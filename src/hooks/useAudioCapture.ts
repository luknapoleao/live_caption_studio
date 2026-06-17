/**
 * useAudioCapture
 *
 * Expoe o estado de captura (estado, volume) vindo do pipeline e utilitarios
 * para listar dispositivos de audio. A listagem usa uma instancia propria do
 * AudioCaptureService (independente do pipeline) para nao interferir na captura
 * ativa.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { AudioDevice, AudioSourceKind } from "@/types";
import { AudioCaptureService } from "@/services";
import { useStatusContext } from "@/context";

export function useAudioCapture() {
  const { audioState, volume, isRunning, start, stop } = useStatusContext();
  const service = useMemo(() => new AudioCaptureService(), []);
  const [devices, setDevices] = useState<AudioDevice[]>([]);
  const [loadingDevices, setLoadingDevices] = useState(false);

  const refreshDevices = useCallback(async () => {
    setLoadingDevices(true);
    try {
      const all = await service.listAllDevices();
      setDevices(all);
      return all;
    } finally {
      setLoadingDevices(false);
    }
  }, [service]);

  // Reagimos a conexao/desconexao de dispositivos.
  useEffect(() => {
    refreshDevices();
    const handler = () => refreshDevices();
    navigator.mediaDevices?.addEventListener?.("devicechange", handler);
    return () => navigator.mediaDevices?.removeEventListener?.("devicechange", handler);
  }, [refreshDevices]);

  const devicesByKind = useCallback(
    (kind: AudioSourceKind) => devices.filter((d) => d.kind === kind),
    [devices]
  );

  return {
    audioState,
    volume,
    isRunning,
    devices,
    devicesByKind,
    loadingDevices,
    refreshDevices,
    start,
    stop,
  };
}
