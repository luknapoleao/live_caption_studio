/**
 * Tipos relacionados a integracao com o vMix.
 */

/** Estado da conexao com o vMix. */
export type VmixConnectionState = "disconnected" | "connecting" | "connected" | "error";

/** Tipo de alvo de texto no vMix. */
export type VmixFieldKind = "text" | "gt-title";

/** Resumo de um input do vMix (extraido do XML da API). */
export interface VmixInput {
  /** Numero/key do input. */
  number: string;
  /** Titulo/nome do input. */
  title: string;
  /** Tipo do input (ex.: GT, Title, etc.). */
  type: string;
}

/** Status retornado pela API do vMix. */
export interface VmixStatus {
  connected: boolean;
  version?: string;
  edition?: string;
  inputs: VmixInput[];
  /** Mensagem de erro quando a consulta falha. */
  error?: string;
}

/** Resultado de uma operacao de atualizacao no vMix. */
export interface VmixUpdateResult {
  success: boolean;
  error?: string;
}
