import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

function razorpayDevApiPlugin(): Plugin {
  return {
    name: "razorpay-dev-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const { handleNodeApiRequest } = await server.ssrLoadModule(
            "/src/lib/razorpay.server.ts",
          );
          const handled = await handleNodeApiRequest(req, res);
          if (!handled) next();
        } catch {
          next();
        }
      });
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [
    tsconfigPaths(),
    tailwindcss(),
    razorpayDevApiPlugin(),
    tanstackStart({
      server: { entry: "server" },
    }),
    react(),
    command === "build" &&
      nitro({
        preset: process.env.VERCEL ? "vercel" : "cloudflare-module",
      }),
  ].filter(Boolean),
}));
