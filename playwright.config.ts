import { defineConfig, devices } from "@playwright/test";

// Braucht die lokale Supabase-Umgebung (npm run db:start) und einen fertigen Build.
export default defineConfig({
  testDir: "e2e",
  // Ohne Grafikkarte zeichnen die Runner das 3D-Modell je nach Auslastung zwei- bis dreimal langsamer.
  timeout: process.env.CI ? 180_000 : 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  fullyParallel: true,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:3000", locale: "de-CH", trace: process.env.CI ? "on-first-retry" : "off" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
  webServer: [
    { command: "node e2e/claude-attrappe.mjs", url: "http://127.0.0.1:4010", reuseExistingServer: false },
    {
      command: "npm run start", url: "http://localhost:3000/anmelden", reuseExistingServer: false,
      env: { ANTHROPIC_API_KEY: "test", ANTHROPIC_BASE_URL: "http://127.0.0.1:4010", SMTP_HOST: "127.0.0.1", SMTP_PORT: "54325", SMTP_USER: "offerten@example.test" },
    },
  ],
});
