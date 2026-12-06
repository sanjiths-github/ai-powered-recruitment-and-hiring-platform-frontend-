'use client';
import { LocalNotifications } from '@capacitor/local-notifications';
import { isNativeApp } from './native';
export async function showNativeNotification(event?: { id?: string }) {
  if (!isNativeApp() || !event?.id || localStorage.getItem('native-notifications') !== 'enabled') return;
  if ((await LocalNotifications.checkPermissions()).display !== 'granted') return;
  const id = [...event.id].reduce((value, c) => (value * 31 + c.charCodeAt(0)) >>> 0, 0) & 0x7fffffff;
  await LocalNotifications.schedule({ notifications: [{ id, title: 'RemoteSaaS', body: 'A recruitment update is available in your workspace.', extra: { route: '/mobile/notifications' } }] });
}
