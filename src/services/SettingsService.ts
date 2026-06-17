/**
 * SettingsService
 *
 * Responsavel por carregar, validar e persistir as configuracoes da aplicacao.
 * A API key da OpenAI e guardada em chave separada do restante das configs.
 */
import { AppSettings, DEFAULT_SETTINGS } from "@/types";
import { getStore, type KeyValueStore } from "@/utils/storage";
import { createLogger } from "@/utils/logger";

const log = createLogger("SettingsService");

const SETTINGS_KEY = "app-settings";
const API_KEY_KEY = "openai-api-key";

export class SettingsService {
  private store: KeyValueStore;

  constructor(store: KeyValueStore = getStore()) {
    this.store = store;
  }

  /** Carrega as configuracoes, mesclando com os defaults para campos novos. */
  async load(): Promise<AppSettings> {
    try {
      const saved = await this.store.get<Partial<AppSettings>>(SETTINGS_KEY);
      const merged: AppSettings = {
        ...DEFAULT_SETTINGS,
        ...(saved ?? {}),
        overlay: { ...DEFAULT_SETTINGS.overlay, ...(saved?.overlay ?? {}) },
      };
      return this.sanitize(merged);
    } catch (err) {
      log.error("Falha ao carregar configuracoes, usando padroes.", err);
      return { ...DEFAULT_SETTINGS };
    }
  }

  /** Persiste as configuracoes. */
  async save(settings: AppSettings): Promise<void> {
    const clean = this.sanitize(settings);
    await this.store.set(SETTINGS_KEY, clean);
    await this.store.save();
    log.info("Configuracoes salvas.");
  }

  /** Le a API key da OpenAI (separada das configs comuns). */
  async getApiKey(): Promise<string> {
    const key = await this.store.get<string>(API_KEY_KEY);
    return key ?? "";
  }

  /** Persiste a API key da OpenAI. */
  async setApiKey(key: string): Promise<void> {
    await this.store.set(API_KEY_KEY, key.trim());
    await this.store.save();
  }

  /** Garante limites validos para campos numericos. */
  private sanitize(s: AppSettings): AppSettings {
    return {
      ...s,
      vmixPort: clamp(s.vmixPort, 1, 65535),
      overlayServerPort: clamp(s.overlayServerPort, 1, 65535),
      overlayPagePort: clamp(s.overlayPagePort, 1, 65535),
      updateIntervalMs: clamp(s.updateIntervalMs, 200, 10000),
      maxCharsPerLine: clamp(s.maxCharsPerLine, 10, 200),
      overlay: {
        ...s.overlay,
        fontSizePx: clamp(s.overlay?.fontSizePx ?? 48, 16, 120),
      },
    };
  }
}

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}
