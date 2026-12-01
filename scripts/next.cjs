// Windows accepts differently cased paths, but webpack module IDs are case-sensitive.
// Normalize before loading Next so its router contexts have a single module identity.
const { realpathSync } = require('node:fs');
const path = require('node:path');

const projectRoot = realpathSync.native(path.resolve(__dirname, '..'));
// On Windows, chdir to the same directory with different casing is a no-op.
// Leave the directory first so the OS actually updates the stored cwd spelling.
process.chdir(path.dirname(projectRoot));
process.chdir(projectRoot);
require(path.join(projectRoot, 'node_modules', 'next', 'dist', 'bin', 'next'));
