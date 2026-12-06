'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { useSession } from '@/stores/session.store';
import { useAuth } from '@/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { useNativeApp } from '@/mobile/mobile-runtime';

export default function MobileMorePage() {
  const router = useRouter(), native = useNativeApp(), user = useSession((s) => s.user), auth = useAuth(), [message, setMessage] = useState('');
  const links = user?.role === 'RECRUITER' ? [['Company', '/recruiter/company'], ['Team', '/recruiter/company/team'], ['Jobs', '/recruiter/jobs'], ['AI Matches', '/recruiter/candidate-matches'], ['My Profile', '/recruiter/profile'], ['Google Calendar', '/recruiter/settings/integrations']] : [['My Profile and Applications', '/job-seeker/dashboard'], ['Search Jobs', '/jobs']];
  async function notifications() {
    try { const result = await LocalNotifications.requestPermissions(); if (result.display === 'granted') { localStorage.setItem('native-notifications', 'enabled'); setMessage('Notifications enabled while this app is running.'); } else setMessage('Notification permission was not granted.'); } catch { setMessage('Unable to configure notifications.'); }
  }
  return <main id="main-content" className="mobile-more company-page"><h1>My workspace</h1><p>{user?.name ?? 'RemoteSaaS'}</p><div className="mobile-more-links"><Link className="company-card" href="/mobile/notifications">Notifications</Link>{links.map(([name, href]) => <Link className="company-card" key={href} href={href}>{name}</Link>)}</div>{native && <section className="company-card"><h2>Device settings</h2><p>Your data and AI requests use the same local recruitment backend as the website.</p><Button variant="outline" onClick={() => void notifications()}>Enable device notifications</Button><Button variant="outline" onClick={() => { localStorage.removeItem('native-notifications'); setMessage('Device notification display disabled.'); }}>Disable device notifications</Button><p role="status">{message}</p></section>}{user && <Button onClick={() => void auth.logout().then(() => router.push('/login')).catch((e: Error) => setMessage(e.message))}>Sign out</Button>}</main>;
}
