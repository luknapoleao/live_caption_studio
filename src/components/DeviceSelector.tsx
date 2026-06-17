/**
 * DeviceSelector
 *
 * Seleciona o tipo de fonte de audio e o dispositivo. Itens indisponiveis
 * (ex.: loopback do sistema na v1) ficam desabilitados.
 */
import type { AudioDevice, AudioSourceKind } from "@/types";

interface DeviceSelectorProps {
  sourceKind: AudioSourceKind;
  deviceId?: string;
  devices: AudioDevice[];
  disabled?: boolean;
  onChangeKind: (kind: AudioSourceKind) => void;
  onChangeDevice: (deviceId: string) => void;
  onRefresh: () => void;
}

const KIND_LABELS: Record<AudioSourceKind, string> = {
  microphone: "Microfone",
  "input-device": "Dispositivo de entrada",
  "system-loopback": "Audio do sistema",
};

export function DeviceSelector({
  sourceKind,
  deviceId,
  devices,
  disabled,
  onChangeKind,
  onChangeDevice,
  onRefresh,
}: DeviceSelectorProps) {
  const filtered = devices.filter((d) => d.kind === sourceKind);

  return (
    <div className="flex flex-col gap-3">
      <div>
        <label className="label">Tipo de fonte</label>
        <div className="flex gap-2">
          {(Object.keys(KIND_LABELS) as AudioSourceKind[]).map((kind) => (
            <button
              key={kind}
              type="button"
              disabled={disabled}
              onClick={() => onChangeKind(kind)}
              className={`btn flex-1 ${
                sourceKind === kind ? "btn-primary" : "btn-ghost"
              }`}
            >
              {KIND_LABELS[kind]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="label">Dispositivo</label>
          <button
            type="button"
            onClick={onRefresh}
            className="text-xs text-accent-soft hover:underline"
          >
            Atualizar lista
          </button>
        </div>
        <select
          className="input"
          value={deviceId ?? ""}
          disabled={disabled}
          onChange={(e) => onChangeDevice(e.target.value)}
        >
          <option value="">Padrao do sistema</option>
          {filtered.map((d) => (
            <option key={d.id} value={d.id} disabled={!d.available}>
              {d.label}
              {!d.available ? " (indisponivel)" : ""}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
