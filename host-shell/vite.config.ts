import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { federation } from "@module-federation/vite";

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: "hostShell",
      remotes: {
        catalogApp: {
          type: "module",
          name: "catalogApp",
          entry: "http://localhost:3001/remoteEntry.js",
        },
        cartApp: {
          type: "module",
          name: "cartApp",
          entry: "http://localhost:3002/remoteEntry.js",
        },
      },
      shared: {
        react: { singleton: true },
        "react-dom": { singleton: true },
      },
    }),
  ],
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  build: { target: "esnext" },
});
