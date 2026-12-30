// Prepares one Windows app folder (Electron) for electron-builder.
// Usage: node packaging/windows/build.mjs <app key> <work folder>
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [key, work] = process.argv.slice(2);
const a = JSON.parse(readFileSync(join(ROOT, 'packaging/apps.json'), 'utf8')).find((x) => x.key === key);
const version = JSON.parse(readFileSync(join(ROOT, 'version.json'), 'utf8')).version;
rmSync(work, { recursive: true, force: true }); mkdirSync(join(work, 'www'), { recursive: true });
cpSync(join(ROOT, a.dir), join(work, 'www', a.dir), { recursive: true });
cpSync(join(ROOT, 'shared'), join(work, 'www', 'shared'), { recursive: true });
if (key === 'tv') cpSync(join(ROOT, 'outreach'), join(work, 'www', 'outreach'), { recursive: true });
copyFileSync(join(ROOT, 'version.json'), join(work, 'www', 'version.json'));
copyFileSync(join(ROOT, 'packaging/windows/main.js'), join(work, 'main.js'));
copyFileSync(join(ROOT, 'packaging/windows/preload.js'), join(work, 'preload.js'));
copyFileSync(join(ROOT, a.icon), join(work, 'icon.png'));
writeFileSync(join(work, 'hotel.json'), JSON.stringify({ name: a.name, start: a.start, kiosk: a.kiosk, guard: !!a.guard }));
const file = a.name.replace(/ /g, '-');
writeFileSync(join(work, 'package.json'), JSON.stringify({
  name: 'hotel-' + key, productName: a.name, version, description: a.name, author: 'Hotel', main: 'main.js', private: true,
  build: {
    appId: a.id, productName: a.name, directories: { output: 'dist' }, files: ['main.js', 'preload.js', 'hotel.json', 'icon.png', 'www/**'],
    win: { target: [{ target: 'nsis', arch: ['x64'] }], icon: 'icon.png' },
    nsis: { oneClick: false, perMachine: false, allowToChangeInstallationDirectory: true, createDesktopShortcut: true, createStartMenuShortcut: true, artifactName: file + '-Setup-' + version + '.exe' }
  }
}, null, 2));
console.log('prepared', key, 'in', work);
