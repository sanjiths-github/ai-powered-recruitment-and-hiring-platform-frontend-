import type { NextConfig } from 'next';
import { existsSync, readFileSync } from 'node:fs';
const mobileHost = existsSync('mobile.local.json') ? (JSON.parse(readFileSync('mobile.local.json', 'utf8')) as { host?: string }).host : undefined;

// 1. Credentials stay on the Express backend; no secrets enter the client configuration.
const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  // Quick Tunnel hostnames rotate on every launch. Allow this development tunnel domain,
  // plus explicitly configured custom hosts; unrelated origins remain blocked.
  allowedDevOrigins: [
    '*.trycloudflare.com',
    ...(mobileHost ? [mobileHost] : []),
    ...(process.env.NEXT_DEV_MOBILE_HOSTS ?? '').split(',').filter(Boolean),
    ...(process.env.NEXT_DEV_ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((host) => host.trim())
      .filter(Boolean),
  ],
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${process.env.API_PROXY_ORIGIN ?? 'http://127.0.0.1:5000'}/api/v1/:path*` }];
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host' as const, value: '127\\.0\\.0\\.1' }],
        destination: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/:path*`,
        permanent: false,
      },
    ];
  },
};
export default config;
