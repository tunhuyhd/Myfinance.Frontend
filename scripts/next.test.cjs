const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const { spawnSync } = require('node:child_process');

test('canonicalizes a real Windows cwd whose casing differs', { skip: process.platform !== 'win32' }, () => {
  const root = fs.realpathSync.native(path.resolve(__dirname, '..'));
  const child = spawnSync(process.execPath, ['-e', `
    const fs = require('node:fs');
    const path = require('node:path');
    const vm = require('node:vm');
    const script = path.resolve('scripts/next.cjs');
    vm.runInNewContext(fs.readFileSync(script, 'utf8'), {
      __dirname: path.dirname(script), process,
      require: (id) => id.startsWith('node:') ? require(id) : undefined,
    });
    process.stdout.write(process.cwd());
  `], { cwd: root.toLowerCase(), encoding: 'utf8' });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stdout, root);
});

test('normalizes the project path before loading the Next CLI', () => {
  const root = fs.realpathSync.native(path.resolve(__dirname, '..'));
  const source = fs.readFileSync(path.join(__dirname, 'next.cjs'), 'utf8');
  const argv = ['node', 'scripts/next.cjs', 'dev', '--webpack', '--port', '3100'];
  let cwd = path.dirname(root);
  let loadedCli;
  const scriptDir = process.platform === 'win32' ? __dirname.toLowerCase() : __dirname;
  vm.runInNewContext(source, {
    __dirname: scriptDir,
    process: { argv, chdir: (directory) => { cwd = directory; } },
    require: (specifier) => {
      if (specifier.startsWith('node:')) return require(specifier);
      assert.equal(cwd, root, 'cwd must be canonical before Next initializes');
      loadedCli = specifier;
    },
  });
  assert.equal(loadedCli, path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next'));
  assert.deepEqual(argv, ['node', 'scripts/next.cjs', 'dev', '--webpack', '--port', '3100']);
});
