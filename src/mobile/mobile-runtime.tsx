'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { App } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { StatusBar, Style } from '@capacitor/status-bar';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Home, BriefcaseBusiness, Users, CalendarDays, MessageSquare, Menu } from 'lucide-react';
import { useSession } from '@/stores/session.store';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isNativeApp, openExternal } from './native';

const subscribe = () => () => undefined;
export function useNativeApp() { return useSyncExternalStore(subscribe, isNativeApp, () => false); }

export function MobileRuntime() {
  const native = useNativeApp(), path = usePathname(), router = useRouter(), client = useQueryClient();
  const user = useSession((s) => s.user);
  const [connected, setConnected] = useState(true);
  useEffect(() => {
    if (!isNativeApp()) return;
    document.documentElement.classList.add('mobile-native');
    let fullHeight = window.innerHeight;
    const keyboard = () => { const height = window.visualViewport?.height ?? window.innerHeight; if (height > fullHeight) fullHeight = height; document.documentElement.classList.toggle('native-keyboard', fullHeight - height > 150); };
    window.visualViewport?.addEventListener('resize', keyboard);
    void StatusBar.setStyle({ style: Style.Light });
    void StatusBar.setBackgroundColor({ color: '#f6f5f0' });
    void Network.getStatus().then((state) => setConnected(state.connected));
    const network = Network.addListener('networkStatusChange', (state) => { setConnected(state.connected); if (state.connected) void client.invalidateQueries(); });
    const back = App.addListener('backButton', ({ canGoBack }) => {
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
      if (dialog) {
        const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="Close dialog"], button[aria-label="Close navigation"], button[aria-label="Close search"]');
        if (close) close.click();
        else dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
        return;
      }
      if (canGoBack && !['/', '/login', '/recruiter/dashboard', '/job-seeker/dashboard'].includes(window.location.pathname)) window.history.back();
      else void App.minimizeApp();
    });
    const handleUrl = ({ url }: { url: string }) => {
      const target = new URL(url);
      if (target.protocol !== 'remotesaas:' || target.hostname !== 'google-calendar') return;
      const success = target.searchParams.get('status') === 'connected';
      if (!success) toast.error('Google Calendar connection was not completed.');
      router.push(`/recruiter/settings/integrations?google=${success ? 'connected' : 'connection-failed'}`);
      void client.invalidateQueries({ queryKey: ['google-calendar'] });
    };
    const opened = App.addListener('appUrlOpen', handleUrl);
    void App.getLaunchUrl().then((launch) => { if (launch?.url) handleUrl(launch); });
    const tapped = LocalNotifications.addListener('localNotificationActionPerformed', () => router.push('/mobile/notifications'));
    const external = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.download || anchor.href.startsWith('blob:')) return;
      const target = new URL(anchor.href);
      if (['https:', 'http:'].includes(target.protocol) && target.origin !== window.location.origin) { event.preventDefault(); void openExternal(target.href).catch(() => toast.error('Unable to open the browser.')); }
    };
    document.addEventListener('click', external, true);
    return () => { window.visualViewport?.removeEventListener('resize', keyboard); document.removeEventListener('click', external, true); void network.then((h) => h.remove()); void back.then((h) => h.remove()); void opened.then((h) => h.remove()); void tapped.then((h) => h.remove()); };
  }, [client, router]);
  if (!native) return null;
  const recruiter = user?.role === 'RECRUITER';
  const items = recruiter
    ? [[Home, 'Home', '/recruiter/dashboard'], [Users, 'Applicants', '/recruiter/applicants'], [CalendarDays, 'Interviews', '/recruiter/interviews'], [MessageSquare, 'Messages', '/recruiter/messages'], [Menu, 'More', '/mobile']]
    : [[Home, 'Home', '/job-seeker/dashboard'], [BriefcaseBusiness, 'Jobs', '/jobs'], [CalendarDays, 'Interviews', '/job-seeker/interviews'], [MessageSquare, 'Messages', '/job-seeker/messages'], [Menu, 'More', '/mobile']];
  return <>{!connected && <div className="mobile-offline" role="status">No network connection. Reconnecting will refresh your workspace.</div>}{user && <nav className="mobile-bottom-nav" aria-label="Mobile navigation">{items.map(([Icon, label, href]) => { const Glyph = Icon as typeof Home; return <Link key={String(href)} href={String(href)} aria-current={path === href ? 'page' : undefined}><Glyph size={21} /><span>{String(label)}</span></Link>; })}</nav>}</>;
}
