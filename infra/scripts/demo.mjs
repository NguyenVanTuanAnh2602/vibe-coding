// Bản dùng thử cho bạn bè: node infra/scripts/demo.mjs <up|link|down>
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const envFile = resolve(root, '.env.demo');
const LOCAL_URL = 'http://localhost:8080';

function compose(args, { capture = false } = {}) {
  // Only .env.demo may fill the compose file, never leftovers from the shell
  const env = { ...process.env };
  for (const key of ['POSTGRES_PASSWORD', 'JWT_ACCESS_SECRET', 'SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD']) {
    delete env[key];
  }
  const result = spawnSync(
    'docker',
    ['compose', '--env-file', envFile, '-f', 'infra/docker/docker-compose.demo.yml', '--profile', 'link', ...args],
    { cwd: root, env, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit' },
  );
  if (result.error) fail('Không chạy được Docker. Hãy cài và mở Docker Desktop.');
  if (result.status !== 0) {
    if (capture) console.error(result.stderr);
    fail('Lệnh Docker bị lỗi, xem thông báo ở trên.');
  }
  return capture ? result.stdout + result.stderr : '';
}

function fail(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

function up() {
  if (!existsSync(envFile)) {
    const secret = (bytes) => randomBytes(bytes).toString('hex');
    writeFileSync(
      envFile,
      [
        '# Tự tạo cho bản dùng thử. Không đưa file này lên Git.',
        `POSTGRES_PASSWORD=${secret(24)}`,
        `JWT_ACCESS_SECRET=${secret(32)}`,
        '# Tài khoản quản trị của bản dùng thử',
        'SEED_ADMIN_EMAIL=admin@example.com',
        `SEED_ADMIN_PASSWORD=Demo-${secret(10)}-1A`,
        '',
      ].join('\n'),
      { mode: 0o600 },
    );
  }
  compose(['up', '-d', '--build', '--wait', 'mailpit', 'caddy']);
  compose(['exec', '-T', 'api', 'npx', 'tsx', 'prisma/seed.ts']);
  console.log(`
Bản dùng thử đã chạy: ${LOCAL_URL}
Trang quản trị:       ${LOCAL_URL}/admin (tài khoản trong file .env.demo)
Email thử:            http://localhost:8026
Lấy link cho bạn bè:  pnpm demo:link`);
}

async function link() {
  const response = await fetch(LOCAL_URL).catch(() => null);
  if (!response?.ok) fail('Bản dùng thử chưa chạy. Chạy trước: pnpm demo:up');

  compose(['up', '-d', '--no-deps', '--force-recreate', 'tunnel']);
  for (let i = 0; i < 30; i += 1) {
    const url = compose(['logs', '--no-log-prefix', 'tunnel'], { capture: true }).match(
      /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/,
    )?.[0];
    if (url) {
      console.log(`
Link cho bạn bè: ${url}
(Có thể mất khoảng một phút để link hoạt động. Mỗi lần chạy lại lệnh này sẽ có link mới.)
Đóng link:       pnpm demo:down`);
      return;
    }
    await new Promise((done) => setTimeout(done, 1000));
  }
  compose(['logs', '--tail', '20', 'tunnel']);
  compose(['rm', '-sf', 'tunnel']);
  fail('Chưa lấy được link từ Cloudflare. Kiểm tra mạng rồi chạy lại: pnpm demo:link');
}

const command = process.argv[2];
if (command !== 'up' && !existsSync(envFile)) fail('Chưa có bản dùng thử. Chạy trước: pnpm demo:up');

if (command === 'up') up();
else if (command === 'link') await link();
else if (command === 'down') {
  compose(['down']);
  console.log('\nĐã đóng link và tắt bản dùng thử. Dữ liệu thử vẫn được giữ cho lần sau.');
} else fail('Dùng: node infra/scripts/demo.mjs <up|link|down>');
