import Link from 'next/link';

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      className={`brand ${inverse ? 'brand-inverse' : ''}`}
      aria-label="RemoteSaaS home"
    >
      <span className="brand-mark" aria-hidden="true">
        R
      </span>
      <span>RemoteSaaS</span>
    </Link>
  );
}
