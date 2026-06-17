/**
 * Tipos do dominio de legendas.
 */

/** Uma legenda processada e (potencialmente) enviada ao vMix. */
export interface CaptionEntry {
  id: string;
  /** Texto final exibido/enviado. */
  text: string;
  /** Momento de criacao (epoch ms). */
  createdAt: number;
  /** Indica se foi enviada com sucesso ao vMix (modulo GT Title). */
  sentToVmix: boolean;
  /** Indica se foi enviada com sucesso ao overlay web (modulo Browser Source). */
  sentToOverlay: boolean;
  /** Idioma da legenda. */
  language: string;
}

/** Snapshot do estado de legendas para a UI de preview. */
export interface CaptionPreviewState {
  /** Ultima legenda exibida/enviada. */
  current: CaptionEntry | null;
  /** Texto parcial em processamento (proxima legenda). */
  pending: string;
  /** Historico (mais recente primeiro), limitado a HISTORY_LIMIT. */
  history: CaptionEntry[];
}

/** Limite do historico exibido conforme especificacao. */
export const HISTORY_LIMIT = 20;
