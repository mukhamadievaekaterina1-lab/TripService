import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Отдельный конфиг: eval-тесты ходят в реальную модель и требуют ключ,
// поэтому они не входят в `npm test` и в CI.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/evals/**/*.test.ts"],
    environment: "node",
    testTimeout: 120_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});
