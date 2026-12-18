import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/**
 * Preloads the two font files every screen uses (Inter latin + Cairo arabic: the UI always shows
 * both scripts), so text is laid out once with the real fonts: no swap re-layout, no layout shift.
 */
function preloadFonts(files: RegExp[]): Plugin {
  let base = "/";
  return {
    name: "apex:preload-fonts",
    apply: "build",
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: "post",
      handler: (_html, { bundle }) =>
        files
          .flatMap((re) => Object.keys(bundle ?? {}).filter((file) => re.test(file)))
          .map((file) => ({
            tag: "link",
            attrs: { rel: "preload", href: base + file, as: "font", type: "font/woff2", crossorigin: "" },
            injectTo: "head" as const,
          })),
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  // React Compiler memoizes components and hooks automatically (fewer re-renders on every interaction).
  // eslint's react-hooks rules (recommended config) keep the code compatible with it.
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    preloadFonts([/inter-latin-wght-normal-[\w-]+\.woff2$/, /cairo-arabic-wght-normal-[\w-]+\.woff2$/]),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { port: 5173 },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks so app updates don't invalidate library caches.
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/, priority: 3 },
            { name: "charts", test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|@reduxjs|immer|reselect|redux|es-toolkit)[\\/]/, priority: 2 },
            // Leaflet is only needed by the map screens (live map, order/zone maps), not on first load.
            { name: "map", test: /node_modules[\\/](leaflet|react-leaflet|@react-leaflet)[\\/](?!.*\.css)/, priority: 2 },
            { name: "vendor", test: /node_modules[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
});
