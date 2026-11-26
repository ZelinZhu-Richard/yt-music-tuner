// Builds the Chrome Web Store upload: dist/music-tuner-<version>.zip
// containing only extension/ (manifest.json at the zip root).
// Run: npm run package
import { readFileSync, existsSync, mkdirSync, rmSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ext = path.join(root, 'extension');
const manifest = JSON.parse(readFileSync(path.join(ext, 'manifest.json'), 'utf8'));
const fail = (msg) => { console.error('package: ' + msg); process.exit(1); };

// Every file the manifest points at must exist.
const referenced = [
  manifest.background.service_worker,
  ...Object.values(manifest.icons),
  ...Object.values(manifest.action.default_icon),
  ...manifest.content_scripts.flatMap((c) => c.js || []),
];
for (const f of referenced) if (!existsSync(path.join(ext, f))) fail('missing ' + f);
const fonts = JSON.parse(readFileSync(path.join(ext, 'fonts/fonts.json'), 'utf8'));
for (const faces of Object.values(fonts)) for (const f of faces) {
  if (!existsSync(path.join(ext, 'fonts', f.file))) fail('missing font ' + f.file);
}
if (manifest.manifest_version !== 3) fail('manifest_version must be 3');
if (manifest.name.length > 75) fail('name longer than 75 characters');
if (manifest.description.length > 132) fail('description longer than 132 characters');

// Nothing development-only may ship.
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = path.join(d, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const files = walk(ext).map((p) => path.relative(ext, p));
const bad = files.filter((f) => /(^|\/)\.|\.map$|\.test\.|node_modules/.test(f));
if (bad.length) fail('unexpected files: ' + bad.join(', '));

const dist = path.join(root, 'dist');
mkdirSync(dist, { recursive: true });
const zip = path.join(dist, `music-tuner-${manifest.version}.zip`);
rmSync(zip, { force: true });
execFileSync('zip', ['-r', '-X', '-q', zip, '.', '-x', '.*', '*/.*'], { cwd: ext });
const kb = Math.round(statSync(zip).size / 1024);
console.log(`wrote ${path.relative(root, zip)} (${files.length} files, ${kb} KB)`);
