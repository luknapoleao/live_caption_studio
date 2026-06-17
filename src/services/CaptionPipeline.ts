/**
 * CaptionPipeline
 *
 * Orquestrador central que conecta todos os servicos:
 *
 *   Audio (PCM) -> VAD (segmentacao) -> Transcricao (IA) -> Pos-processamento
 *   -> [Modulo A: vMix GT Title] + [Modulo B: Web Overlay] -> Historico/Preview
 *
 * Os dois modulos de saida sao independentes e podem ser usados separadamente
 * ou em conjunto (outputMode: vmix-gt | web-overlay | both).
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
import { OverlayBroadcastService } from "./OverlayBroadcastService";
import { WhisperApiProvider } from "./transcription/WhisperApiProvider";
import { SettingsService } from "./SettingsService";
import { SpeechSegmenter, type SpeechSegment } from "@/utils/vad";
import { TypedEventBus } from "@/utils/eventBus";
import { wrapText } from "@/utils/textProcessing";
import { usesOverlayOutput, usesVmixOutput } from "@/utils/overlayUrls";
import { createLogger } from "@/utils/logger";

const log = createLogger("CaptionPipeline");

/** Eventos emitidos pelo pipeline. */
export type PipelineEvents = {
  audioState: "idle" | "starting" | "capturing" | "error";
  transcriptionState: TranscriptionState;
  vmixState: VmixConnectionState;
  vmixStatus: VmixStatus;
  overlayState: "offline" | "online";
  overlayClients: number;
  volume: number;
  pending: string;
  caption: CaptionEntry;
  error: { scope: string; message: string };
};

export class CaptionPipeline {
  readonly events = new TypedEventBus<PipelineEvents>();

  private audio = new AudioCaptureService();
  private transcription: TranscriptionService;
  private vmix: VmixService;
  private overlay: OverlayBroadcastService;
  private settingsService: SettingsService;

  private segmenter = new SpeechSegmenter();
  private settings: AppSettings;
  private running = false;
  private queue: Promise<void> = Promise.resolve();
  private lastSentAt = 0;
  private contextPrompt = "";
  private currentOverlayText = "";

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

