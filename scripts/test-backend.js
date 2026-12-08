const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const venvPython =
  process.platform === 'win32'
    ? path.join(rootDir, 'backend', 'venv', 'Scripts', 'python.exe')
    : path.join(rootDir, 'backend', 'venv', 'bin', 'python');

const pythonBin = fs.existsSync(venvPython)
  ? venvPython
  : process.platform === 'win32'
    ? 'python'
    : 'python3';

const extraArgs = process.argv.slice(2);
const args = [
  '-m',
  'pytest',
  '--cov=backend',
  '--cov-report=term-missing',
  ...extraArgs,
];

const result = spawnSync(pythonBin, args, {
  cwd: rootDir,
  stdio: 'inherit',
  shell: false,
});

if (result.error) {
  console.error('Failed to launch pytest:', result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
