/**
 * Logger minimalista com niveis e prefixo por modulo.
 * Centralizar o log facilita trocar por um sink (arquivo/telemetria) na v2.
 */
type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

// Em producao elevamos o nivel minimo para reduzir ruido.
const MIN_LEVEL: LogLevel = import.meta.env.DEV ? "debug" : "info";

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[MIN_LEVEL];
}

export function createLogger(scope: string) {
  const fmt = (msg: string) => `[${scope}] ${msg}`;
  return {
    debug: (msg: string, ...args: unknown[]) =>
      shouldLog("debug") && console.debug(fmt(msg), ...args),
    info: (msg: string, ...args: unknown[]) =>
      shouldLog("info") && console.info(fmt(msg), ...args),
    warn: (msg: string, ...args: unknown[]) =>
      shouldLog("warn") && console.warn(fmt(msg), ...args),
    error: (msg: string, ...args: unknown[]) =>
      shouldLog("error") && console.error(fmt(msg), ...args),
  };
}

export type Logger = ReturnType<typeof createLogger>;
