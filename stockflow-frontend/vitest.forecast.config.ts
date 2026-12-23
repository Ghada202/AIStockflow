import { defineConfig } from "vitest/config";

// Standalone V7 config. Keep the V6 QA and Vite configs.
export default defineConfig({
    esbuild: { jsx: "automatic" },
    test: {
        environment: "jsdom",
        include: ["qa/react/stockForecast.test.tsx", "qa/api/stockForecastApi.test.ts"],
        setupFiles: ["qa/forecast-setup.ts"],
        clearMocks: true,
        restoreMocks: true,
        testTimeout: 15_000,
    },
});
