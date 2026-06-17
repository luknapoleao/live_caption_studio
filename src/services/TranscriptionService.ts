/**
 * TranscriptionService
 *
 * Orquestra a transcricao de segmentos de fala:
 *  - Recebe um `SpeechSegment` (PCM) do pipeline.
 *  - Codifica como WAV.
 *  - Envia ao provedor de IA (Whisper API na v1).
 *  - Aplica o pos-processamento (capitalizacao, pontuacao, dedup).
 *  - Retorna `TranscriptionResult` com texto bruto e processado.
 *
 * O provedor e injetado (ITranscriptionProvider), permitindo trocar Whisper
 * API por Faster-Whisper local na v2 sem alterar este servico (SOLID/DIP).
 */
import type {
  ITranscriptionProvider,
  TranscriptionModel,
  TranscriptionResult,
} from "@/types";
import type { SpeechSegment } from "@/utils/vad";
import { encodeWav } from "@/utils/wavEncoder";
import { processCaption } from "@/utils/textProcessing";
import { createLogger } from "@/utils/logger";

const log = createLogger("TranscriptionService");

export interface TranscribeOptions {
  language: string;
  model: TranscriptionModel;
  /** Texto anterior para dar contexto/continuidade ao provedor. */
  contextPrompt?: string;
}

export class TranscriptionService {
  constructor(private provider: ITranscriptionProvider) {}

  /** Permite trocar o provedor em runtime (ex.: nuvem <-> local na v2). */
  setProvider(provider: ITranscriptionProvider): void {
    this.provider = provider;
  }

  get providerName(): string {
    return this.provider.name;
  }

  /** Transcreve um segmento de fala e devolve o resultado pos-processado. */
  async transcribeSegment(
    segment: SpeechSegment,
    options: TranscribeOptions
  ): Promise<TranscriptionResult> {
    const audio = encodeWav(segment.samples, segment.sampleRate);
    log.debug(
      `Transcrevendo segmento de ${(segment.durationMs / 1000).toFixed(1)}s (${(
        audio.size / 1024
      ).toFixed(0)}KB).`
    );

    const raw = await this.provider.transcribe({
      audio,
      language: options.language,
      model: options.model,
      prompt: options.contextPrompt,
    });

    const processed = processCaption(raw);
    return {
      raw,
      processed,
      language: options.language,
      durationSec: segment.durationMs / 1000,
    };
  }
}
