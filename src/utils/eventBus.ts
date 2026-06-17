/**
 * Event bus tipado minimalista.
 *
 * Usado pelo `CaptionPipeline` para emitir eventos (estado, volume, legendas)
 * de forma desacoplada dos hooks/React. Tambem serve de base para automacoes e
 * controle por voz na v2.
 */
export type Listener<T> = (payload: T) => void;

export class TypedEventBus<EventMap extends Record<string, unknown>> {
  private listeners: { [K in keyof EventMap]?: Set<Listener<EventMap[K]>> } = {};

  on<K extends keyof EventMap>(event: K, listener: Listener<EventMap[K]>): () => void {
    if (!this.listeners[event]) {
      this.listeners[event] = new Set();
    }
    this.listeners[event]!.add(listener);
    // Retorna funcao de cancelamento.
    return () => this.off(event, listener);
  }

  off<K extends keyof EventMap>(event: K, listener: Listener<EventMap[K]>): void {
    this.listeners[event]?.delete(listener);
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    this.listeners[event]?.forEach((l) => {
      try {
        l(payload);
      } catch (err) {
        console.error(`[eventBus] erro no listener de "${String(event)}"`, err);
      }
    });
  }

  clear(): void {
    this.listeners = {};
  }
}
