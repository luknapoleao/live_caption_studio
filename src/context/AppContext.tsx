/**
 * AppContext / AppProvider
 *
 * Coracao do estado global. Instancia o `CaptionPipeline`, assina seus eventos
 * e expoe dois contextos:
 *  - StatusContext: estados de audio/IA/vMix, volume e controles (start/stop).
 *  - CaptionContext: legenda atual, texto em processamento e historico.
 *
 * O provider depende das configuracoes, entao deve ficar abaixo do
 * <SettingsProvider>.
 */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AudioCaptureState,
  CaptionEntry,
  CaptionPreviewState,
  HISTORY_LIMIT,
  TranscriptionState,
  VmixConnectionState,
  VmixStatus,
} from "@/types";
import { CaptionPipeline } from "@/services";
import { useSettingsContext } from "./SettingsContext";
import { createLogger } from "@/utils/logger";

const log = createLogger("AppProvider");

interface StatusContextValue {
  audioState: AudioCaptureState;
  transcriptionState: TranscriptionState;
  vmixState: VmixConnectionState;
  vmixStatus: VmixStatus | null;
  overlayState: "offline" | "online";
  overlayClients: number;
  volume: number;
  isRunning: boolean;
  lastError: { scope: string; message: string } | null;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  checkVmix: () => Promise<VmixStatus>;
  checkOverlay: () => Promise<{ online: boolean; clients: number }>;
}

const StatusContext = createContext<StatusContextValue | null>(null);
const CaptionContext = createContext<CaptionPreviewState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { settings, loaded } = useSettingsContext();

  const pipelineRef = useRef<CaptionPipeline | null>(null);

  const [audioState, setAudioState] = useState<AudioCaptureState>("idle");
  const [transcriptionState, setTranscriptionState] = useState<TranscriptionState>("idle");
  const [vmixState, setVmixState] = useState<VmixConnectionState>("disconnected");
  const [vmixStatus, setVmixStatus] = useState<VmixStatus | null>(null);
  const [overlayState, setOverlayState] = useState<"offline" | "online">("offline");
  const [overlayClients, setOverlayClients] = useState(0);
  const [volume, setVolume] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [lastError, setLastError] = useState<{ scope: string; message: string } | null>(null);

  const [caption, setCaption] = useState<CaptionPreviewState>({
    current: null,
    pending: "",
    history: [],
  });

  // Cria o pipeline assim que as configuracoes estiverem carregadas.
  useEffect(() => {
    if (!loaded) return;
    const pipeline = new CaptionPipeline(settings);
    pipelineRef.current = pipeline;

    const offs = [
      pipeline.events.on("audioState", setAudioState),
      pipeline.events.on("transcriptionState", setTranscriptionState),
      pipeline.events.on("vmixState", setVmixState),
      pipeline.events.on("vmixStatus", setVmixStatus),
      pipeline.events.on("overlayState", setOverlayState),
      pipeline.events.on("overlayClients", setOverlayClients),
      pipeline.events.on("volume", setVolume),
      pipeline.events.on("pending", (pending) =>
        setCaption((prev) => ({ ...prev, pending }))
      ),
      pipeline.events.on("caption", (entry: CaptionEntry) =>
        setCaption((prev) => ({
          current: entry,
          pending: "",
          history: [entry, ...prev.history].slice(0, HISTORY_LIMIT),
        }))
      ),
      pipeline.events.on("error", (err) => {
        log.warn(`Erro [${err.scope}]: ${err.message}`);
        setLastError(err);
      }),
    ];

    return () => {
      offs.forEach((off) => off());
      pipeline.stop();
      pipeline.events.clear();
    };
    // Recriamos apenas quando o pipeline ainda nao existe (loaded muda 1x).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // Propaga mudancas de configuracao para o pipeline sem recria-lo.
  useEffect(() => {
    pipelineRef.current?.updateSettings(settings);
  }, [settings]);

  const status = useMemo<StatusContextValue>(
    () => ({
      audioState,
      transcriptionState,
      vmixState,
      vmixStatus,
      overlayState,
      overlayClients,
      volume,
      isRunning,
      lastError,
      start: async () => {
        setLastError(null);
        await pipelineRef.current?.start();
        setIsRunning(pipelineRef.current?.isRunning() ?? false);
      },
      stop: async () => {
        await pipelineRef.current?.stop();
        setIsRunning(false);
      },
      checkVmix: async () => {
        const result = await pipelineRef.current?.checkVmix();
        return result ?? { connected: false, inputs: [] };
      },
      checkOverlay: async () => {
        const result = await pipelineRef.current?.checkOverlay();
        return result ?? { online: false, clients: 0 };
      },
    }),
    [
      audioState,
      transcriptionState,
      vmixState,
      vmixStatus,
      overlayState,
      overlayClients,
      volume,
      isRunning,
      lastError,
    ]
  );

  return (
    <StatusContext.Provider value={status}>
      <CaptionContext.Provider value={caption}>{children}</CaptionContext.Provider>
    </StatusContext.Provider>
  );
}

export function useStatusContext(): StatusContextValue {
  const ctx = useContext(StatusContext);
  if (!ctx) throw new Error("useStatusContext deve ser usado dentro de <AppProvider>.");
  return ctx;
}

export function useCaptionContext(): CaptionPreviewState {
  const ctx = useContext(CaptionContext);
  if (!ctx) throw new Error("useCaptionContext deve ser usado dentro de <AppProvider>.");
  return ctx;
}
