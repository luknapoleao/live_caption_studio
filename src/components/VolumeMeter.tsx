/**
 * VolumeMeter
 *
 * Medidor de volume em tempo real. Recebe um nivel normalizado (0..1) e
 * desenha uma barra segmentada com gradiente verde -> amarelo -> vermelho.
 */
interface VolumeMeterProps {
  level: number;
  segments?: number;
  label?: string;
}

export function VolumeMeter({ level, segments = 24, label }: VolumeMeterProps) {
  const active = Math.round(level * segments);

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{label}</span>
          <span className="font-mono">{Math.round(level * 100)}%</span>
        </div>
      )}
      <div className="flex h-6 items-end gap-[3px]">
        {Array.from({ length: segments }).map((_, i) => {
          const ratio = i / segments;
          const on = i < active;
          const color =
            ratio > 0.85 ? "bg-danger" : ratio > 0.65 ? "bg-warn" : "bg-ok";
          return (
            <div
              key={i}
              className={`flex-1 rounded-sm transition-all duration-75 ${
                on ? color : "bg-base-600/50"
              }`}
              style={{ height: `${30 + ratio * 70}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}
