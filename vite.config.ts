import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// @ts-expect-error process is a nodejs global
const host = process.env.TAURI_DEV_HOST;

// https://vite.dev/config/
export default defineConfig(async () => ({
  plugins: [react()],

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },

  // Resolve Node.js built-ins and external packages
  resolve: {
    alias: {
      // Make Node.js modules available
      path: 'path-browserify',
    },
  },

  // Externalize Node.js modules for Tauri
  build: {
    rollupOptions: {
      external: [
        'fs',
        'fs/promises',
        'path',
        'better-sqlite3',
        'child_process',
        'util',
        'https',
        'bindings',
      ],
    },
    // Target modern browsers
    target: 'esnext',
  },

  // Prevent Vite from trying to optimize these
  optimizeDeps: {
    exclude: [
      'better-sqlite3',
      'bindings',
      '@google/generative-ai',
      'openai',
      'cheerio',
    ],
  },

  // Define global variables
  define: {
    'process.env': {},
  },
}));
