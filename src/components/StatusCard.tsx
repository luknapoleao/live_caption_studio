/**
 * StatusCard
 *
 * Card de status generico usado no Dashboard. Mostra um titulo, um badge de
 * status e um conteudo opcional (detalhes).
 */
import type { ReactNode } from "react";
import { StatusBadge, type Tone } from "./StatusBadge";

interface StatusCardProps {
  title: string;
  tone: Tone;
  statusLabel: string;
  pulse?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
}

export function StatusCard({
  title,
  tone,
  statusLabel,
  pulse,
  icon,
  children,
}: StatusCardProps) {
  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-300">
          {icon}
          <h3 className="text-sm font-semibold uppercase tracking-wide">{title}</h3>
        </div>
        <StatusBadge tone={tone} label={statusLabel} pulse={pulse} />
      </div>
      {children && <div className="text-sm text-slate-400">{children}</div>}
    </div>
  );
}
