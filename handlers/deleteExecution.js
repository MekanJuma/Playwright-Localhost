const fs = require('fs');
const path = require('path');

module.exports = ({ msg, send, done, paths, log }) => {
  const { workflowId, testFlowId, executionId } = msg;

  if (!workflowId || !testFlowId || !executionId) {
    send({ type: 'error', message: 'Missing identifiers for deleting execution' });
    done();
    return;
  }

  const executionDir = path.join(paths.recordingsDir, workflowId, testFlowId);
  const executionFiles = fs.existsSync(executionDir)
    ? fs.readdirSync(executionDir)
    : [];
  const targetFile = executionFiles.find(file => file.startsWith(executionId));

  if (!targetFile) {
    log(`No recording found for execution ${executionId} in ${executionDir}`);
    done();
    return;
  }

  const filePath = path.join(executionDir, targetFile);
  fs.rm(filePath, { force: true }, error => {
    if (error && error.code !== 'ENOENT') {
      log(`Failed to delete execution file ${filePath}: ${error.message}`);
      send({ type: 'error', message: 'Failed to delete execution recording' });
    } else {
      log(`Deleted execution recording: ${filePath}`);
    }
    done();
  });
};
