/**
 * Tipos relacionados a transcricao por IA.
 */

/** Modelos de transcricao suportados (extensivel). */
export type TranscriptionModel = "whisper-1" | "gpt-4o-transcribe" | "gpt-4o-mini-transcribe";

/** Estado do servico de IA. */
export type TranscriptionState = "idle" | "ready" | "transcribing" | "error";

/** Resultado de uma transcricao de um segmento de audio. */
export interface TranscriptionResult {
  /** Texto bruto retornado pelo provedor. */
  raw: string;
  /** Texto apos pos-processamento (capitalizacao, pontuacao, dedup). */
  processed: string;
  /** Idioma detectado/usado. */
  language: string;
  /** Duracao do segmento em segundos (quando disponivel). */
  durationSec?: number;
}

/** Requisicao de transcricao de um segmento de audio. */
export interface TranscriptionRequest {
  /** Audio do segmento codificado como WAV. */
  audio: Blob;
  /** Idioma alvo (ISO 639-1, ex.: "pt"). */
  language: string;
  model: TranscriptionModel;
  /** Prompt de contexto opcional para melhorar continuidade entre segmentos. */
  prompt?: string;
}

/**
 * Contrato de um provedor de transcricao. A v1 usa Whisper API; a v2 podera
 * plugar Faster-Whisper local implementando esta mesma interface.
 */
export interface ITranscriptionProvider {
  readonly name: string;
  transcribe(request: TranscriptionRequest): Promise<string>;
}
