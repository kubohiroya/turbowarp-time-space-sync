import {execFile} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';

const execFileAsync = promisify(execFile);
const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));
const {stdout} = await execFileAsync(
  'git',
  ['status', '--short', '--untracked-files=all', '--', 'dist'],
  {cwd: repositoryRoot}
);

if (stdout.length > 0) {
  process.stderr.write('Generated dist files are not up to date:\n');
  process.stderr.write(stdout);
  process.exitCode = 1;
}

const bundle = await readFile(new URL('../dist/time-space-sync.js', import.meta.url), 'utf8');
const variant = await readFile(new URL('../dist/time-space-sync.startup-flags.js', import.meta.url), 'utf8');
if (!variant.startsWith('// Name: ') || !variant.includes('// ID: kubohiroyatimespacesync\n') || !variant.includes(bundle)) {
  process.stderr.write('dist/time-space-sync.startup-flags.js must be the bundle wrapped with its startup flags.\n');
  process.exitCode = 1;
}
