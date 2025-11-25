const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { getExtension } = require('../utils/language');

module.exports = ({ msg, send, done, paths, log }) => {
  if (!msg.executionId) {
    send({ type: 'error', message: 'Missing execution id for run' });
    done();
    return;
  }

  const workflowDir = path.join(paths.recordingsDir, msg.workflowId);
  const testFlowDir = path.join(workflowDir, msg.testFlowId);
  fs.mkdirSync(testFlowDir, { recursive: true });

  const extension = getExtension(msg.language || 'typescript');
  const filePath = path.join(testFlowDir, `${msg.executionId}.${extension}`);

  log(`Writing execution code to: ${filePath}`);
  fs.writeFileSync(filePath, msg.code);

  const proc = spawn(paths.tsxBinary, [filePath], {
    stdio: ['ignore', 'pipe', 'pipe'],
    cwd: paths.cwd,
  });

  proc.stdout.on('data', (data) => {
    log(`Workflow stdout: ${data}`);
    send({ type: 'log', data: data.toString(), workflowId: msg.workflowId });
  });

  proc.stderr.on('data', (data) => {
    const message = data.toString();
    log(`Workflow stderr: ${message}`);
    send({ type: 'error', executionId: msg.executionId, message });
  });

  const startedAt = Date.now();

  proc.on('close', (code) => {
    log(`Workflow execution completed with code: ${code}`);
    send({
      type: 'executionComplete',
      testFlowId: msg.testFlowId,
      workflowId: msg.workflowId,
      executionId: msg.executionId,
      exitCode: code,
      startedAt,
      finishedAt: Date.now(),
    });

    done();
  });
};
