import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

const host = process.env.TAURI_DEV_HOST;

// https://vitejs.dev/config/
export default defineConfig(async () => ({
  plugins: [react()],

  // Alias "@/" -> "src/" (espelha o paths do tsconfig).
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  // Tauri espera uma porta fixa e falha se ela nao estiver disponivel.
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    /** Expoe na rede local para o Browser Source do vMix acessar /overlay. */
    host: host || true,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // Evita que o Vite observe a pasta do core Rust.
      ignored: ["**/src-tauri/**"],
    },
  },

  // Produz artefatos compativeis com o webview do Tauri.
  build: {
    target: process.env.TAURI_ENV_PLATFORM === "windows" ? "chrome105" : "safari13",
    minify: !process.env.TAURI_ENV_DEBUG ? "esbuild" : false,
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
}));
