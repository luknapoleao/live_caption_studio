/**
 * Tipos de configuracao da aplicacao.
 */
import type { TranscriptionModel } from "./transcription";
import type { AudioSourceKind } from "./audio";
import type { OutputMode, OverlayDisplaySettings } from "./overlay";
import { DEFAULT_OVERLAY_SETTINGS } from "./overlay";

/** Idiomas suportados para transcricao (extensivel para multi-idioma na v2). */
export type SupportedLanguage = "pt" | "en" | "es" | "fr" | "de" | "it" | "auto";

/**
 * Configuracoes persistidas localmente. A API key fica em chave separada no
 * store para nao ser exibida/serializada junto das configuracoes comuns.
 */
export interface AppSettings {
  // --- Saida / Modulos ---
  /** Modo de envio: GT Title vMix, overlay web ou ambos. */
  outputMode: OutputMode;

  // --- vMix (modulo GT Title) ---
  /** Endereco IP do vMix (ex.: 127.0.0.1). */
  vmixIp: string;
  /** Porta do Web Controller do vMix (padrao 8088). */
  vmixPort: number;
  /** Nome/numero do input alvo no vMix. */
  vmixInput: string;
  /** Nome do campo de texto (SelectedName) a ser atualizado. */
  vmixField: string;
  /** Tipo do alvo: campo de texto comum ou GT Title. */
  vmixFieldKind: "text" | "gt-title";

  // --- Overlay Web (modulo Browser Source) ---
  /** Host do servidor de overlay (IP ou hostname acessivel pelo vMix). */
  overlayServerHost: string;
  /** Porta do servidor Node de overlay/WebSocket. */
  overlayServerPort: number;
  /** Host publico da pagina overlay (IP:porta do Vite/app). Deixe vazio para auto. */
  overlayPageHost: string;
  /** Porta da pagina overlay (Vite dev ou app web). */
  overlayPagePort: number;
  /** Configuracoes visuais do overlay. */
  overlay: OverlayDisplaySettings;

  // --- Transcricao / IA ---
  /** Idioma de transcricao. */
  language: SupportedLanguage;
  /** Modelo de IA usado na transcricao. */
  model: TranscriptionModel;

  // --- Audio ---
  /** Tipo de fonte de audio preferida. */
  audioSourceKind: AudioSourceKind;
  /** deviceId da fonte de audio selecionada. */
  audioDeviceId?: string;

  // --- Pipeline / Exibicao ---
  /** Intervalo minimo (ms) entre atualizacoes enviadas ao vMix. */
  updateIntervalMs: number;
  /** Quantidade maxima de caracteres por linha exibida. */
  maxCharsPerLine: number;
}

/** Valores padrao usados na primeira execucao. */
export const DEFAULT_SETTINGS: AppSettings = {
  outputMode: "both",
  vmixIp: "127.0.0.1",
  vmixPort: 8088,
  vmixInput: "1",
  vmixField: "Headline.Text",
  vmixFieldKind: "text",
  overlayServerHost: "127.0.0.1",
  overlayServerPort: 3001,
  overlayPageHost: "",
  overlayPagePort: 1420,
  overlay: { ...DEFAULT_OVERLAY_SETTINGS },
  language: "pt",
  model: "whisper-1",
  audioSourceKind: "microphone",
  audioDeviceId: undefined,
  updateIntervalMs: 1500,
  maxCharsPerLine: 42,
};
