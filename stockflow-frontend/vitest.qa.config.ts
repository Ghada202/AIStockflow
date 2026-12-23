import { defineConfig } from "vitest/config";

// Separate configuration: does not overwrite the project's Vite config.
export default defineConfig({
    esbuild: { jsx: "automatic" },
    test: {
        environment: "jsdom",
        include: ["qa/react/**/*.test.tsx", "qa/api/**/*.test.ts"],
        setupFiles: ["qa/react/setup.ts"],
        clearMocks: true,
        restoreMocks: true,
        testTimeout: 15_000,
        hookTimeout: 15_000,
        reporters: ["default"],
    },
});
