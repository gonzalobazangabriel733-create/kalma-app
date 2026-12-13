import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.kalma.discipline',
  appName: 'Kalma',
  webDir: 'dist',
  android: {
    backgroundColor: '#08090B',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
