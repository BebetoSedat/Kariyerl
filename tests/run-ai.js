import { spawnSync } from "node:child_process";
const result = spawnSync(process.execPath, ["--test", "tests/ai.test.js"], {
  stdio: "inherit",
  env: { ...process.env, TEST_AI: "1" },
});
process.exitCode = result.status ?? 1;
