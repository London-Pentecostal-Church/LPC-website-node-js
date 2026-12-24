// Starts the real server on a spare port with empty data and asks it for
// private things without, and then with, an administrator sign-in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

test('Private data needs the right sign-in, folders are not served, and sign-out ends access', async (t) => {
  const data = await mkdtemp(join(tmpdir(), 'lpc-access-'));
  await cp(join(root, 'assets/data'), data, { recursive: true });
  const port = 20000 + Math.floor(Math.random() * 20000);
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ['preview-server.mjs'], {
    cwd: root,
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), PUBLIC_ORIGIN: base, DATA_DIR: data, LPC_ADMIN_USERNAME: 'tester', LPC_ADMIN_PASSWORD: 'test-only', LPC_ADMIN_SESSION_SECRET: 'test-only-secret' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(async () => {
    server.kill();
    if (server.exitCode === null) await once(server, 'exit');
    await rm(data, { recursive: true, force: true });
  });
  await once(server.stdout, 'data');

  const get = (path, cookie = '') => fetch(base + path, { headers: { cookie } });
  const post = (path, body = {}, cookie = '') =>
    fetch(base + path, { method: 'POST', headers: { origin: base, cookie, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const privatePaths = ['/api/assets', '/api/admin/config-backups', '/api/admin/branches/recovery', '/api/volunteers', '/api/volunteers/backup'];
  const saves = ['home-hero', 'hero-images', 'pastor-thought', 'page-images', 'image-framing', 'branches', 'pastors', 'site-settings', 'assets/upload', 'assets/delete', 'assets/protection', 'admin/config-backups/restore', 'volunteers/action'];

  for (const path of privatePaths) assert([401, 403].includes((await get(path)).status), path);
  for (const path of saves) assert.equal((await post('/api/' + path)).status, 401, path);
  assert.equal((await (await get('/api/volunteers/session')).json()).actor, null);
  for (const path of ['/assets', '/assets/data/', '/assets/data/backups/', '/uploads/', '/package.json']) assert.equal((await get(path)).status, 404, path);
  assert.equal((await get('/api/pastors')).status, 200);

  const login = await post('/api/admin/login', { username: 'tester', password: 'test-only' });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  for (const path of privatePaths) assert.equal((await get(path, cookie)).status, 200, path);
  await post('/api/admin/logout', {}, cookie);
  for (const path of privatePaths) assert([401, 403].includes((await get(path, cookie)).status), path);
});
