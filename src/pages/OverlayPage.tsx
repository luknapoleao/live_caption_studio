/**
 * OverlayPage
 *
 * Pagina fullscreen consumida pelo Browser Source do vMix.
 * Conecta via WebSocket ao servidor Node e exibe legendas com:
 *  - fundo transparente (quando suportado pelo browser do vMix), ou
 *  - fundo chroma key (#00FF00) para Color Key no vMix.
 *
 * URL para o vMix: http://IP-DO-PC:1420/overlay
 */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import type { OverlayCaptionState, OverlayDisplaySettings } from "@/types";
import { DEFAULT_OVERLAY_SETTINGS } from "@/types/overlay";

const DEFAULT_WS_PORT = 3001;

function positionStyle(position: OverlayDisplaySettings["position"]): CSSProperties {
  switch (position) {
    case "top":
      return { top: "8%", bottom: "auto" };
    case "center":
      return { top: "50%", bottom: "auto", transform: "translateY(-50%)" };
    case "bottom":
    default:
      return { bottom: "8%", top: "auto" };
  }
}

export function OverlayPage() {
  const [params] = useSearchParams();
  const wsHost = params.get("host") ?? window.location.hostname;
  const wsPort = params.get("port") ?? String(DEFAULT_WS_PORT);

  const wsUrl = useMemo(
    () => `ws://${wsHost}:${wsPort}/ws`,
    [wsHost, wsPort]
  );

  const [state, setState] = useState<OverlayCaptionState>({
    current: "",
    pending: "",
    lines: [],
    overlaySettings: DEFAULT_OVERLAY_SETTINGS,
  });
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.background = "transparent";
    document.body.style.overflow = "hidden";
    const root = document.getElementById("root");
    if (root) {
      root.style.height = "100vh";
      root.style.width = "100vw";
    }
    return () => {
      document.body.style.background = "";
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let retryTimer = 0;
    let closed = false;

    const connect = () => {
      ws = new WebSocket(wsUrl);

      ws.onopen = () => setConnected(true);

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as {
            type: string;
            current?: string;
            pending?: string;
            lines?: string[];
            overlaySettings?: OverlayDisplaySettings;
          };

          if (msg.type === "init" || msg.type === "caption") {
            setState((prev) => ({
              current: msg.current ?? prev.current,
              pending: msg.pending ?? prev.pending,
              lines: msg.lines ?? prev.lines,
              overlaySettings: msg.overlaySettings ?? prev.overlaySettings,
            }));
          }
          if (msg.type === "settings" && msg.overlaySettings) {
            setState((prev) => ({
              ...prev,
              overlaySettings: { ...prev.overlaySettings, ...msg.overlaySettings },
            }));
          }
        } catch {
          // Ignora mensagens invalidas.
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closed) retryTimer = window.setTimeout(connect, 2000);
      };

      ws.onerror = () => ws?.close();
    };

    connect();

    return () => {
      closed = true;
      clearTimeout(retryTimer);
      ws?.close();
    };
  }, [wsUrl]);

  const { overlaySettings, lines, pending, current } = state;
  const displayLines =
    lines.length > 0 ? lines : current ? [current] : [];

  const bg =
    overlaySettings.backgroundMode === "transparent"
      ? "transparent"
      : overlaySettings.chromaColor;

  return (
    <div
      className="overlay-root"
      style={{
        margin: 0,
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        background: bg,
        position: "relative",
      }}
    >
      {/* Indicador de conexao (canto superior direito, pequeno) */}
      <div
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          width: 10,
          height: 10,
          borderRadius: "50%",
          background: connected ? "#22c55e" : "#ef4444",
          opacity: 0.7,
        }}
        title={connected ? "Conectado" : "Desconectado"}
      />

      {/* Area de legenda */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          width: "100%",
          textAlign: "center",
          padding: "0 5%",
          ...positionStyle(overlaySettings.position),
        }}
      >
        {displayLines.map((line, i) => (
          <p
            key={i}
            style={{
              margin: "0.15em 0",
              fontSize: overlaySettings.fontSizePx,
              fontFamily: overlaySettings.fontFamily,
              color: overlaySettings.textColor,
              fontWeight: 700,
              lineHeight: 1.2,
              textShadow: overlaySettings.textShadow
                ? "2px 2px 6px rgba(0,0,0,0.85)"
                : "none",
            }}
          >
            {line}
          </p>
        ))}

        {pending && (
          <p
            style={{
              marginTop: "0.4em",
              fontSize: overlaySettings.fontSizePx * 0.75,
              fontFamily: overlaySettings.fontFamily,
              color: overlaySettings.textColor,
              opacity: 0.65,
              fontStyle: "italic",
              textShadow: overlaySettings.textShadow
                ? "1px 1px 4px rgba(0,0,0,0.7)"
                : "none",
            }}
          >
            {pending}
          </p>
        )}
      </div>
    </div>
  );
}
