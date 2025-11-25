const fs = require('fs');
const path = require('path');

module.exports = ({ msg, send, done, paths, log }) => {
  if (!msg.workflowId || !msg.testFlowId || !msg.executionId) {
    send({ type: 'error', message: 'Missing identifiers for selecting execution' });
    done();
    return;
  }

  const workflowDir = path.join(paths.recordingsDir, msg.workflowId);
  const testFlowDir = path.join(workflowDir, msg.testFlowId);

  log(
    `Selecting execution ${msg.executionId} for test flow ${msg.testFlowId} from workflow ${msg.workflowId}`
  );

  if (!fs.existsSync(testFlowDir)) {
    log(`Test flow directory not found: ${testFlowDir}`);
    send({ type: 'error', message: 'Test flow recordings not found' });
    done();
    return;
  }

  const files = fs.readdirSync(testFlowDir);
  const executionFile = files.find(file => file.startsWith(msg.executionId));

  if (!executionFile) {
    log(`Execution file not found for id: ${msg.executionId}`);
    send({ type: 'error', message: 'Execution file not found' });
    done();
    return;
  }

  const filePath = path.join(testFlowDir, executionFile);

  try {
    const code = fs.readFileSync(filePath, 'utf8');
    log(`Successfully read execution file: ${executionFile}, length: ${code.length}`);

    send({
      type: 'testExecutionSelected',
      testFlowId: msg.testFlowId,
      executionId: msg.executionId,
      code,
    });
  } catch (err) {
    log(`Error reading execution file: ${err.message}`);
    send({ type: 'error', message: `Failed to read execution: ${err.message}` });
  }

  done();
};
