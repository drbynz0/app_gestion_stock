const path = require('path');
const fs = require('fs');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

const appDirectory = path.resolve(__dirname);

const envFile = path.resolve(appDirectory, '.env');
const envContent = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
const envValues = Object.fromEntries(
  envContent
    .split(/\r?\n/)
    .map(line => line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*([^#]*)\s*$/))
    .filter(Boolean)
    .map(([, key, value]) => [key, value.trim().replace(/^['"]|['"]$/g, '')]),
);

// Modules React Native qui doivent être transpilés par Babel pour le Web
const babelLoaderConfiguration = {
  test: /\.(tsx|ts|jsx|js)$/,
  include: [
    path.resolve(appDirectory, 'index.web.js'),
    path.resolve(appDirectory, 'App.tsx'),
    path.resolve(appDirectory, 'src'),
    path.resolve(appDirectory, 'node_modules/react-native-vector-icons'),
    path.resolve(appDirectory, 'node_modules/react-native-image-picker'),
    path.resolve(appDirectory, 'node_modules/react-native-toast-message'),
  ],
  use: {
    loader: 'babel-loader',
    options: {
      cacheDirectory: true,
      configFile: false,
      babelrc: false,
      sourceType: 'unambiguous',
      presets: ['module:@react-native/babel-preset'],
      plugins: [
        'react-native-web',
        [
          'module-resolver',
          {
            root: ['./src'],
            extensions: ['.web.ts', '.web.tsx', '.ts', '.tsx', '.js', '.jsx', '.json'],
            alias: {
              '@api': './src/api',
              '@components': './src/components',
              '@screens': './src/screens',
              '@navigation': './src/navigation',
              '@theme': './src/theme',
              '@types': './src/types',
              '@app-types': './src/types',
              '@store': './src/store',
              '@hooks': './src/hooks',
              '@utils': './src/utils',
              '@config': './src/config',
            },
          },
        ],
      ],
    },
  },
};

// Loader pour les polices TTF (icônes) et images (Webpack 5 Asset Modules)
const fontLoaderConfiguration = {
  test: /\.ttf$/,
  type: 'asset/resource',
};

const imageLoaderConfiguration = {
  test: /\.(gif|jpe?g|png|svg)$/,
  type: 'asset',
};

const cssLoaderConfiguration = {
  test: /\.css$/,
  use: ['style-loader', 'css-loader'],
};

const esmResolveRule = {
  test: /\.m?js/,
  resolve: {
    fullySpecified: false,
  },
};

module.exports = {
  entry: path.resolve(appDirectory, 'index.web.js'),
  output: {
    path: path.resolve(appDirectory, 'dist'),
    filename: 'bundle.web.js',
    publicPath: '/',
  },
  module: {
    rules: [
      esmResolveRule,
      babelLoaderConfiguration,
      fontLoaderConfiguration,
      imageLoaderConfiguration,
      cssLoaderConfiguration,
    ],
  },
  resolve: {
    extensions: [
      '.web.tsx',
      '.web.ts',
      '.tsx',
      '.ts',
      '.web.jsx',
      '.web.js',
      '.jsx',
      '.js',
      '.json',
    ],
    alias: {
      'react-native$': 'react-native-web',
      '@react-native/assets-registry/registry$': path.resolve(appDirectory, 'src/config/assetsRegistryWebMock.js'),
      '@react-native/assets-registry': path.resolve(appDirectory, 'src/config/assetsRegistryWebMock.js'),
      'react-native-config': path.resolve(appDirectory, 'src/config/webConfigFallback.js'),
      'react-native-keychain': path.resolve(appDirectory, 'src/config/keychainWebMock.js'),
      'react-native-reanimated': path.resolve(appDirectory, 'src/config/reanimatedWebMock.js'),
      'react-native-worklets': path.resolve(appDirectory, 'src/config/workletsWebMock.js'),
      '@react-native-vector-icons/material-design-icons': path.resolve(appDirectory, 'node_modules/react-native-vector-icons/MaterialCommunityIcons.js'),
      '@expo/vector-icons/MaterialCommunityIcons': path.resolve(appDirectory, 'node_modules/react-native-vector-icons/MaterialCommunityIcons.js'),
      '@api': path.resolve(appDirectory, 'src/api'),
      '@components': path.resolve(appDirectory, 'src/components'),
      '@screens': path.resolve(appDirectory, 'src/screens'),
      '@navigation': path.resolve(appDirectory, 'src/navigation'),
      '@theme': path.resolve(appDirectory, 'src/theme'),
      '@types': path.resolve(appDirectory, 'src/types'),
      '@app-types': path.resolve(appDirectory, 'src/types'),
      '@store': path.resolve(appDirectory, 'src/store'),
      '@hooks': path.resolve(appDirectory, 'src/hooks'),
      '@utils': path.resolve(appDirectory, 'src/utils'),
      '@config': path.resolve(appDirectory, 'src/config'),
    },
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: path.resolve(appDirectory, 'public/index.html'),
    }),
    new webpack.DefinePlugin({
      __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
      'process.env.API_BASE_URL': JSON.stringify(process.env.API_BASE_URL || envValues.API_BASE_URL || ''),
      'process.env.DEFAULT_APP_NAME': JSON.stringify(process.env.DEFAULT_APP_NAME || envValues.DEFAULT_APP_NAME || ''),
    }),
  ],
  devServer: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: 'all',
    historyApiFallback: true,
    hot: true,
    open: false,
    client: {
      overlay: {
        errors: true,
        warnings: false,
      },
    },
  },
};
