// Сборка настольного приложения одним файлом (Node.js SEA) для Windows и Linux-проверки.
// Использование (из папки math-3d):  node desktop/build.mjs
// Нужно: Node.js 22.x (та же версия, что и node-win-x64, по умолчанию 22.22.3), интернет к registry.npmjs.org.
// Результат: dist/Matematika-1-11-windows.exe и dist/Matematika-1-11-linux (самотест).
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, relative, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const work = join(tmpdir(), 'math3d-sea');
const WIN_NODE_VERSION = '22.22.3';
const SENTINEL = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';

// Что входит в приложение: сайт и библиотеки, без тестов, сборки и служебных папок.
const INCLUDE_DIRS = ['css', 'js', 'vendor', 'presentation'];
const INCLUDE_FILES = ['index.html'];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

function collectAssets() {
  const files = [...INCLUDE_FILES.map((f) => join(root, f)), ...INCLUDE_DIRS.flatMap((d) => walk(join(root, d)))];
  const assets = {};
  for (const f of files) {
    const key = relative(root, f).split(sep).join('/');
    assets[key] = f;
  }
  return assets;
}

function log(msg) { console.log(`[build] ${msg}`); }

async function main() {
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  mkdirSync(dist, { recursive: true });

  const assets = collectAssets();
  log(`ассетов: ${Object.keys(assets).length}`);

  // 1. Блоб SEA
  const cfg = join(work, 'sea-config.json');
  writeFileSync(cfg, JSON.stringify({
    main: join(root, 'desktop', 'app.cjs'),
    output: join(work, 'sea-prep.blob'),
    disableExperimentalSEAWarning: true,
    useSnapshot: false,
    useCodeCache: false,
    assets,
  }, null, 2));
  execFileSync(process.execPath, ['--experimental-sea-config', cfg], { stdio: 'inherit' });
  log('блоб SEA создан');

  // 2. postject — инструмент для внедрения блоба в исполняемый файл
  const postject = ['--yes', 'postject@1.0.0-alpha.6'];

  // 3. Linux-копия текущего node (для самотеста)
  const linuxOut = join(dist, 'Matematika-1-11-linux');
  copyFileSync(process.execPath, linuxOut);
  execFileSync('npx', [...postject, linuxOut, 'NODE_SEA_BLOB', join(work, 'sea-prep.blob'), '--sentinel-fuse', SENTINEL], { stdio: 'inherit' });
  log(`Linux: ${linuxOut}`);

  // 4. Windows: node.exe из npm-пакета той же версии
  const tgzDir = join(work, 'win');
  mkdirSync(tgzDir, { recursive: true });
  execFileSync('npm', ['pack', `node-win-x64@${WIN_NODE_VERSION}`, '--silent'], { cwd: tgzDir, stdio: ['ignore', 'pipe', 'inherit'] });
  const tgz = readdirSync(tgzDir).find((f) => f.endsWith('.tgz'));
  execFileSync('tar', ['-xzf', join(tgzDir, tgz), '-C', tgzDir]);
  const exeSrc = join(tgzDir, 'package', 'bin', 'node.exe');
  if (!existsSync(exeSrc)) throw new Error('node.exe не найден в пакете node-win-x64');
  const winOut = join(dist, 'Matematika-1-11-windows.exe');
  copyFileSync(exeSrc, winOut);
  execFileSync('npx', [...postject, winOut, 'NODE_SEA_BLOB', join(work, 'sea-prep.blob'), '--sentinel-fuse', SENTINEL], { stdio: 'inherit' });
  log(`Windows: ${winOut}`);

  // 5. Контрольные суммы для проверки целостности
  const sums = [winOut, linuxOut].map((f) => `${createHash('sha256').update(readFileSync(f)).digest('hex')}  ${relative(root, f)}`);
  writeFileSync(join(dist, 'SHA256SUMS.txt'), sums.join('\n') + '\n');
  log('SHA256SUMS.txt записан');
}


main().catch((e) => { console.error(e); process.exit(1); });
