/**
 * SettingsPage
 *
 * Formulario de configuracoes: vMix, OpenAI/IA, audio e exibicao. Salva
 * localmente via SettingsService (Tauri Store ou localStorage).
 */
import { useEffect, useState } from "react";
import type {
  AudioSourceKind,
  OutputMode,
  OverlayBackgroundMode,
  OverlayPosition,
  SupportedLanguage,
  TranscriptionModel,
  VmixStatus,
} from "@/types";
import { useSettings, useVmix, useAudioCapture, useOverlay } from "@/hooks";
import { StatusBadge } from "@/components";
import { usesVmixOutput, usesOverlayOutput } from "@/utils/overlayUrls";

const LANGUAGES: { value: SupportedLanguage; label: string }[] = [
  { value: "pt", label: "Portugues" },
  { value: "en", label: "Ingles" },
  { value: "es", label: "Espanhol" },
  { value: "fr", label: "Frances" },
  { value: "de", label: "Alemao" },
  { value: "it", label: "Italiano" },
  { value: "auto", label: "Detectar automaticamente" },
];

const MODELS: { value: TranscriptionModel; label: string }[] = [
  { value: "whisper-1", label: "whisper-1 (padrao)" },
  { value: "gpt-4o-transcribe", label: "gpt-4o-transcribe" },
  { value: "gpt-4o-mini-transcribe", label: "gpt-4o-mini-transcribe" },
];

const OUTPUT_MODES: { value: OutputMode; label: string }[] = [
  { value: "vmix-gt", label: "Modulo A — GT Title (API vMix)" },
  { value: "web-overlay", label: "Modulo B — Overlay Web (Browser Source)" },
  { value: "both", label: "Ambos os modulos" },
];

const SOURCE_KINDS: { value: AudioSourceKind; label: string }[] = [
  { value: "microphone", label: "Microfone" },
  { value: "input-device", label: "Dispositivo de entrada" },
  { value: "system-loopback", label: "Audio do sistema (v2)" },
];

