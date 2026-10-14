const { spawn } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const backend = path.join(root, 'backend');
const frontend = path.join(root, 'frontend');
let vite;
try {
  vite = path.join(path.dirname(require.resolve('vite/package.json', { paths: [frontend] })), 'bin', 'vite.js');
  require.resolve('express', { paths: [backend] });
} catch {
  console.error('Install dependencies first: npm --prefix backend install && npm --prefix frontend install');
  process.exit(1);
}

const children = [];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());

for (const [name, cwd, entry, args] of [
  ['Backend', backend, path.join(backend, 'server.js'), []],
  ['Frontend', frontend, vite, ['--port', '5173', '--strictPort']],
]) {
  const child = spawn(process.execPath, [entry, ...args], { cwd, stdio: 'inherit' });
  children.push(child);
  child.on('error', (error) => {
    console.error(`${name}: ${error.message}`);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping) stop(code || 1);
  });
}

console.log('Frontend: http://localhost:5173 | Press Ctrl+C to stop both servers.');
