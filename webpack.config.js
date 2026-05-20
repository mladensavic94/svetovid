const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = (env = {}) => {
  const browser = env.browser || 'chrome';
  const isFirefox = browser === 'firefox';
  const manifestSrc = isFirefox ? 'manifest.firefox.json' : 'manifest.json';
  const outDir = isFirefox ? 'dist-firefox' : 'dist';

  return {
    entry: {
      'background/service-worker': './background/service-worker.js',
      'content/inject': './content/inject.js',
      'content/main-world': './content/main-world.js',
    },
    output: {
      path: path.resolve(__dirname, outDir),
      filename: '[name].js',
      clean: true,
    },
    module: {
      rules: [
        {
          test: /\.js$/,
          exclude: /node_modules/,
          use: 'babel-loader',
        },
      ],
    },
    plugins: [
      new CopyPlugin({
        patterns: [
          { from: manifestSrc, to: path.resolve(__dirname, outDir, 'manifest.json') },
          { from: 'popup', to: path.resolve(__dirname, outDir, 'popup') },
          { from: 'explainers', to: path.resolve(__dirname, outDir, 'explainers') },
          { from: 'data', to: path.resolve(__dirname, outDir, 'data') },
          { from: 'icons', to: path.resolve(__dirname, outDir, 'icons'), noErrorOnMissing: true },
        ],
      }),
    ],
    resolve: {
      extensions: ['.js'],
    },
    // Webpack's size hints assume a web page critical path. Data assets loaded
    // lazily by the service worker (tracker-radar/summary.json) don't apply.
    performance: {
      assetFilter: filename => !filename.includes('tracker-radar'),
    },
  };
};
