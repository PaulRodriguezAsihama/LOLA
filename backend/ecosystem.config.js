module.exports = {
  apps: [
    {
      name: 'devBackend_cattletoken',
      script: 'dist/index.js',
      watch: true,
    },
    {
      name: 'backend_cattletoken',
      script: 'dist/index.js',
      watch: true,
    },
  ],
};
