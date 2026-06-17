/**
 * SettingsContext
 *
 * Disponibiliza as configuracoes da aplicacao e a API key para toda a arvore,
 * com carregamento e persistencia via SettingsService.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppSettings, DEFAULT_SETTINGS } from "@/types";
import { SettingsService } from "@/services";

interface SettingsContextValue {
  settings: AppSettings;
  apiKey: string;
  loaded: boolean;
  /** Atualiza campos das configuracoes em memoria (nao persiste). */
  updateSettings: (patch: Partial<AppSettings>) => void;
  /** Persiste as configuracoes atuais. */
  saveSettings: () => Promise<void>;
  /** Define e persiste a API key da OpenAI. */
  saveApiKey: (key: string) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const serviceRef = useRef(new SettingsService());
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [apiKey, setApiKey] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const service = serviceRef.current;
      const [loadedSettings, key] = await Promise.all([
        service.load(),
        service.getApiKey(),
      ]);
      if (!mounted) return;
      setSettings(loadedSettings);
      setApiKey(key);
      setLoaded(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const saveSettings = useCallback(async () => {
    await serviceRef.current.save(settings);
  }, [settings]);

  const saveApiKey = useCallback(async (key: string) => {
    await serviceRef.current.setApiKey(key);
    setApiKey(key.trim());
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, apiKey, loaded, updateSettings, saveSettings, saveApiKey }),
    [settings, apiKey, loaded, updateSettings, saveSettings, saveApiKey]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettingsContext(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettingsContext deve ser usado dentro de <SettingsProvider>.");
  }
  return ctx;
}
