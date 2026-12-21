import { defineConfig } from "vite";

const apiTarget =
  process.env.VITE_API_PROXY_TARGET || "http://127.0.0.1:4173";
const apiOrigin = new URL(apiTarget).origin;

const apiProxy = {
  target: apiTarget,
  changeOrigin: true,
  configure(proxy) {
    proxy.on("proxyReq", (proxyRequest, request) => {
      const requestOrigin = request.headers.origin;
      const browserOrigin = `${request.socket.encrypted ? "https" : "http"}://${request.headers.host}`;
      if (requestOrigin === browserOrigin) {
        proxyRequest.setHeader("origin", apiOrigin);
      }
    });
  },
};

export default defineConfig({
  publicDir: false,
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": apiProxy,
      "/uploads": apiProxy,
    },
  },
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
  },
});
