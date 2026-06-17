/**
 * useOverlay
 *
 * Expoe status do servidor de overlay web e URL para Browser Source do vMix.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useStatusContext } from "@/context";
import { useSettingsContext } from "@/context/SettingsContext";
import { overlayPageUrl, usesOverlayOutput } from "@/utils/overlayUrls";

export function useOverlay() {
  const { overlayState, overlayClients, checkOverlay } = useStatusContext();
  const { settings } = useSettingsContext();
  const [lanHost, setLanHost] = useState("127.0.0.1");

  useEffect(() => {
    // Usa o hostname atual como fallback para montar a URL do overlay na LAN.
    setLanHost(window.location.hostname || "127.0.0.1");
  }, []);

  const overlayUrl = useMemo(
    () => overlayPageUrl(settings, lanHost),
    [settings, lanHost]
  );

  const enabled = usesOverlayOutput(settings.outputMode);

  const refresh = useCallback(async () => {
    if (!enabled) return { online: false, clients: 0 };
    return checkOverlay();
  }, [enabled, checkOverlay]);

  return {
    enabled,
    overlayState,
    overlayClients,
    overlayUrl,
    refresh,
  };
}
