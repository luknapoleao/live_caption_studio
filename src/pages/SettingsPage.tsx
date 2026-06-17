/**
 * SettingsPage
 *
 * Formulario de configuracoes: vMix, OpenAI/IA, audio e exibicao. Salva
 * localmente via SettingsService (Tauri Store ou localStorage).
 */
import { useEffect, useState } from "react";
import type {
  AudioSourceKind,
  SupportedLanguage,
  TranscriptionModel,
  VmixStatus,
} from "@/types";
import { useSettings, useVmix, useAudioCapture } from "@/hooks";
import { StatusBadge } from "@/components";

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

const SOURCE_KINDS: { value: AudioSourceKind; label: string }[] = [
  { value: "microphone", label: "Microfone" },
  { value: "input-device", label: "Dispositivo de entrada" },
  { value: "system-loopback", label: "Audio do sistema (v2)" },
];

export function SettingsPage() {
  const { settings, apiKey, updateSettings, saveSettings, saveApiKey } = useSettings();
  const { test, checking } = useVmix();
  const { devices, refreshDevices } = useAudioCapture();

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

        {/* vMix */}
        <section className="card flex flex-col gap-4">
          <h2 className="text-lg font-semibold">vMix</h2>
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
