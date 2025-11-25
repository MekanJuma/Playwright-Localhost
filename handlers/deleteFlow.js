const fs = require('fs');
const path = require('path');

module.exports = ({ msg, send, done, paths, log }) => {
  if (!msg.workflowId) {
    send({ type: 'error', message: 'Missing workflowId for delete' });
    done();
    return;
  }

  const workflowDir = path.join(paths.recordingsDir, msg.workflowId);

  if (msg.testFlowId) {
    const testFlowDir = path.join(workflowDir, msg.testFlowId);
    fs.rm(testFlowDir, { recursive: true, force: true }, (error) => {
      if (error && error.code !== 'ENOENT') {
        log(`Failed to delete test flow directory ${testFlowDir}: ${error.message}`);
        send({ type: 'error', message: 'Failed to delete test flow recordings' });
      } else {
        log(`Deleted test flow directory: ${testFlowDir}`);
      }
      done();
    });
    return;
  }

  fs.rm(workflowDir, { recursive: true, force: true }, (error) => {
    if (error && error.code !== 'ENOENT') {
      log(`Failed to delete workflow directory ${workflowDir}: ${error.message}`);
      send({ type: 'error', message: 'Failed to delete workflow recordings' });
    } else {
      log(`Deleted workflow directory: ${workflowDir}`);
    }
    done();
  });
};
