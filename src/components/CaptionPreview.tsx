/**
 * CaptionPreview
 *
 * Painel central de preview: mostra a ultima legenda exibida (grande, estilo
 * "on-air") e o texto da proxima legenda em processamento.
 */
import type { CaptionEntry } from "@/types";

interface CaptionPreviewProps {
  current: CaptionEntry | null;
  pending: string;
  maxCharsPerLine: number;
}

function splitLines(text: string, max: number): string[] {
  if (!text) return [];
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (!line) line = w;
    else if (line.length + 1 + w.length <= max) line += ` ${w}`;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function CaptionPreview({ current, pending, maxCharsPerLine }: CaptionPreviewProps) {
  const lines = current ? splitLines(current.text, maxCharsPerLine) : [];

  return (
    <div className="card flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
          Preview ao vivo
        </h2>
        {current && (
          <span className="text-xs text-slate-500">
            {current.sentToVmix ? "Enviada ao vMix" : "Nao enviada"}
          </span>
        )}
      </div>

      {/* Legenda atual (estilo on-air) */}
      <div className="min-h-[140px] rounded-xl bg-black/60 border border-base-600/60 flex items-center justify-center p-6">
        {lines.length > 0 ? (
          <div className="text-center">
            {lines.map((l, i) => (
              <p
                key={i}
                className="text-2xl md:text-3xl font-semibold leading-tight text-white drop-shadow"
              >
                {l}
              </p>
            ))}
          </div>
        ) : (
          <p className="text-slate-600 text-lg">Aguardando legenda...</p>
        )}
      </div>

      {/* Proxima legenda em processamento */}
      <div className="rounded-lg bg-base-900/60 border border-base-600/40 px-4 py-3">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-500 mb-1">
          <span>Em processamento</span>
          {pending && (
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
          )}
        </div>
        <p className="text-sm text-slate-300 min-h-[20px] italic">
          {pending || "—"}
        </p>
      </div>
    </div>
  );
}
