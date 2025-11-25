const fs = require('fs');
const path = require('path');
const { spawn, exec } = require('child_process');
const { getExtension } = require('../utils/language');

const prepareCodegenArgs = (msg, outputFile) => {
  const args = ['codegen', msg.data.url, '-o', outputFile];
  const c = msg.data.configs || {};
  
  if (c.browserName) args.push('--browser', c.browserName);
  if (c.channel) args.push('--channel', c.channel);
  if (c.viewport) args.push('--viewport-size', `${c.viewport.width},${c.viewport.height}`);
  if (c.locale) args.push('--lang', c.locale);
  if (c.storageState) args.push('--load-storage', c.storageState);
  if (c.colorScheme) args.push('--color-scheme', c.colorScheme);
  if (c.geolocation) args.push('--geolocation', `${c.geolocation.latitude},${c.geolocation.longitude}`);
  if (c.timezoneId) args.push('--timezone', c.timezoneId);
  if (c.userAgent) args.push('--user-agent', c.userAgent);
  if (c.permissions) c.permissions.forEach(p => args.push('--device-scale-factor', p));
  
  return args;
};

module.exports = ({ msg, send, done, paths, log }) => {
  if (!msg.data?.executionId) {
    send({ type: 'error', message: 'Missing execution id for recording' });
    done();
    return;
  }
  const workflowDir = path.join(paths.recordingsDir, msg.data.workflowId);
  const testFlowDir = path.join(workflowDir, msg.data.testFlowId);
  fs.mkdirSync(testFlowDir, { recursive: true });

  const extension = getExtension(msg.data.language);
  const fileName = `${msg.data.executionId}.${extension}`;
  const outputFile = path.join(testFlowDir, fileName);

  log(`Starting recording to: ${outputFile}`);
  send({ type: 'recordingReady', testFlowId: msg.data.testFlowId, executionId: msg.data.executionId, outputFile });
  
  const proc = spawn(paths.playwrightCli, prepareCodegenArgs(msg, outputFile), {
    stdio: ['pipe', 'inherit', 'inherit'],
    cwd: paths.cwd,
    env: {
      ...process.env
    },
  });

  if (proc.stdin) {
    proc.stdin.end();
  }

  log(`Spawn successful, PID: ${proc.pid}`);

  // Monitor browser child processes to detect when browser closes
  let browserProcessCount = 0;
  let checkCount = 0;

  const checkBrowserProcess = () => {
    // Check if the codegen process has browser child processes
    exec(`pgrep -P ${proc.pid}`, (_error, stdout) => {
      checkCount++;
      const childPids = stdout.trim().split('\n').filter(pid => pid);

      // After initial spawn, track if browser processes exist
      if (checkCount > 2) { // Give it time to spawn browser (6 seconds)
        if (browserProcessCount > 0 && childPids.length === 0) {
          // Browser was running but now all child processes are gone
          log('Browser processes closed, terminating codegen');
          clearInterval(browserWatcher);

          if (!finalized && proc && !proc.killed) {
            log('Killing codegen process after browser close');
            proc.kill('SIGTERM');
            setTimeout(() => {
              if (!proc.killed) {
                log('Force killing codegen process');
                proc.kill('SIGKILL');
              }
            }, 2000);
          }
        }
      }

      browserProcessCount = childPids.length;
      log(`Browser child processes: ${browserProcessCount}`);
    });
  };

  // Check for browser processes every 3 seconds
  const browserWatcher = setInterval(checkBrowserProcess, 3000);

  let finalized = false;
  const finalize = (code) => {
    if (finalized) return;
    finalized = true;
    clearInterval(browserWatcher);

    log(`Recording process exited with code: ${code}`);

    if (fs.existsSync(outputFile)) {
      const generatedCode = fs.readFileSync(outputFile, 'utf8');
      log(`Generated code length: ${generatedCode.length}`);
      send({ type: 'recordingComplete', testFlowId: msg.data.testFlowId, executionId: msg.data.executionId, success: true });
    }

    done();
  };

  proc.on('exit', finalize);
  proc.on('close', finalize);

  proc.on('error', (err) => {
    log(`Spawn error: ${err.message}`);
    send({ type: 'recordingComplete', testFlowId: msg.data.testFlowId, executionId: msg.data.executionId, success: false, message: err.message });
    finalized = true;
    done();
  });

};
