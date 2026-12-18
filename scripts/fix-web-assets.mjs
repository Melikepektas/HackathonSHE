// Run after `npx expo export -p web`.
// Vercel skips every folder named node_modules, but Expo puts the icon font in
// dist/assets/node_modules. Rename the folder and update the links to it.
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run "npx expo export -p web" first.');
  process.exit(1);
}

const from = join(dist, 'assets', 'node_modules');
if (existsSync(from)) renameSync(from, join(dist, 'assets', 'vendor'));

let changed = 0;
for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(js|html|css|json)$/.test(entry.name)) continue;
  const file = join(entry.parentPath, entry.name);
  const text = readFileSync(file, 'utf8');
  const next = text.replaceAll('assets/node_modules/', 'assets/vendor/');
  if (next !== text) {
    writeFileSync(file, next);
    changed++;
  }
}
console.log(`Web files are ready in ${dist} (${changed} file(s) updated).`);
