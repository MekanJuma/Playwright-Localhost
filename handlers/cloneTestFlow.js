const fs = require('fs');
const path = require('path');

module.exports = ({ msg, send, done, paths, log }) => {
  const { workflowId, testFlowId, newTestFlowId, lastOpenedExecutionId } = msg;

  if (!workflowId || !testFlowId || !newTestFlowId || !lastOpenedExecutionId) {
    send({ type: 'error', message: 'Missing identifiers for cloning test flow' });
    done();
    return;
  }

  const sourceDir = path.join(paths.recordingsDir, workflowId, testFlowId);
  const destinationDir = path.join(paths.recordingsDir, workflowId, newTestFlowId);

  if (!fs.existsSync(sourceDir)) {
    const message = `Source test flow directory not found: ${sourceDir}`;
    log(message);
    send({ type: 'error', message });
    done();
    return;
  }

  const files = fs.readdirSync(sourceDir);
  const sourceFile = files.find(file => file.startsWith(lastOpenedExecutionId));

  if (!sourceFile) {
    const message = `No recording found for execution ${lastOpenedExecutionId} in ${sourceDir}`;
    log(message);
    send({ type: 'error', message });
    done();
    return;
  }

  fs.mkdirSync(destinationDir, { recursive: true });

  const extension = path.extname(sourceFile) || '.ts';
  const destinationFile = `${lastOpenedExecutionId}${extension}`;

  try {
    fs.copyFileSync(
      path.join(sourceDir, sourceFile),
      path.join(destinationDir, destinationFile)
    );
    log(
      `Cloned execution ${lastOpenedExecutionId} from ${sourceFile} to ${path.join(
        destinationDir,
        destinationFile
      )}`
    );
  } catch (error) {
    log(`Failed to clone recording: ${error.message}`);
    send({ type: 'error', message: 'Failed to clone test flow recording' });
  }

  done();
};
