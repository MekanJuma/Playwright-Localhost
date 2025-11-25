#!/usr/local/bin/node
const pathSeparator = process.platform === 'win32' ? ';' : ':';
const additionalPaths = process.platform === 'win32'
  ? ['C:\\Program Files\\nodejs', 'C:\\Windows\\System32']
  : ['/usr/local/bin', '/usr/bin', '/bin', '/opt/homebrew/bin'];

process.env.PATH = `${additionalPaths.join(pathSeparator)}${pathSeparator}${process.env.PATH || ''}`;


const nativeMessage = require('chrome-native-messaging');
const paths = require('./utils/paths');
const createLogger = require('./utils/logger');
const handleStartRecording = require('./handlers/startRecording');
const handleRunExecution = require('./handlers/runExecution.js');
const handleDeleteFlow = require('./handlers/deleteFlow.js');
const handleDeleteExecution = require('./handlers/deleteExecution.js');
const handleSelectExecution = require('./handlers/selectExecution');
const handleCloneTestFlow = require('./handlers/cloneTestFlow.js');


const { log } = createLogger(paths.logFile);

const input = new nativeMessage.Input();
const output = new nativeMessage.Output();

const withContext = (handler) => (msg, send, done) =>
  handler({ msg, send, done, paths, log });

const handlers = {
  DELETE_WORKFLOW: withContext(handleDeleteFlow),

  DELETE_TEST_FLOW: withContext(handleDeleteFlow),
  DELETE_EXECUTION: withContext(handleDeleteExecution),
  CLONE_TEST_FLOW: withContext(handleCloneTestFlow),

  SELECT_EXECUTION: withContext(handleSelectExecution),

  START_RECORDING: withContext(handleStartRecording),
  RUN_EXECUTION: withContext(handleRunExecution)
};

const transform = new nativeMessage.Transform((msg, push, done) => {
  log(`Message received: ${JSON.stringify(msg)}`);

  const send = (response) => {
    log(`Sending response: ${JSON.stringify(response)}`);
    push(response);
  };

  const handler = handlers[msg.action];
  if (handler) {
    handler(msg, send, done);
  } else {
    log(`Unknown action: ${msg.action}`);
    send({ type: 'error', message: 'Unknown action' });
    done();
  }
});

process.stdin.pipe(input).pipe(transform).pipe(output).pipe(process.stdout);

log('Host ready and listening...');
