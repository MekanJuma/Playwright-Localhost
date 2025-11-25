const path = require('path');

const resolveBinary = (relativePath) =>
  path.join(__dirname, '..', relativePath);

module.exports = {
  cwd: path.join(__dirname, '..'),
  recordingsDir: path.join(__dirname, '..', 'recordings'),
  tempDir: path.join(__dirname, '..', 'temp'),
  logFile: path.join(__dirname, '..', 'debug.log'),
  playwrightCli: resolveBinary('node_modules/@playwright/test/cli.js'),
  tsxBinary: resolveBinary('node_modules/.bin/tsx'),
};
