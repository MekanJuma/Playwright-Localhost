const fs = require('fs');

module.exports = (logFile) => {
  fs.writeFileSync(logFile, `=== Host started at ${new Date().toISOString()} ===\n`);

  const log = (message) => {
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${message}\n`);
  };

  return { log };
};
