/**
 * FasterWhisperLocalProvider (PREPARADO PARA V2)
 *
 * Stub do provedor de transcricao local (Faster-Whisper). A ideia e que, na
 * v2, o core Rust/sidecar exponha um endpoint local e este provedor o consuma,
 * mantendo o mesmo contrato `ITranscriptionProvider`. Assim a UI e o pipeline
 * nao mudam ao trocar de nuvem para local.
 */
import type { ITranscriptionProvider, TranscriptionRequest } from "@/types";

export class FasterWhisperLocalProvider implements ITranscriptionProvider {
  readonly name = "Faster-Whisper (local) - v2";

  async transcribe(_request: TranscriptionRequest): Promise<string> {
    throw new Error(
      "Transcricao local (Faster-Whisper) sera disponibilizada na v2."
    );
  }
}
