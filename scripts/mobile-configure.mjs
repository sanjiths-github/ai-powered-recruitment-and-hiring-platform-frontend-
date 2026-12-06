import { networkInterfaces } from 'node:os';
import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const args = process.argv.slice(2), provided = args[args.indexOf('--host') + 1];
const addresses = Object.entries(networkInterfaces()).flatMap(([name, rows]) => (rows ?? []).filter((r) => r.family === 'IPv4' && !r.internal && !r.address.startsWith('169.254.')).map((r) => ({ name, ip: r.address })));
const host = args.includes('--host') ? provided : addresses.find((a) => /wi-fi|ethernet/i.test(a.name) && !/virtual|vethernet|wsl/i.test(a.name))?.ip;
if (!host || !/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.split('.').some((v) => Number(v) > 255) || host.startsWith('127.')) throw new Error('Specify an accessible Windows IPv4 address with --host.');
await writeFile('mobile.local.json', JSON.stringify({ host, webUrl: `http://${host}:3000`, apiUrl: `http://${host}:5000/api/v1`, adbDevice: '127.0.0.1:5555' }, null, 2));
// Only two HTTP listeners are exposed. PostgreSQL, Ollama and Mailpit retain their existing bindings.
const backendFile = '../backend/.env', original = await readFile(backendFile, 'utf8');
const settings = { HOST: '0.0.0.0', MOBILE_ALLOWED_ORIGINS: `http://${host}:3000`, MOBILE_BACKEND_URL: `http://${host}:5000` };
let updated = original;
for (const [key, value] of Object.entries(settings)) updated = new RegExp(`^${key}=.*$`, 'm').test(updated) ? updated.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${value}`) : `${updated.trimEnd()}\n${key}=${value}\n`;
await writeFile(backendFile, updated);
const directory = 'android/app/src/debug/res/xml';
if (existsSync('android/app/build.gradle')) {
  await mkdir(directory, { recursive: true });
  await writeFile(`${directory}/network_security_config.xml`, `<?xml version="1.0" encoding="utf-8"?><network-security-config><base-config cleartextTrafficPermitted="false"/><domain-config cleartextTrafficPermitted="true"><domain>${host}</domain></domain-config></network-security-config>`);
}
console.log(`Mobile host configured: http://${host}:3000. Restart the API and run npm run dev:mobile. No credentials were printed.`);
