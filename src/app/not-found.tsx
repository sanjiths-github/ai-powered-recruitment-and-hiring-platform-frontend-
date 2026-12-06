import Link from 'next/link';
import { Button } from '@/components/ui/button';
export default function NotFound() {
  return (
    <main id="main-content" className="center-page">
      <p className="eyebrow">404 · PAGE NOT FOUND</p>
      <h1>This page isn’t here.</h1>
      <p>Let’s get you back to your workspace.</p>
      <Button asChild>
        <Link href="/login">Back to RemoteSaaS</Link>
      </Button>
    </main>
  );
}
