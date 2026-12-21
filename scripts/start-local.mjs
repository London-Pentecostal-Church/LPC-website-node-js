import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const build = spawnSync(
  process.execPath,
  [resolve("scripts/build.mjs")],
  { stdio: "inherit" },
);
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status || 1);

await import("../preview-server.mjs");
