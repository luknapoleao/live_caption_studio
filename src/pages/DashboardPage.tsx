/**
 * DashboardPage
 *
 * Tela principal com status dos dois modulos (GT Title + Overlay Web),
 * preview ao vivo e historico.
 */
import { useEffect } from "react";
import type { Tone } from "@/components/StatusBadge";
import { CaptionPreview, HistoryList, StatusCard, VolumeMeter } from "@/components";
import {
  useAudioCapture,
  useCaptionHistory,
  useOverlay,
  useSettings,
  useTranscription,
  useVmix,
} from "@/hooks";
import { usesOverlayOutput, usesVmixOutput } from "@/utils/overlayUrls";

const OUTPUT_LABELS = {
  "vmix-gt": "Modulo A (GT Title)",
  "web-overlay": "Modulo B (Overlay Web)",
  both: "Modulos A + B",
};

export function DashboardPage() {
  const { settings } = useSettings();
  const { audioState, volume, isRunning, start, stop } = useAudioCapture();
  const { transcriptionState, hasApiKey, model } = useTranscription();
  const { vmixState, vmixStatus, test } = useVmix();
  const { overlayState, overlayClients, overlayUrl, refresh } = useOverlay();
  const { current, pending, history } = useCaptionHistory();

  const showVmix = usesVmixOutput(settings.outputMode);
  const showOverlay = usesOverlayOutput(settings.outputMode);

  useEffect(() => {
    if (showVmix) test().catch(() => undefined);
    if (showOverlay) refresh().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showVmix, showOverlay]);

  const vmixTone: Tone =
    !showVmix ? "idle" :
    vmixState === "connected" ? "ok" : vmixState === "connecting" ? "info" : "danger";
  const vmixLabel =
    !showVmix ? "Desativado" :
    vmixState === "connected" ? "Conectado" :
    vmixState === "connecting" ? "Conectando..." :
    vmixState === "error" ? "Erro" : "Desconectado";

  const overlayTone: Tone =
    !showOverlay ? "idle" :
    overlayState === "online" ? "ok" : "danger";
  const overlayLabel =
    !showOverlay ? "Desativado" :
    overlayState === "online"
      ? `Online (${overlayClients} overlay${overlayClients !== 1 ? "s" : ""})`
      : "Servidor offline";

  const audioTone: Tone =
    audioState === "capturing" ? "ok" : audioState === "error" ? "danger" : "idle";
  const audioLabel =
    audioState === "capturing" ? "Capturando" :
    audioState === "starting" ? "Iniciando..." :
    audioState === "error" ? "Erro" : "Parado";

  const aiTone: Tone = !hasApiKey ? "warn" :
    transcriptionState === "transcribing" ? "info" :
    transcriptionState === "error" ? "danger" : "ok";
  const aiLabel = !hasApiKey ? "Sem API key" :
    transcriptionState === "transcribing" ? "Transcrevendo..." :
    transcriptionState === "error" ? "Erro" : "Pronta";

  return (
    <div className="h-full overflow-y-auto scroll-thin p-6">
      <div className="mx-auto max-w-7xl flex flex-col gap-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-sm text-slate-400">
              {OUTPUT_LABELS[settings.outputMode]} — modelo {model}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {isRunning ? (
              <button className="btn bg-danger hover:bg-red-500 text-white" onClick={stop}>
                Parar captura
              </button>
            ) : (
              <button
                className="btn-primary"
                onClick={start}
                disabled={!hasApiKey}
                title={hasApiKey ? "" : "Configure a API key da OpenAI primeiro"}
              >
                Iniciar captura
              </button>
            )}
          </div>
        </header>

        {!hasApiKey && (
          <div className="card border-warn/40 bg-warn/10 text-warn text-sm">
            Configure sua OpenAI API Key em Configuracoes para iniciar a transcricao.
          </div>
        )}

        {showOverlay && overlayState === "offline" && (
          <div className="card border-warn/40 bg-warn/10 text-warn text-sm">
            Servidor de overlay offline. Rode{" "}
            <code className="font-mono">npm run dev:all</code> ou{" "}
            <code className="font-mono">npm run server:dev</code> em outro terminal.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {showVmix && (
            <StatusCard title="Modulo A — vMix" tone={vmixTone} statusLabel={vmixLabel}>
              {settings.vmixIp}:{settings.vmixPort}
              {vmixStatus?.connected && vmixStatus.version ? ` — v${vmixStatus.version}` : ""}
            </StatusCard>
          )}

          {showOverlay && (
            <StatusCard title="Modulo B — Overlay" tone={overlayTone} statusLabel={overlayLabel}>
              <p className="text-xs break-all font-mono text-slate-500">{overlayUrl}</p>
            </StatusCard>
          )}

          <StatusCard
            title="Captura de Audio"
            tone={audioTone}
            statusLabel={audioLabel}
            pulse={audioState === "capturing"}
          >
            <VolumeMeter level={volume} label="Volume de entrada" />
          </StatusCard>

          <StatusCard
            title="IA (Transcricao)"
            tone={aiTone}
            statusLabel={aiLabel}
            pulse={transcriptionState === "transcribing"}
          >
            Modelo: {model}
          </StatusCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <CaptionPreview
              current={current}
              pending={pending}
              maxCharsPerLine={settings.maxCharsPerLine}
              outputMode={settings.outputMode}
            />
          </div>
          <div className="lg:col-span-1 min-h-[300px] max-h-[60vh]">
            <HistoryList history={history} outputMode={settings.outputMode} />
          </div>
        </div>
      </div>
    </div>
  );
}
