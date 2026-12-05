const path = require('path');

const babelOptions = (conCobertura) => ({
  presets: [
    ['@babel/preset-env', { targets: { chrome: '100' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  plugins: conCobertura ? ['istanbul'] : [],
});

// Archivos de prueba (no se miden en la cobertura): specs, setup y utilidades de src/testing
const ARCHIVOS_DE_PRUEBA = /(\.spec\.jsx?|karma\.setup\.js|[\\/]testing[\\/].*\.js)$/;

module.exports = function (config) {
  config.set({
    frameworks: ['jasmine', 'webpack'],
    plugins: [
      'karma-jasmine',
      'karma-webpack',
      'karma-chrome-launcher',
      'karma-coverage',
      'karma-spec-reporter',
    ],
    files: [
      { pattern: 'src/karma.setup.js', watched: false },
      { pattern: 'src/**/*.spec.jsx', watched: false },
    ],
    preprocessors: {
      'src/karma.setup.js': ['webpack'],
      'src/**/*.spec.jsx': ['webpack'],
    },
    webpack: {
      mode: 'development',
      devtool: false,
      resolve: { extensions: ['.js', '.jsx'] },
      module: {
        rules: [
          // package.json usa "type": "module": permite importar archivos .js sin escribir la extension
          { test: /\.m?js$/, resolve: { fullySpecified: false } },
          {
            test: /\.jsx?$/,
            include: path.resolve(__dirname, 'src'),
            exclude: ARCHIVOS_DE_PRUEBA,
            use: { loader: 'babel-loader', options: babelOptions(true) },
          },
          {
            test: ARCHIVOS_DE_PRUEBA,
            include: path.resolve(__dirname, 'src'),
            use: { loader: 'babel-loader', options: babelOptions(false) },
          },
        ],
      },
    },
    reporters: ['spec', 'coverage'],
    coverageReporter: {
      dir: 'coverage-karma',
      reporters: [{ type: 'text' }, { type: 'html' }],
    },
    browsers: ['ChromeHeadless'],
    singleRun: true,
  });
};