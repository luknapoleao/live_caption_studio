/**
 * Tipos de configuracao da aplicacao.
 */
import type { TranscriptionModel } from "./transcription";
import type { AudioSourceKind } from "./audio";

/** Idiomas suportados para transcricao (extensivel para multi-idioma na v2). */
export type SupportedLanguage = "pt" | "en" | "es" | "fr" | "de" | "it" | "auto";

/**
 * Configuracoes persistidas localmente. A API key fica em chave separada no
 * store para nao ser exibida/serializada junto das configuracoes comuns.
 */
export interface AppSettings {
  // --- vMix ---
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
  vmixIp: "127.0.0.1",
  vmixPort: 8088,
  vmixInput: "1",
  vmixField: "Headline.Text",
  vmixFieldKind: "text",
  language: "pt",
  model: "whisper-1",
  audioSourceKind: "microphone",
  audioDeviceId: undefined,
  updateIntervalMs: 1500,
  maxCharsPerLine: 42,
};