export function SettingsPage() {
  const { settings, apiKey, updateSettings, saveSettings, saveApiKey } = useSettings();
  const { test, checking } = useVmix();
  const { devices, refreshDevices } = useAudioCapture();

  const { overlayUrl } = useOverlay();
  const [localApiKey, setLocalApiKey] = useState(apiKey);
  const [saved, setSaved] = useState(false);
  const [testResult, setTestResult] = useState<VmixStatus | null>(null);

  useEffect(() => setLocalApiKey(apiKey), [apiKey]);

  const handleSave = async () => {
    await Promise.all([saveSettings(), saveApiKey(localApiKey)]);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTest = async () => {
    // Garante que o pipeline use os valores atuais antes de testar.
    await saveSettings();
    const result = await test();
    setTestResult(result);
  };

  const sourceDevices = devices.filter((d) => d.kind === settings.audioSourceKind);

  return (
    <div className="h-full overflow-y-auto scroll-thin p-6">
      <div className="mx-auto max-w-3xl flex flex-col gap-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Configuracoes</h1>
            <p className="text-sm text-slate-400">
              Conexao com vMix, IA de transcricao e captura de audio.
            </p>
          </div>
          <button className="btn-primary" onClick={handleSave}>
            {saved ? "Salvo!" : "Salvar"}
          </button>
        </header>

        {/* Modo de saida */}
        <section className="card flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Modo de saida</h2>
          <div>
            <label className="label">Modulo ativo</label>
            <select
              className="input"
              value={settings.outputMode}
              onChange={(e) =>
                updateSettings({ outputMode: e.target.value as OutputMode })
              }
            >
              {OUTPUT_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">
              <strong>Modulo A:</strong> envia texto ao GT Title via API HTTP do vMix.
              <br />
              <strong>Modulo B:</strong> exibe legenda em pagina web para Browser Source +
              Color Key.
            </p>
          </div>
        </section>

        {/* vMix — Modulo A */}
        {usesVmixOutput(settings.outputMode) && (
        <section className="card flex flex-col gap-4">
          <h2 className="text-lg font-semibold">vMix — Modulo A (GT Title)</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Endereco IP</label>
              <input
                className="input"
                value={settings.vmixIp}
                onChange={(e) => updateSettings({ vmixIp: e.target.value })}
                placeholder="127.0.0.1"
              />
            </div>
            <div>
              <label className="label">Porta</label>
              <input
                className="input"
                type="number"
                value={settings.vmixPort}
                onChange={(e) => updateSettings({ vmixPort: Number(e.target.value) })}
                placeholder="8088"
              />
            </div>
            <div>
              <label className="label">Input (numero ou nome)</label>
              <input
                className="input"
                value={settings.vmixInput}
                onChange={(e) => updateSettings({ vmixInput: e.target.value })}
                placeholder="1"
              />
            </div>
            <div>
              <label className="label">Tipo de campo</label>
              <select
                className="input"
                value={settings.vmixFieldKind}
                onChange={(e) =>
                  updateSettings({ vmixFieldKind: e.target.value as "text" | "gt-title" })
                }
              >
                <option value="text">Campo de texto</option>
                <option value="gt-title">GT Title</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Nome do campo (SelectedName)</label>
              <input
                className="input"
                value={settings.vmixField}
                onChange={(e) => updateSettings({ vmixField: e.target.value })}
                placeholder="Headline.Text"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="btn-ghost" onClick={handleTest} disabled={checking}>
              {checking ? "Testando..." : "Testar conexao"}
            </button>
            {testResult && (
              <StatusBadge
                tone={testResult.connected ? "ok" : "danger"}
                label={
                  testResult.connected
                    ? `Conectado${testResult.version ? ` (v${testResult.version})` : ""}`
                    : `Falha: ${testResult.error ?? "sem resposta"}`
                }
              />
            )}
          </div>

          {testResult?.connected && testResult.inputs.length > 0 && (
            <p className="text-xs text-slate-500">
              {testResult.inputs.length} inputs detectados.
            </p>
          )}
        </section>
        )}

        {/* Overlay Web — Modulo B */}
        {usesOverlayOutput(settings.outputMode) && (
        <section className="card flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Overlay Web — Modulo B (Browser Source)</h2>

          <div className="rounded-lg bg-base-900/60 border border-accent/30 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-slate-500 mb-1">
              URL para o Browser Source do vMix
            </p>
            <code className="text-sm text-accent-soft break-all">{overlayUrl}</code>
            <p className="mt-2 text-xs text-slate-500">
              No vMix: Add Input → Browser → cole a URL acima. Resolucao recomendada: 1920×1080.
              {settings.overlay.backgroundMode === "chroma" &&
                " Aplique Color Key na cor de fundo configurada abaixo."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Host do servidor overlay</label>
              <input
                className="input"
                value={settings.overlayServerHost}
                onChange={(e) => updateSettings({ overlayServerHost: e.target.value })}
                placeholder="127.0.0.1"
              />
            </div>
            <div>
              <label className="label">Porta do servidor (WebSocket)</label>
              <input
                className="input"
                type="number"
                value={settings.overlayServerPort}
                onChange={(e) =>
                  updateSettings({ overlayServerPort: Number(e.target.value) })
                }
                placeholder="3001"
              />
            </div>
            <div>
              <label className="label">Host da pagina overlay (IP na rede)</label>
              <input
                className="input"
                value={settings.overlayPageHost}
                onChange={(e) => updateSettings({ overlayPageHost: e.target.value })}
                placeholder="192.168.x.x (vazio = auto)"
              />
            </div>
            <div>
              <label className="label">Porta da pagina overlay</label>
              <input
                className="input"
                type="number"
                value={settings.overlayPagePort}
                onChange={(e) =>
                  updateSettings({ overlayPagePort: Number(e.target.value) })
                }
                placeholder="1420"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Fundo do overlay</label>
              <select
                className="input"
                value={settings.overlay.backgroundMode}
                onChange={(e) =>
                  updateSettings({
                    overlay: {
                      ...settings.overlay,
                      backgroundMode: e.target.value as OverlayBackgroundMode,
                    },
                  })
                }
              >
                <option value="chroma">Chroma key (verde — Color Key no vMix)</option>
                <option value="transparent">Transparente (sem Color Key)</option>
              </select>
            </div>
            <div>
              <label className="label">Cor chroma key</label>
              <input
                className="input"
                type="color"
                value={settings.overlay.chromaColor}
                onChange={(e) =>
                  updateSettings({
                    overlay: { ...settings.overlay, chromaColor: e.target.value },
                  })
                }
                disabled={settings.overlay.backgroundMode === "transparent"}
              />
            </div>
            <div>
              <label className="label">Tamanho da fonte (px)</label>
              <input
                className="input"
                type="number"
                value={settings.overlay.fontSizePx}
                onChange={(e) =>
                  updateSettings({
                    overlay: {
                      ...settings.overlay,
                      fontSizePx: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="label">Cor do texto</label>
              <input
                className="input"
                type="color"
                value={settings.overlay.textColor}
                onChange={(e) =>
                  updateSettings({
                    overlay: { ...settings.overlay, textColor: e.target.value },
                  })
                }
              />
            </div>
            <div>
              <label className="label">Posicao vertical</label>
              <select
                className="input"
                value={settings.overlay.position}
                onChange={(e) =>
                  updateSettings({
                    overlay: {
                      ...settings.overlay,
                      position: e.target.value as OverlayPosition,
                    },
                  })
                }
              >
                <option value="bottom">Inferior</option>
                <option value="center">Centro</option>
                <option value="top">Superior</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.overlay.textShadow}
                  onChange={(e) =>
                    updateSettings({
                      overlay: {
                        ...settings.overlay,
                        textShadow: e.target.checked,
                      },
                    })
                  }
                />
                Sombra no texto
              </label>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Inicie o servidor overlay com: <code className="text-accent-soft">npm run server:dev</code>
            {" "}ou <code className="text-accent-soft">npm run dev:all</code>
          </p>
        </section>
        )}

        {/* IA / Transcricao */}
        <section className="card flex flex-col gap-4">
          <h2 className="text-lg font-semibold">IA / Transcricao</h2>
          <div>
            <label className="label">OpenAI API Key</label>
            <input
              className="input font-mono"
              type="password"
              value={localApiKey}
              onChange={(e) => setLocalApiKey(e.target.value)}
              placeholder="sk-..."
            />
            <p className="mt-1 text-xs text-slate-500">
              Armazenada localmente, separada das demais configuracoes.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Idioma de transcricao</label>
              <select
                className="input"
                value={settings.language}
                onChange={(e) =>
                  updateSettings({ language: e.target.value as SupportedLanguage })
                }
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Modelo de IA</label>
              <select
                className="input"
                value={settings.model}
                onChange={(e) =>
                  updateSettings({ model: e.target.value as TranscriptionModel })
                }
              >
                {MODELS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Audio */}
        <section className="card flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Audio</h2>
            <button
              className="text-xs text-accent-soft hover:underline"
              onClick={refreshDevices}
            >
              Atualizar dispositivos
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Fonte de audio</label>
              <select
                className="input"
                value={settings.audioSourceKind}
                onChange={(e) =>
                  updateSettings({
                    audioSourceKind: e.target.value as AudioSourceKind,
                    audioDeviceId: undefined,
                  })
                }
              >
                {SOURCE_KINDS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Dispositivo</label>
              <select
                className="input"
                value={settings.audioDeviceId ?? ""}
                onChange={(e) =>
                  updateSettings({ audioDeviceId: e.target.value || undefined })
                }
              >
                <option value="">Padrao do sistema</option>
                {sourceDevices.map((d) => (
                  <option key={d.id} value={d.id} disabled={!d.available}>
                    {d.label}
                    {!d.available ? " (indisponivel)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Exibicao / Pipeline */}
        <section className="card flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Exibicao</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Intervalo de atualizacao (ms)</label>
              <input
                className="input"
                type="number"
                value={settings.updateIntervalMs}
                onChange={(e) =>
                  updateSettings({ updateIntervalMs: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label">Max. caracteres por linha</label>
              <input
                className="input"
                type="number"
                value={settings.maxCharsPerLine}
                onChange={(e) =>
                  updateSettings({ maxCharsPerLine: Number(e.target.value) })
                }
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
