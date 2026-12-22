import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.zuluai.app",
  appName: "ZULU AI",
  webDir: "capacitor-shell",
  server: {
    url: "https://zulu-ai.onrender.com",
    cleartext: false,
    androidScheme: "https",
    allowNavigation: ["zulu-ai.onrender.com"]
  }
};

export default config;
