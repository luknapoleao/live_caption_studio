/**
 * HistoryList
 *
 * Lista as ultimas legendas (mais recente primeiro), com horario e status de
 * envio ao vMix.
 */
import type { CaptionEntry, OutputMode } from "@/types";
import { usesOverlayOutput, usesVmixOutput } from "@/utils/overlayUrls";

interface HistoryListProps {
  history: CaptionEntry[];
  outputMode: OutputMode;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function HistoryList({ history, outputMode }: HistoryListProps) {
  const showVmix = usesVmixOutput(outputMode);
  const showOverlay = usesOverlayOutput(outputMode);
  return (
    <div className="card flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
          Historico
        </h2>
        <span className="text-xs text-slate-500">{history.length} / 20</span>
      </div>

      <div className="scroll-thin flex-1 overflow-y-auto pr-1 flex flex-col gap-2">
        {history.length === 0 ? (
          <p className="text-sm text-slate-600 py-4 text-center">
            Nenhuma legenda ainda.
          </p>
        ) : (
          history.map((entry) => (
            <div
              key={entry.id}
              className="rounded-lg bg-base-900/50 border border-base-600/30 px-3 py-2"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span className="font-mono">{formatTime(entry.createdAt)}</span>
                <div className="flex gap-2">
                  {showVmix && (
                    <span className={entry.sentToVmix ? "text-ok" : "text-warn"}>
                      {entry.sentToVmix ? "GT OK" : "GT —"}
                    </span>
                  )}
                  {showOverlay && (
                    <span className={entry.sentToOverlay ? "text-ok" : "text-warn"}>
                      {entry.sentToOverlay ? "Overlay OK" : "Overlay —"}
                    </span>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-200">{entry.text}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
