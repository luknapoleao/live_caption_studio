/**
 * VAD (Voice Activity Detection) simples baseado em energia (RMS).
 *
 * Como a Whisper API e batch (nao streaming), precisamos segmentar o audio em
 * "frases" antes de enviar. Estrategia:
 *  - Acumula amostras enquanto ha fala.
 *  - Quando detecta silencio prolongado APOS fala, fecha o segmento.
 *  - Forca o fechamento se o segmento exceder a duracao maxima.
 *
 * Isso evita enviar audio cortado no meio de uma palavra e mantem latencia
 * baixa o suficiente para legendas ao vivo.
 */
import type { PcmChunk } from "@/types";
import { mergeFloat32 } from "./wavEncoder";

export interface SegmenterOptions {
  /** Limiar de energia RMS para considerar "fala" (0..1). */
  energyThreshold?: number;
  /** Duracao de silencio (ms) que fecha um segmento. */
  silenceDurationMs?: number;
  /** Duracao maxima de um segmento (ms) antes de forcar o envio. */
  maxSegmentMs?: number;
  /** Duracao minima de fala (ms) para um segmento ser valido. */
  minSpeechMs?: number;
}

const DEFAULTS: Required<SegmenterOptions> = {
  energyThreshold: 0.012,
  silenceDurationMs: 700,
  maxSegmentMs: 8000,
  minSpeechMs: 400,
};

/** Calcula o RMS (raiz do valor quadratico medio) de um bloco. */
export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.sqrt(sum / samples.length);
}

/** Segmento de fala fechado, pronto para transcricao. */
export interface SpeechSegment {
  samples: Float32Array;
  sampleRate: number;
  durationMs: number;
}

/**
 * Acumula `PcmChunk`s e emite `SpeechSegment`s quando uma frase termina.
 * Mantem estado interno; instancie um por sessao de captura.
 */
export class SpeechSegmenter {
  private opts: Required<SegmenterOptions>;
  private buffer: Float32Array[] = [];
  private sampleRate = 16000;
  private speaking = false;
  private speechMs = 0;
  private silenceMs = 0;
  private segmentMs = 0;

  constructor(options: SegmenterOptions = {}) {
    this.opts = { ...DEFAULTS, ...options };
  }

  /**
   * Processa um bloco PCM. Retorna um segmento fechado quando aplicavel,
   * caso contrario `null`.
   */
  push(chunk: PcmChunk): SpeechSegment | null {
    this.sampleRate = chunk.sampleRate;
    const chunkMs = (chunk.samples.length / chunk.sampleRate) * 1000;
    const rms = computeRms(chunk.samples);
    const isSpeech = rms >= this.opts.energyThreshold;

    if (isSpeech) {
      this.speaking = true;
      this.speechMs += chunkMs;
      this.silenceMs = 0;
      this.buffer.push(chunk.samples);
      this.segmentMs += chunkMs;
    } else if (this.speaking) {
      // Silencio apos fala: ainda acumulamos um pouco para nao cortar finais.
      this.silenceMs += chunkMs;
      this.buffer.push(chunk.samples);
      this.segmentMs += chunkMs;
    }

    const reachedSilence = this.speaking && this.silenceMs >= this.opts.silenceDurationMs;
    const reachedMax = this.segmentMs >= this.opts.maxSegmentMs;

    if ((reachedSilence || reachedMax) && this.speechMs >= this.opts.minSpeechMs) {
      return this.flush();
    }

    // Se acumulou silencio sem fala util suficiente, descarta para nao crescer.
    if (reachedSilence || reachedMax) {
      this.reset();
    }

    return null;
  }

  /** Fecha o segmento atual e reinicia o estado. */
  flush(): SpeechSegment | null {
    if (this.buffer.length === 0) {
      this.reset();
      return null;
    }
    const samples = mergeFloat32(this.buffer);
    const durationMs = (samples.length / this.sampleRate) * 1000;
    const segment: SpeechSegment = { samples, sampleRate: this.sampleRate, durationMs };
    this.reset();
    return segment;
  }

  private reset(): void {
    this.buffer = [];
    this.speaking = false;
    this.speechMs = 0;
    this.silenceMs = 0;
    this.segmentMs = 0;
  }
}
