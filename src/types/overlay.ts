/**
 * Tipos do modulo Web Overlay (Browser Source no vMix).
 */

/** Modo de saida da legenda. */
export type OutputMode = "vmix-gt" | "web-overlay" | "both";

/** Fundo do overlay: transparente (Browser nativo) ou chroma key (Color Key no vMix). */
export type OverlayBackgroundMode = "transparent" | "chroma";

/** Posicao vertical do texto no overlay. */
export type OverlayPosition = "bottom" | "top" | "center";

/** Configuracoes visuais do overlay consumidas pela pagina /overlay. */
export interface OverlayDisplaySettings {
  backgroundMode: OverlayBackgroundMode;
  /** Cor usada quando backgroundMode = chroma (ex.: #00FF00). */
  chromaColor: string;
  fontSizePx: number;
  textColor: string;
  textShadow: boolean;
  position: OverlayPosition;
  fontFamily: string;
}

/** Estado transmitido ao overlay via WebSocket. */
export interface OverlayCaptionState {
  current: string;
  pending: string;
  lines: string[];
  overlaySettings: OverlayDisplaySettings;
}

/** Payload enviado pelo dashboard ao servidor de overlay. */
export interface OverlayBroadcastPayload {
  current: string;
  pending: string;
  lines: string[];
  overlaySettings?: OverlayDisplaySettings;
}

export const DEFAULT_OVERLAY_SETTINGS: OverlayDisplaySettings = {
  backgroundMode: "chroma",
  chromaColor: "#00FF00",
  fontSizePx: 48,
  textColor: "#FFFFFF",
  textShadow: true,
  position: "bottom",
  fontFamily: "Inter, Arial, sans-serif",
};
