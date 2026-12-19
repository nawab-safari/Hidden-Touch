import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { brotliDecompressSync } from 'node:zlib';
import chromium from '@sparticuz/chromium';

const require = createRequire(import.meta.url);
let ready;

export async function chromiumEnvironment() {
  if (ready) return ready;
  ready = (async () => {
    if (process.platform === 'linux' && !existsSync('/usr/lib/x86_64-linux-gnu/libnss3.so') && !existsSync('/tmp/lib/libnss3.so')) {
      const root = dirname(require.resolve('@sparticuz/chromium'));
      const archive = join(root, '..', 'bin', 'al2023.tar.br');
      const extracted = spawnSync('tar', ['-x', '-C', '/tmp'], { input: brotliDecompressSync(readFileSync(archive)) });
      if (extracted.status !== 0) throw new Error('Could not extract Chromium shared libraries.');
    }
    if (process.platform === 'linux') process.env.LD_LIBRARY_PATH = ['/tmp/lib', '/tmp', process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
    const executablePath = process.env.CHROME_PATH || await chromium.executablePath();
    const args = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--no-zygote'];
    return { executablePath, args };
  })();
  return ready;
}
