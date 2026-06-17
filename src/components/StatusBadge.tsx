/**
 * StatusBadge
 *
 * Indicador visual de status com ponto colorido e rotulo. Reutilizado nos
 * cards do Dashboard (vMix, audio, IA).
 */
type Tone = "ok" | "warn" | "danger" | "idle" | "info";

const TONE_CLASSES: Record<Tone, { dot: string; text: string }> = {
  ok: { dot: "bg-ok", text: "text-ok" },
  warn: { dot: "bg-warn", text: "text-warn" },
  danger: { dot: "bg-danger", text: "text-danger" },
  info: { dot: "bg-accent", text: "text-accent-soft" },
  idle: { dot: "bg-slate-500", text: "text-slate-400" },
};

interface StatusBadgeProps {
  tone: Tone;
  label: string;
  pulse?: boolean;
}

export function StatusBadge({ tone, label, pulse }: StatusBadgeProps) {
  const cls = TONE_CLASSES[tone];
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative flex h-2.5 w-2.5">
        {pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${cls.dot}`}
          />
        )}
        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${cls.dot}`} />
      </span>
      <span className={`text-sm font-medium ${cls.text}`}>{label}</span>
    </span>
  );
}

export type { Tone };
