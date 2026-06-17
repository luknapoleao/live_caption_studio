/**
 * Fonte de audio de microfone / dispositivo de entrada via Web Audio API.
 *
 * Usa `getUserMedia` para abrir o dispositivo, um `AnalyserNode` para o medidor
 * de volume e um `ScriptProcessorNode` para extrair PCM mono. O AudioContext e
 * criado a 16kHz, taxa ideal para o Whisper, reduzindo o tamanho do upload.
 *
 * (ScriptProcessorNode e marcado como legado, mas e o caminho mais portavel e
 * confiavel dentro do webview do Tauri. A migracao para AudioWorklet pode ser
 * feita na v2 sem alterar o contrato IAudioSource.)
 */
import type {
  AudioCallbacks,
  AudioDevice,
  AudioSourceKind,
  IAudioSource,
  PcmChunk,
} from "@/types";
import { createLogger } from "@/utils/logger";

const log = createLogger("MicrophoneAudioSource");

const TARGET_SAMPLE_RATE = 16000;
const BUFFER_SIZE = 4096;

export class MicrophoneAudioSource implements IAudioSource {
  readonly kind: AudioSourceKind;

  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private active = false;
  private volumeRaf = 0;

  constructor(kind: AudioSourceKind = "microphone") {
    this.kind = kind;
  }

  /** Lista dispositivos de entrada de audio disponiveis. */
  async listDevices(): Promise<AudioDevice[]> {
    // Sem permissao previa, os labels vem vazios; pedimos acesso para popular.
    try {
      const tmp = await navigator.mediaDevices.getUserMedia({ audio: true });
      tmp.getTracks().forEach((t) => t.stop());
    } catch (err) {
      log.warn("Permissao de microfone negada ou indisponivel.", err);
    }

    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === "audioinput")
      .map((d, i) => ({
        id: d.deviceId,
        label: d.label || `Dispositivo de entrada ${i + 1}`,
        kind: this.kind,
        available: true,
      }));
  }

  async start(deviceId: string | undefined, callbacks: AudioCallbacks): Promise<void> {
    if (this.active) await this.stop();

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      // Alguns navegadores ignoram sampleRate; tratamos a taxa real via context.
      this.context = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
      const sampleRate = this.context.sampleRate;

      this.sourceNode = this.context.createMediaStreamSource(this.stream);

      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 1024;
      this.sourceNode.connect(this.analyser);

      this.processor = this.context.createScriptProcessor(BUFFER_SIZE, 1, 1);
      this.sourceNode.connect(this.processor);
      // Necessario conectar ao destino para o processor disparar em alguns engines;
      // ligamos a um ganho zero para nao gerar eco audivel.
      const mute = this.context.createGain();
      mute.gain.value = 0;
      this.processor.connect(mute);
      mute.connect(this.context.destination);

      this.processor.onaudioprocess = (ev) => {
        const input = ev.inputBuffer.getChannelData(0);
        // Copiamos pois o buffer e reutilizado pelo engine.
        const chunk: PcmChunk = {
          samples: new Float32Array(input),
          sampleRate,
          timestamp: Date.now(),
        };
        callbacks.onPcm?.(chunk);
      };

      this.startVolumeLoop(callbacks);
      this.active = true;
      log.info(`Captura iniciada (sampleRate=${sampleRate}Hz).`);
    } catch (err) {
      this.active = false;
      const error = err instanceof Error ? err : new Error(String(err));
      callbacks.onError?.(error);
      throw error;
    }
  }

  /** Loop de medicao de volume baseado no AnalyserNode. */
  private startVolumeLoop(callbacks: AudioCallbacks): void {
    if (!this.analyser) return;
    const analyser = this.analyser;
    const data = new Uint8Array(analyser.fftSize);

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      // RMS do sinal centrado em 128.
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      // Normaliza com um leve ganho para ficar perceptivel na UI.
      callbacks.onVolume?.(Math.min(1, rms * 2.2));
      this.volumeRaf = requestAnimationFrame(tick);
    };
    this.volumeRaf = requestAnimationFrame(tick);
  }

  async stop(): Promise<void> {
    cancelAnimationFrame(this.volumeRaf);
    this.volumeRaf = 0;

    if (this.processor) {
      this.processor.onaudioprocess = null;
      this.processor.disconnect();
      this.processor = null;
    }
    this.analyser?.disconnect();
    this.analyser = null;
    this.sourceNode?.disconnect();
    this.sourceNode = null;

    if (this.context) {
      await this.context.close().catch(() => undefined);
      this.context = null;
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.active = false;
    log.info("Captura encerrada.");
  }

  isActive(): boolean {
    return this.active;
  }
}
