/// <reference types="vitest/config" />
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { securityHeaders } from "./config/security-headers";

export default defineConfig(({ command, mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const gatewayOrigin = env.VITE_GATEWAY_URL || undefined;
  // Vite injects inline scripts/styles in dev (React Refresh preamble, CSS HMR);
  // html.cspNonce tags them so dev keeps the strict CSP (FR-008). Build output has no inline code.
  const devNonce =
    command === "serve" && !isPreview ? randomBytes(16).toString("base64") : undefined;

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    html: devNonce ? { cspNonce: devNonce } : undefined,
    // Localhost only (register Vite note).
    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
      headers: securityHeaders({ gatewayOrigin, devNonce }),
    },
    preview: {
      host: "127.0.0.1",
      port: 4173,
      strictPort: true,
      headers: securityHeaders({ gatewayOrigin }),
    },
    build: {
      // No data: font/image URIs, so font-src/img-src 'self' hold (FR-008).
      assetsInlineLimit: 0,
      sourcemap: false,
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./vitest.setup.ts"],
      include: ["src/**/*.test.{ts,tsx}", "config/**/*.test.ts"],
      restoreMocks: true,
    },
  };
});
