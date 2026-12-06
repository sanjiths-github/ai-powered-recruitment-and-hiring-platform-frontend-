# Cloudflare development HMR

The tunnel was connected, but Next.js rejected the browser origin on `/_next/hmr`. Its development origin guard ended the upgrade socket with `Unauthorized`, which cloudflared reported as a malformed HTTP response. The local Next development log confirmed the rejected hostname.

`next.config.ts` permits `*.trycloudflare.com` for development HMR because Quick Tunnel hostnames rotate on every launch. This trusts the Cloudflare Quick Tunnel hostname family for development resources; it does not disable origin validation globally. Additional custom development hostnames can be listed in `NEXT_DEV_ALLOWED_ORIGINS` in `.env.local`, separated by commas. Use hostnames without schemes or paths. Restart `npm run dev` after changing the list. Quick Tunnel launches no longer require editing the hostname list. For stricter access, replace the tunnel wildcard with the current exact hostname.

Start the tunnel against the IPv4 loopback listener:

```powershell
cloudflared tunnel --url http://127.0.0.1:3000
```

The frontend can remain bound to loopback. There is no need to disable authentication or origin checks.

Verification: the running development server accepted an HMR WebSocket upgrade using the configured tunnel Host and HTTPS Origin (`101 Switching Protocols`). A request with an unrelated Origin remained blocked (`403`). TypeScript typecheck passed. This verifies the local origin handshake; the public Cloudflare route was not independently exercised. Backend API and Socket.IO origins are separate configuration from Next HMR.

Reference: <https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins>
