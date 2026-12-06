import type { CapacitorConfig } from '@capacitor/cli';
import { existsSync, readFileSync } from 'node:fs';

// Next.js remains a running SSR server. No static export or duplicate application is introduced.
const production = process.env.MOBILE_BUILD_MODE === 'production';
const local = existsSync('mobile.local.json') ? JSON.parse(readFileSync('mobile.local.json', 'utf8')) as { webUrl: string } : null;
const webUrl = production ? process.env.MOBILE_WEB_URL : local?.webUrl;
if (!webUrl) throw new Error('Run npm run mobile:configure -- --host <Windows-IP>, or set MOBILE_WEB_URL for production.');
const url = new URL(webUrl);
if (production && (url.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(url.hostname))) throw new Error('Production requires a deployed HTTPS Next.js address.');

const config: CapacitorConfig = {
  appId: 'io.remotesaas.recruitment',
  appName: 'RemoteSaaS',
  webDir: 'native-shell',
  server: { url: url.origin, cleartext: !production, errorPath: 'offline.html' },
  android: { allowMixedContent: false, captureInput: true, webContentsDebuggingEnabled: !production },
  plugins: { StatusBar: { backgroundColor: '#0a0c0b', style: 'LIGHT' }, LocalNotifications: { smallIcon: 'ic_stat_notification', iconColor: '#baf73b' } },
};
export default config;
