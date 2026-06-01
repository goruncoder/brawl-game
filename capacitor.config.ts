import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.goruncoder.brawl",
  appName: "Brawl",
  webDir: "dist",
  server: { androidScheme: "https" },
};

export default config;
