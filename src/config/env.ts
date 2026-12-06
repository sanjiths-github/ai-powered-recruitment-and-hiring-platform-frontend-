// 1. Only public service locations are included in the browser bundle.
import { Capacitor } from '@capacitor/core';
export const config = {
  appName: 'RemoteSaaS',
  get apiUrl() { return typeof window !== 'undefined' && Capacitor.isNativePlatform() ? `${window.location.origin}/api/v1` : process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1'; },
  get socketUrl() { return typeof window !== 'undefined' && Capacitor.isNativePlatform() ? process.env.NEXT_PUBLIC_MOBILE_SOCKET_URL ?? `${window.location.protocol}//${window.location.hostname}:5000` : process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:5000'; },
};
