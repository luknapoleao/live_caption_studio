/**
 * OverlayBroadcastService
 *
 * Envia legendas ao servidor Node local que faz broadcast via WebSocket para
 * a pagina /overlay (consumida pelo Browser Source do vMix).
 */
import type { OverlayBroadcastPayload, OverlayDisplaySettings } from "@/types";
import { createLogger } from "@/utils/logger";

const log = createLogger("OverlayBroadcastService");

export class OverlayBroadcastService {
  private baseUrl: string;

  constructor(host: string, port: number) {
    this.baseUrl = `http://${host}:${port}`;
  }

  setEndpoint(host: string, port: number): void {
    this.baseUrl = `http://${host}:${port}`;
  }

  async broadcast(payload: OverlayBroadcastPayload): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/api/caption`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        log.warn(`Overlay broadcast falhou: HTTP ${res.status}`);
        return false;
      }
      return true;
    } catch (err) {
      log.warn("Overlay broadcast indisponivel (servidor offline?).", err);
      return false;
    }
  }

  async syncSettings(settings: OverlayDisplaySettings): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/api/overlay-settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async getStatus(): Promise<{ online: boolean; clients: number }> {
    try {
      const res = await fetch(`${this.baseUrl}/api/status`);
      if (!res.ok) return { online: false, clients: 0 };
      const data = (await res.json()) as { clients?: number };
      return { online: true, clients: data.clients ?? 0 };
    } catch {
      return { online: false, clients: 0 };
    }
  }
}
