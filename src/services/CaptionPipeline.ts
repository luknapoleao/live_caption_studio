/**
 * CaptionPipeline
 *
 * Orquestrador central que conecta todos os servicos:
 *
 *   Audio (PCM) -> VAD (segmentacao) -> Transcricao (IA) -> Pos-processamento
 *   -> vMix (updateCaption) -> Historico/Preview
 *
 * Expoe um event bus tipado para que os hooks/React reajam em tempo real sem
 * acoplamento direto. Esta classe nao conhece React (testavel isoladamente).
 */
import type {
  AppSettings,
  AudioCallbacks,
  CaptionEntry,
  PcmChunk,
  TranscriptionState,
  VmixConnectionState,
  VmixStatus,
} from "@/types";
import { AudioCaptureService } from "./AudioCaptureService";
import { TranscriptionService } from "./TranscriptionService";
import { VmixService } from "./VmixService";
import { WhisperApiProvider } from "./transcription/WhisperApiProvider";
import { SettingsService } from "./SettingsService";
import { SpeechSegmenter, type SpeechSegment } from "@/utils/vad";
import { TypedEventBus } from "@/utils/eventBus";
import { wrapText } from "@/utils/textProcessing";
import { createLogger } from "@/utils/logger";

const log = createLogger("CaptionPipeline");

/** Eventos emitidos pelo pipeline. (type para satisfazer a index signature do bus) */
export type PipelineEvents = {
  audioState: "idle" | "starting" | "capturing" | "error";
  transcriptionState: TranscriptionState;
  vmixState: VmixConnectionState;
  vmixStatus: VmixStatus;
  volume: number;
  /** Texto parcial em processamento (segmento sendo transcrito). */
  pending: string;
  /** Nova legenda final pronta. */
  caption: CaptionEntry;
  error: { scope: string; message: string };
};

export class CaptionPipeline {
  readonly events = new TypedEventBus<PipelineEvents>();

  private audio = new AudioCaptureService();
  private transcription: TranscriptionService;
  private vmix: VmixService;
  private settingsService: SettingsService;

  private segmenter = new SpeechSegmenter();
  private settings: AppSettings;
  private running = false;

  // Fila simples para serializar as transcricoes (mantem ordem das frases).
  private queue: Promise<void> = Promise.resolve();
  private lastSentAt = 0;
  // Contexto para dar continuidade entre segmentos (ultimas palavras).
  private contextPrompt = "";

  constructor(settings: AppSettings, settingsService = new SettingsService()) {
    this.settings = settings;
    this.settingsService = settingsService;

    this.transcription = new TranscriptionService(
      new WhisperApiProvider(() => this.settingsService.getApiKey())
    );

    this.vmix = new VmixService({
      ip: settings.vmixIp,
      port: settings.vmixPort,
      input: settings.vmixInput,
      field: settings.vmixField,
      fieldKind: settings.vmixFieldKind,
    });
  }

  /** Atualiza as configuracoes em runtime (sem reiniciar a captura). */
  updateSettings(settings: AppSettings): void {
    this.settings = settings;
    this.vmix.setTarget({
      ip: settings.vmixIp,
      port: settings.vmixPort,
      input: settings.vmixInput,
      field: settings.vmixField,
      fieldKind: settings.vmixFieldKind,
    });
  }

  /** Testa a conexao com o vMix e emite o status. */
  async checkVmix(): Promise<VmixStatus> {
    this.events.emit("vmixState", "connecting");
    const status = await this.vmix.getStatus();
    this.events.emit("vmixState", status.connected ? "connected" : "error");
    this.events.emit("vmixStatus", status);
    return status;
  }

  /** Inicia o pipeline: captura -> transcricao -> vMix. */
  async start(): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.segmenter = new SpeechSegmenter();
    this.contextPrompt = "";
    this.events.emit("audioState", "starting");
    this.events.emit("transcriptionState", "ready");

