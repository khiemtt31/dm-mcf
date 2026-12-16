import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { federation } from "@module-federation/vite";

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: "catalogApp",
      filename: "remoteEntry.js",
      exposes: {
        "./Catalog": "./src/Catalog.tsx",
      },
      shared: {
        react: { singleton: true },
        "react-dom": { singleton: true },
      },
    }),
  ],
  server: {
    port: 3001,
    strictPort: true,
    origin: "http://localhost:3001",
    cors: true,
  },
  preview: { port: 3001, strictPort: true, cors: true },
  build: { target: "esnext" },
});
