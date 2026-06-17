/**
 * DashboardPage
 *
 * Tela principal. Mostra:
 *  - Status da conexao com vMix, captura de audio e IA.
 *  - Medidor de volume e controle Iniciar/Parar.
 *  - Preview ao vivo (legenda atual + proxima em processamento).
 *  - Historico das ultimas 20 legendas.
 */
import { useEffect } from "react";
import type { Tone } from "@/components/StatusBadge";
import { CaptionPreview, HistoryList, StatusCard, VolumeMeter } from "@/components";
import {
  useAudioCapture,
  useCaptionHistory,
  useSettings,
  useTranscription,
  useVmix,
} from "@/hooks";

export function DashboardPage() {
  const { settings } = useSettings();
  const { audioState, volume, isRunning, start, stop } = useAudioCapture();
  const { transcriptionState, hasApiKey, model } = useTranscription();
  const { vmixState, vmixStatus, test } = useVmix();
  const { current, pending, history } = useCaptionHistory();

  // Testa a conexao com o vMix ao abrir o dashboard.
  useEffect(() => {
    test().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vmixTone: Tone =
    vmixState === "connected" ? "ok" : vmixState === "connecting" ? "info" : "danger";
  const vmixLabel =
    vmixState === "connected"
      ? "Conectado"
      : vmixState === "connecting"
        ? "Conectando..."
        : vmixState === "error"
          ? "Erro de conexao"
          : "Desconectado";

  const audioTone: Tone =
    audioState === "capturing" ? "ok" : audioState === "error" ? "danger" : "idle";
  const audioLabel =
    audioState === "capturing"
      ? "Capturando"
      : audioState === "starting"
        ? "Iniciando..."
        : audioState === "error"
          ? "Erro"
          : "Parado";

  const aiTone: Tone = !hasApiKey
    ? "warn"
    : transcriptionState === "transcribing"
      ? "info"
      : transcriptionState === "error"
        ? "danger"
        : "ok";
  const aiLabel = !hasApiKey
    ? "Sem API key"
    : transcriptionState === "transcribing"
      ? "Transcrevendo..."
      : transcriptionState === "error"
        ? "Erro"
        : "Pronta";

  const canStart = hasApiKey;

  return (
    <div className="h-full overflow-y-auto scroll-thin p-6">
      <div className="mx-auto max-w-7xl flex flex-col gap-6">
        {/* Cabecalho + controle principal */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-sm text-slate-400">
              Legendas ao vivo para vMix - modelo {model}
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
                disabled={!canStart}
                title={canStart ? "" : "Configure a API key da OpenAI primeiro"}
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

        {/* Cards de status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatusCard title="vMix" tone={vmixTone} statusLabel={vmixLabel}>
            {settings.vmixIp}:{settings.vmixPort}
            {vmixStatus?.connected && vmixStatus.version
              ? ` - v${vmixStatus.version}`
              : ""}
          </StatusCard>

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

        {/* Preview + Historico */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <CaptionPreview
              current={current}
              pending={pending}
              maxCharsPerLine={settings.maxCharsPerLine}
            />
          </div>
          <div className="lg:col-span-1 min-h-[300px] max-h-[60vh]">
            <HistoryList history={history} />
          </div>
        </div>
      </div>
    </div>
  );
}
