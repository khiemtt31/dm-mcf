import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { federation } from "@module-federation/vite";

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: "cartApp",
      filename: "remoteEntry.js",
      exposes: {
        "./Cart": "./src/Cart.tsx",
      },
      shared: {
        react: { singleton: true },
        "react-dom": { singleton: true },
      },
    }),
  ],
  server: {
    port: 3002,
    strictPort: true,
    origin: "http://localhost:3002",
    cors: true,
  },
  preview: { port: 3002, strictPort: true, cors: true },
  build: { target: "esnext" },
});
  