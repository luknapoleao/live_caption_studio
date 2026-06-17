/**
 * Servidor Node de overlay — broadcast WebSocket para Browser Source do vMix.
 *
 * Responsabilidades:
 *  - Receber legendas via REST (POST /api/caption) do CaptionPipeline.
 *  - Manter estado atual e retransmitir via WebSocket para paginas /overlay.
 *  - Expor status e health check.
 *
 * Rodar: npm run server:dev
 */
import express from "express";
import cors from "cors";
import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.OVERLAY_PORT ?? 3001);

/** Configuracoes visuais padrao do overlay. */
const DEFAULT_OVERLAY = {
  backgroundMode: "chroma" as const,
  chromaColor: "#00FF00",
  fontSizePx: 48,
  textColor: "#FFFFFF",
  textShadow: true,
  position: "bottom" as const,
  fontFamily: "Inter, Arial, sans-serif",
};

interface CaptionState {
  current: string;
  pending: string;
  lines: string[];
  overlaySettings: typeof DEFAULT_OVERLAY;
}

let state: CaptionState = {
  current: "",
  pending: "",
  lines: [],
  overlaySettings: { ...DEFAULT_OVERLAY },
};

const app = express();
app.use(cors());
app.use(express.json());

/** Lista de clientes WebSocket (paginas /overlay conectadas). */
const clients = new Set<WebSocket>();

function broadcast(message: unknown): void {
  const data = JSON.stringify(message);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

/** Health check. */
app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "live-caption-overlay" });
});

/** Status do servidor e quantidade de overlays conectados. */
app.get("/api/status", (_req, res) => {
  res.json({
    online: true,
    clients: clients.size,
    current: state.current,
    pending: state.pending,
  });
});

/** Recebe atualizacao de legenda do dashboard/pipeline. */
app.post("/api/caption", (req, res) => {
  const { current, pending, lines, overlaySettings } = req.body ?? {};
  if (typeof current === "string") state.current = current;
  if (typeof pending === "string") state.pending = pending;
  if (Array.isArray(lines)) state.lines = lines;
  if (overlaySettings) state.overlaySettings = { ...state.overlaySettings, ...overlaySettings };

  broadcast({ type: "caption", ...state });
  res.json({ ok: true, clients: clients.size });
});

/** Atualiza configuracoes visuais do overlay. */
app.post("/api/overlay-settings", (req, res) => {
  state.overlaySettings = { ...state.overlaySettings, ...req.body };
  broadcast({ type: "settings", overlaySettings: state.overlaySettings });
  res.json({ ok: true });
});

/** Limpa legenda (util ao parar captura). */
app.post("/api/clear", (_req, res) => {
  state.current = "";
  state.pending = "";
  state.lines = [];
  broadcast({ type: "caption", ...state });
  res.json({ ok: true });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

wss.on("connection", (ws) => {
  clients.add(ws);
  // Envia estado completo ao conectar (overlay recebe legenda atual imediatamente).
  ws.send(JSON.stringify({ type: "init", ...state }));

  ws.on("close", () => clients.delete(ws));
  ws.on("error", () => clients.delete(ws));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[overlay-server] Rodando em http://0.0.0.0:${PORT}`);
  console.log(`[overlay-server] WebSocket: ws://0.0.0.0:${PORT}/ws`);
});