    this.overlay = new OverlayBroadcastService(
      settings.overlayServerHost,
      settings.overlayServerPort
    );
  }

  updateSettings(settings: AppSettings): void {
    this.settings = settings;
    this.vmix.setTarget({
      ip: settings.vmixIp,
      port: settings.vmixPort,
      input: settings.vmixInput,
      field: settings.vmixField,
      fieldKind: settings.vmixFieldKind,
    });
    this.overlay.setEndpoint(settings.overlayServerHost, settings.overlayServerPort);
    if (usesOverlayOutput(settings.outputMode)) {
      void this.overlay.syncSettings(settings.overlay);
    }
  }

  async checkVmix(): Promise<VmixStatus> {
    if (!usesVmixOutput(this.settings.outputMode)) {
      return { connected: false, inputs: [] };
    }
    this.events.emit("vmixState", "connecting");
    const status = await this.vmix.getStatus();
    this.events.emit("vmixState", status.connected ? "connected" : "error");
    this.events.emit("vmixStatus", status);
    return status;
  }

  /** Verifica se o servidor de overlay esta online. */
  async checkOverlay(): Promise<{ online: boolean; clients: number }> {
    if (!usesOverlayOutput(this.settings.outputMode)) {
      this.events.emit("overlayState", "offline");
      this.events.emit("overlayClients", 0);
      return { online: false, clients: 0 };
    }
    const status = await this.overlay.getStatus();
    this.events.emit("overlayState", status.online ? "online" : "offline");
    this.events.emit("overlayClients", status.clients);
    return status;
  }

  async start(): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.segmenter = new SpeechSegmenter();
    this.contextPrompt = "";
    this.currentOverlayText = "";
    this.events.emit("audioState", "starting");
    this.events.emit("transcriptionState", "ready");

    if (usesOverlayOutput(this.settings.outputMode)) {
      await this.overlay.syncSettings(this.settings.overlay);
      await this.checkOverlay();
    }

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

  async stop(): Promise<void> {
    if (!this.running) return;
    this.running = false;
    await this.audio.stop();

    const last = this.segmenter.flush();
    if (last) this.enqueueSegment(last);

    if (usesOverlayOutput(this.settings.outputMode)) {
      await this.overlay.broadcast({
        current: this.currentOverlayText,
        pending: "",
        lines: wrapText(this.currentOverlayText, this.settings.maxCharsPerLine),
        overlaySettings: this.settings.overlay,
      });
    }

    this.events.emit("audioState", "idle");
    this.events.emit("transcriptionState", "idle");
    this.events.emit("volume", 0);
    log.info("Pipeline encerrado.");
  }

  isRunning(): boolean {
    return this.running;
  }

  private handlePcm(chunk: PcmChunk): void {
    const segment = this.segmenter.push(chunk);
    if (segment) this.enqueueSegment(segment);
  }

  private enqueueSegment(segment: SpeechSegment): void {
    this.queue = this.queue.then(() => this.processSegment(segment));
  }

  private async processSegment(segment: SpeechSegment): Promise<void> {
    this.events.emit("transcriptionState", "transcribing");
    this.events.emit("pending", "Transcrevendo...");
    await this.pushOverlayPending("Transcrevendo...");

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
        await this.pushOverlayPending("");
        return;
      }

      this.contextPrompt = text.slice(-160);

      const { vmixSent, overlaySent } = await this.dispatchCaption(text);

      const entry: CaptionEntry = {
        id: crypto.randomUUID(),
        text,
        createdAt: Date.now(),
        sentToVmix: vmixSent,
        sentToOverlay: overlaySent,
        language: result.language,
      };

      this.events.emit("pending", "");
      this.events.emit("caption", entry);
    } catch (err) {
      this.events.emit("transcriptionState", "error");
      this.events.emit("pending", "");
      await this.pushOverlayPending("");
      const message = err instanceof Error ? err.message : String(err);
      this.events.emit("error", { scope: "transcription", message });
    }
  }

  /** Envia legenda para os modulos de saida ativos. */
  private async dispatchCaption(text: string): Promise<{
    vmixSent: boolean;
    overlaySent: boolean;
  }> {
    const now = Date.now();
    const wait = this.settings.updateIntervalMs - (now - this.lastSentAt);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this.lastSentAt = Date.now();

    const lines = wrapText(text, this.settings.maxCharsPerLine);
    const formatted = lines.join("\n");

    let vmixSent = false;
    let overlaySent = false;

    if (usesVmixOutput(this.settings.outputMode)) {
      const result = await this.vmix.updateCaption(formatted);
      vmixSent = result.success;
      if (!result.success) {
        this.events.emit("vmixState", "error");
        this.events.emit("error", {
          scope: "vmix",
          message: result.error ?? "Falha ao enviar legenda ao vMix.",
        });
      } else {
        this.events.emit("vmixState", "connected");
      }
    }

    if (usesOverlayOutput(this.settings.outputMode)) {
      this.currentOverlayText = text;
      overlaySent = await this.overlay.broadcast({
        current: text,
        pending: "",
        lines,
        overlaySettings: this.settings.overlay,
      });
      if (overlaySent) {
        this.events.emit("overlayState", "online");
        await this.checkOverlay();
      } else {
        this.events.emit("overlayState", "offline");
        this.events.emit("error", {
          scope: "overlay",
          message: "Servidor de overlay offline. Rode: npm run server:dev",
        });
      }
    }

    return { vmixSent, overlaySent };
  }

  /** Propaga texto em processamento ao overlay (modulo B). */
  private async pushOverlayPending(pending: string): Promise<void> {
    if (!usesOverlayOutput(this.settings.outputMode)) return;
    await this.overlay.broadcast({
      current: this.currentOverlayText,
      pending,
      lines: wrapText(this.currentOverlayText, this.settings.maxCharsPerLine),
      overlaySettings: this.settings.overlay,
    });
  }
}
