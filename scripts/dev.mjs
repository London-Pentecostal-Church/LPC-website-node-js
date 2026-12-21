import { spawn } from "node:child_process";
import { resolve } from "node:path";

const backendPort = process.env.PORT || "4173";
const backend = spawn(process.execPath, ["preview-server.mjs"], {
  env: {
    ...process.env,
    HOST: process.env.HOST || "127.0.0.1",
    PORT: backendPort,
  },
  stdio: "inherit",
});
const vite = spawn(
  process.execPath,
  [resolve("node_modules/vite/bin/vite.js"), "--host", "127.0.0.1"],
  {
    env: {
      ...process.env,
      VITE_API_PROXY_TARGET: `http://127.0.0.1:${backendPort}`,
    },
    stdio: "inherit",
  },
);

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of [backend, vite]) {
    if (child.exitCode === null) child.kill();
  }
}

for (const child of [backend, vite]) {
  child.on("error", (error) => {
    console.error("Unable to start the development server:", error);
    stop(1);
  });
  child.on("exit", (code) => {
    if (!stopping) stop(code || 0);
  });
}

process.on("SIGINT", () => stop(130));
process.on("SIGTERM", () => stop(143));
