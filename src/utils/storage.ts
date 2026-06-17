/**
 * Camada de persistencia local com duas implementacoes:
 *  - Tauri Store (quando rodando dentro do app desktop).
 *  - localStorage (fallback para `npm run dev` no navegador).
 *
 * A deteccao e feita em runtime para que o mesmo codigo funcione nos dois
 * ambientes sem alteracao.
 */
import { createLogger } from "./logger";

const log = createLogger("storage");

export interface KeyValueStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  save(): Promise<void>;
}

/** Detecta se estamos dentro do runtime Tauri. */
function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Implementacao baseada no localStorage do navegador. */
class LocalStorageStore implements KeyValueStore {
  constructor(private namespace: string) {}

  private k(key: string): string {
    return `${this.namespace}:${key}`;
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = localStorage.getItem(this.k(key));
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    localStorage.setItem(this.k(key), JSON.stringify(value));
  }

  async save(): Promise<void> {
    // localStorage e sincrono; nada a fazer.
  }
}

/** Implementacao baseada no plugin-store do Tauri. */
class TauriStore implements KeyValueStore {
  // O store real e carregado dinamicamente para nao quebrar no navegador.
  private storePromise: Promise<{
    get: (k: string) => Promise<unknown>;
    set: (k: string, v: unknown) => Promise<void>;
    save: () => Promise<void>;
  }>;

  constructor(filename: string) {
    this.storePromise = import("@tauri-apps/plugin-store").then(({ load }) =>
      load(filename)
    );
  }

  async get<T>(key: string): Promise<T | null> {
    const store = await this.storePromise;
    const value = await store.get(key);
    return (value as T) ?? null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    const store = await this.storePromise;
    await store.set(key, value);
  }

  async save(): Promise<void> {
    const store = await this.storePromise;
    await store.save();
  }
}

let instance: KeyValueStore | null = null;

/** Retorna o store apropriado para o ambiente atual (singleton). */
export function getStore(): KeyValueStore {
  if (instance) return instance;
  if (isTauri()) {
    log.info("Usando Tauri Store para persistencia.");
    instance = new TauriStore("settings.json");
  } else {
    log.info("Usando localStorage (modo navegador/dev).");
    instance = new LocalStorageStore("live-caption-studio");
  }
  return instance;
}