    const callbacks: AudioCallbacks = {
      onPcm: (chunk) => this.handlePcm(chunk),
      onVolume: (level) => this.events.emit("volume", level),
      onError: (err) => {
        this.events.emit("audioState", "error");
        this.events.emit("error", { scope: "audio", message: err.message });
      },
    };

    try {
      await this.audio.start(
        this.settings.audioSourceKind,
        this.settings.audioDeviceId,
        callbacks
      );
      this.events.emit("audioState", "capturing");
      log.info("Pipeline iniciado.");
    } catch (err) {
      this.running = false;
      this.events.emit("audioState", "error");
      const message = err instanceof Error ? err.message : String(err);
      this.events.emit("error", { scope: "audio", message });
      throw err;
    }
  }

  /** Encerra o pipeline e processa o ultimo segmento pendente. */
  async stop(): Promise<void> {
    if (!this.running) return;
    this.running = false;
    await this.audio.stop();

    // Fecha o ultimo segmento (se houver fala pendente).
    const last = this.segmenter.flush();
    if (last) this.enqueueSegment(last);

    this.events.emit("audioState", "idle");
    this.events.emit("transcriptionState", "idle");
    this.events.emit("volume", 0);
    log.info("Pipeline encerrado.");
  }

  isRunning(): boolean {
    return this.running;
  }

  /** Recebe PCM e alimenta o segmentador VAD. */
  private handlePcm(chunk: PcmChunk): void {
    const segment = this.segmenter.push(chunk);
    if (segment) {
      this.enqueueSegment(segment);
    }
  }

  /** Enfileira a transcricao de um segmento para preservar a ordem. */
  private enqueueSegment(segment: SpeechSegment): void {
    this.queue = this.queue.then(() => this.processSegment(segment));
  }

  /** Transcreve um segmento e envia ao vMix. */
  private async processSegment(segment: SpeechSegment): Promise<void> {
    this.events.emit("transcriptionState", "transcribing");
    this.events.emit("pending", "Transcrevendo...");

    try {
      const result = await this.transcription.transcribeSegment(segment, {
        language: this.settings.language,
        model: this.settings.model,
        contextPrompt: this.contextPrompt || undefined,
      });

      this.events.emit("transcriptionState", "ready");

      const text = result.processed.trim();
      if (!text) {
        this.events.emit("pending", "");
        return;
      }

      // Mantem um contexto curto para o proximo segmento.
      this.contextPrompt = text.slice(-160);

      const sent = await this.sendToVmix(text);

      const entry: CaptionEntry = {
        id: crypto.randomUUID(),
        text,
        createdAt: Date.now(),
        sentToVmix: sent,
        language: result.language,
      };

      this.events.emit("pending", "");
      this.events.emit("caption", entry);
    } catch (err) {
      this.events.emit("transcriptionState", "error");
      this.events.emit("pending", "");
      const message = err instanceof Error ? err.message : String(err);
      this.events.emit("error", { scope: "transcription", message });
    }
  }

  /** Envia ao vMix respeitando o intervalo minimo e a quebra de linha. */
  private async sendToVmix(text: string): Promise<boolean> {
    // Respeita o intervalo minimo entre atualizacoes.
    const now = Date.now();
    const wait = this.settings.updateIntervalMs - (now - this.lastSentAt);
    if (wait > 0) {
      await new Promise((r) => setTimeout(r, wait));
    }
    this.lastSentAt = Date.now();

    const formatted = wrapText(text, this.settings.maxCharsPerLine).join("\n");
    const result = await this.vmix.updateCaption(formatted);
    if (!result.success) {
      this.events.emit("vmixState", "error");
      this.events.emit("error", {
        scope: "vmix",
        message: result.error ?? "Falha ao enviar legenda.",
      });
    } else {
      this.events.emit("vmixState", "connected");
    }
    return result.success;
  }
}
