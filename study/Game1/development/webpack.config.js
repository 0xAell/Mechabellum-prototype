const path = require('path');

module.exports = {
  mode: 'development',
  entry: './src/index.html',
  module: {
    parser: { html: { chunkName: 'bundle' } },
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
    ],
  },
  resolve: {
    extensions: ['.tsx', '.ts', '.js'],
  },
  output: {
    filename: 'bundle.js',
    htmlFilename: 'index.html',
    path: path.resolve(__dirname, 'dist'),
  },
  devServer: {
    static: {
      directory: path.join(__dirname, 'dist'),
    },
    compress: true,
    port: 9001,
    hot: true,
  },
}; 