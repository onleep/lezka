import { defineConfig } from '@rsbuild/core';
import { pluginBabel } from '@rsbuild/plugin-babel';

export default defineConfig({
  source: {
    entry: { plugin: './src/main.ts' },
    preEntry: [
      'core-js/modules/es.symbol.constructor.js',
      'core-js/modules/es.symbol.iterator.js',
      'core-js/modules/web.dom-collections.iterator.js',
      'core-js/modules/es.map.constructor.js',
      'core-js/modules/es.set.constructor.js',
      'core-js/modules/es.array.at.js',
      'core-js/modules/es.array.flat-map.js',
      'core-js/modules/es.object.from-entries.js',
      'core-js/modules/es.string.match-all.js',
      'core-js/modules/web.url-search-params.constructor.js',
    ],
  },
  output: {
    overrideBrowserslist: ['safari 6'],
    polyfill: 'off',
    distPath: { js: '' },
    filenameHash: false,
    cleanDistPath: false,
    legalComments: 'none',
  },
  splitChunks: false,
  tools: {
    htmlPlugin: false,
    swc: {
      env: {
        exclude: [
          // lampa polyfills
          'es.array.find',
          'es.array.find-index',
          'es.array.includes',
          'es.function.bind',
          'es.math.trunc',
          'es.number.is-finite',
          'es.number.is-integer',
          'es.object.assign',
          'es.object.entries',
          'es.promise',
          'es.promise.all-settled',
          'es.promise.finally',
          'es.string.includes',
        ],
      },
    },
  },
  plugins: [
    pluginBabel({
      babelLoaderOptions: {
        plugins: ['@babel/plugin-transform-unicode-regex'],
      },
    }),
  ],
});
