import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.barberly.app',
  appName: 'Barberly',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;

