import type { CapacitorConfig } from '@capacitor/cli';

/** The app for iPhone and Android: the same pages as the web, brought along. See "The app in the stores" in README.md. */
const config: CapacitorConfig = {
  appId: 'mk.kocani.prolet',
  appName: 'Пролет',
  webDir: 'dist',
  backgroundColor: '#2f7d38',
  zoomEnabled: false,
  ios: { contentInset: 'never', allowsLinkPreview: false },
  plugins: {
    // New versions of the town come from our own server, asked for by src/native.ts; nothing is told to anybody else
    CapacitorUpdater: { autoUpdate: 'off', statsUrl: '', channelUrl: '', updateUrl: '', resetWhenUpdate: true, appReadyTimeout: 20000 },
  },
};
export default config;
