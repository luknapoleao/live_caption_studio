/**
 * WhisperApiProvider
 *
 * Implementa `ITranscriptionProvider` usando a API oficial de transcricao da
 * OpenAI (`POST /v1/audio/transcriptions`). Envia o segmento WAV via
 * multipart/form-data e retorna o texto bruto.
 *
 * A API e batch (nao streaming): cada chamada transcreve um segmento ja
 * fechado pelo VAD. Por isso o `CaptionPipeline` cuida da segmentacao.
 */
import type {
  ITranscriptionProvider,
  TranscriptionRequest,
} from "@/types";
import { createLogger } from "@/utils/logger";

const log = createLogger("WhisperApiProvider");

const ENDPOINT = "https://api.openai.com/v1/audio/transcriptions";

export class WhisperApiProvider implements ITranscriptionProvider {
  readonly name = "OpenAI Whisper API";

  constructor(private getApiKey: () => Promise<string> | string) {}

  async transcribe(request: TranscriptionRequest): Promise<string> {
    const apiKey = await this.getApiKey();
    if (!apiKey) {
      throw new Error("API key da OpenAI nao configurada.");
    }

    const form = new FormData();
    form.append("file", request.audio, "segment.wav");
    form.append("model", request.model);
    form.append("response_format", "json");
    if (request.language && request.language !== "auto") {
      form.append("language", request.language);
    }
    if (request.prompt) {
      form.append("prompt", request.prompt);
    }

    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });

    if (!res.ok) {
      const detail = await safeError(res);
      log.error(`Whisper API erro ${res.status}: ${detail}`);
      throw new Error(`Whisper API ${res.status}: ${detail}`);
    }

    const json = (await res.json()) as { text?: string };
    return (json.text ?? "").trim();
  }
}

async function safeError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: { message?: string } };
    return data.error?.message ?? res.statusText;
  } catch {
    return res.statusText;
  }
}
