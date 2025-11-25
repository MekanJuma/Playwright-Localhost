const extensionMap = {
  typescript: 'ts',
  javascript: 'js',
  python: 'py',
  java: 'java',
  csharp: 'cs',
};

const getExtension = (language) => extensionMap[language] || 'ts';

module.exports = {
  getExtension,
};
