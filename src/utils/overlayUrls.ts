/**
 * Utilitarios para URLs do modulo overlay web.
 */
import type { AppSettings } from "@/types";

/** Monta a URL base do servidor de broadcast (REST + WebSocket). */
export function overlayServerBase(settings: AppSettings): string {
  return `http://${settings.overlayServerHost}:${settings.overlayServerPort}`;
}

/** Monta a URL WebSocket do servidor de overlay. */
export function overlayWebSocketUrl(settings: AppSettings): string {
  const host = settings.overlayServerHost;
  const port = settings.overlayServerPort;
  return `ws://${host}:${port}/ws`;
}

/** Monta a URL da pagina /overlay para o Browser Source do vMix. */
export function overlayPageUrl(settings: AppSettings, hostname = "127.0.0.1"): string {
  const host = settings.overlayPageHost.trim() || hostname;
  return `http://${host}:${settings.overlayPagePort}/overlay`;
}

/** Verifica se o modo de saida inclui o modulo GT Title do vMix. */
export function usesVmixOutput(mode: AppSettings["outputMode"]): boolean {
  return mode === "vmix-gt" || mode === "both";
}

/** Verifica se o modo de saida inclui o modulo overlay web. */
export function usesOverlayOutput(mode: AppSettings["outputMode"]): boolean {
  return mode === "web-overlay" || mode === "both";
}
