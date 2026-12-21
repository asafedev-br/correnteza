import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { include: ["tests/**/*.test.js"], coverage: { provider: "v8", include: ["src/**/*.js"], thresholds: { lines: 95, functions: 95, branches: 85, statements: 95 } } },
});
