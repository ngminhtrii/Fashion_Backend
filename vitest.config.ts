import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    hookTimeout: 60_000,
    testTimeout: 30_000,
    include: ["src/**/*.test.ts", "src/**/*.spec.ts"],

    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json"],
      reportsDirectory: "./coverage",
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/*.spec.ts",
        "src/server.ts",
        "src/**/*.d.ts",
      ],
    },
  },
});
