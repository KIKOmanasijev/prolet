/** Puts the built pages and the version from package.json into the apps for iPhone and Android. Run `npm run app`. */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const { version } = JSON.parse(readFileSync('package.json', 'utf8')), [a, b, c] = version.split('.').map(Number), code = a * 1_000_000 + b * 1000 + c, file = 'ios/App/App.xcodeproj/project.pbxproj', was = readFileSync(file, 'utf8');
const now = was.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`).replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${code};`); if (now !== was) writeFileSync(file, now);
execFileSync('npx', ['cap', 'sync', ...process.argv.slice(2)], { stdio: 'inherit' });
console.log(`\n${version} (${code}) is in both apps. iPhone: npx cap open ios. Android: npx cap open android, or the workflow "App for Android" on GitHub.`);
