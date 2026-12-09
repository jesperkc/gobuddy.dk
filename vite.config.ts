import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { TanStackRouterVite } from "@tanstack/router-vite-plugin";
import svgr from "vite-plugin-svgr";
import { sentryVitePlugin } from "@sentry/bundler-plugins/vite";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    svgr({
      svgrOptions: {
        // svgr options
      },
    }),
    TanStackRouterVite({
      routesDirectory: "./app/routes",
      generatedRouteTree: "./app/routeTree.gen.ts",
    }),
    // Uploads source maps so production stack traces in Sentry are readable.
    // Only runs when SENTRY_AUTH_TOKEN is set (the Netlify build); the maps
    // are deleted after upload so they are never served to browsers.
    // Keep this plugin last.
    ...(process.env.SENTRY_AUTH_TOKEN
      ? [
          sentryVitePlugin({
            org: "gobuddy-u0",
            project: "gobuddy-frontend",
            authToken: process.env.SENTRY_AUTH_TOKEN,
            release: { name: process.env.COMMIT_REF },
            sourcemaps: { filesToDeleteAfterUpload: ["./dist/**/*.map"] },
            telemetry: false,
          }),
        ]
      : []),
  ],
  build: {
    sourcemap: process.env.SENTRY_AUTH_TOKEN ? "hidden" : false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "~": path.resolve(__dirname, "./app"),
    },
  },
  server: {
    port: 3002,
  },
  optimizeDeps: {
    include: ["lucide-react"],
  },
});
