import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ai.zulu.app",
  appName: "ZULU AI",
  webDir: "www",
  server: {
    url: "https://zulu-ai.onrender.com",
    cleartext: false,
    androidScheme: "https"
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
