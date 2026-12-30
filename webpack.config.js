const webpack = require('webpack');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');

const sourcePath = path.join(__dirname, './src');
const outPath = path.join(__dirname, './dist');

// Emit the entry page after realContentHash has finalized the JS and CSS.
// The reverse proxy matches the unquoted entry URLs and adjacent integrity attributes.
class IndexHtmlPlugin {
  apply(compiler) {
    const template = path.join(sourcePath, 'index.html');
    compiler.hooks.thisCompilation.tap('IndexHtmlPlugin', compilation => {
      compilation.fileDependencies.add(template);
      compilation.hooks.processAssets.tap({
        name: 'IndexHtmlPlugin',
        stage: webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT,
      }, () => {
        const files = compilation.entrypoints.get('main').getFiles();
        const script = files.find(file => file.endsWith('.js'));
        const styles = files.filter(file => file.endsWith('.css'));
        const production = compiler.options.mode === 'production';
        if (!script || (production && !styles.length)) {
          throw new Error('Missing main entry assets for index.html');
        }

        const url = file => `/${file}?${compilation.hash}`;
        const integrity = file => {
          const bytes = compilation.getAsset(file).source.buffer();
          return 'sha384-' + createHash('sha384').update(bytes).digest('base64');
        };
        const links = production ? [
          '<link rel=icon href=/favicon.ico>',
          `<link rel=preload as=script href=${url(script)} integrity=${integrity(script)}>`,
          '<link rel=preload as=font href=/fonts/HelveticaNeue.woff2 type=font/woff2 crossorigin>',
          '<link rel=preload as=font href=/fonts/Montserrat-SemiBold.woff2 type=font/woff2 crossorigin>',
          ...styles.map(file => `<link rel=stylesheet href=${url(file)} integrity=${integrity(file)}>`),
        ] : [];
        const html = readFileSync(template, 'utf8')
          .replace('<!-- entry-links -->', links.join('\n    '))
          .replace('{{scriptUrl}}', url(script));
        compilation.emitAsset('index.html', new webpack.sources.RawSource(html));
      });
    });
  }
}

const ENV_TYPE = {
  DEV: 'development',
  PRODUCTION: 'production',
};

module.exports = function(env) {
  const mode = (env && env.mode) || ENV_TYPE.PRODUCTION;
  return {
    mode: mode,
    context: sourcePath,
    entry: {
      main: './index.tsx',
    },
    output: {
      path: outPath,
      publicPath: '/',
      filename: 'app.[contenthash].js',
      clean: true,
    },
    // Production bundles are copied into the backend's public resources and served as is,
    // so a source map emitted there would be served too. Keep them for development only.
    devtool: mode === ENV_TYPE.PRODUCTION ? false : 'source-map',
    resolve: {
      extensions: ['.ts', '.tsx', '.js', '.jsx'],
      // Prefer each package's browser build, but keep excluding the `module`
      // (jsnext:main) field - https://github.com/Microsoft/TypeScript/issues/11677
      mainFields: ['browser', 'main'],
      modules: [
        sourcePath,
        path.join(__dirname, 'node_modules')
      ],
      // webpack 5 dropped the automatic Node core-module polyfills that the old
      // `node: { fs: 'empty', net: 'empty' }` block used to configure.
      fallback: {
        fs: false,
        net: false,
      }
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /(node_modules|ArachneUIComponents|@types)/gi,
          use: ['ts-loader']
        },
        {
          test: /\.jsx?$/,
          exclude: /(node_modules|ArachneUIComponents)/,
          use: ['babel-loader']
        },
        {
          test: /\.scss$/,
          use: [
            {
              loader: mode === ENV_TYPE.PRODUCTION ? MiniCssExtractPlugin.loader : 'style-loader'
            },
            {
              loader: "css-loader",
              options: {
                // Root-relative url(/fonts/...) references point at assets that
                // CopyWebpackPlugin emits into dist/ and the server exposes at
                // runtime, so leave them for the browser to resolve.
                url: {
                  filter: (url) => !url.startsWith('/'),
                },
              },
            },
            {
              loader: "sass-loader",
              options: {
                sassOptions: {
                  includePaths: [
                    sourcePath,
                    path.join(__dirname, 'node_modules')
                  ],
                  // Silence deprecations raised inside node_modules only - the
                  // tootik package still uses @import internally and we cannot
                  // fix it here. Deprecations in this app's own stylesheets are
                  // still reported.
                  quietDeps: true,
                },
              },
            },
          ]
        }
      ]
    },
    devServer: {
      static: {
        directory: sourcePath,
      },
      historyApiFallback: true,
      hot: true,
      port: 3000,
      proxy: [
        {
          // `/auth/sso` requires authentication server-side, so Spring Security
          // bounces it through its own entry point: /auth/sso -> 302 /login ->
          // (SAML) /saml2/**. Those hops belong to the backend, but they are
          // plain page loads, so without them listed here historyApiFallback
          // swallows the redirect and serves index.html - the SSO popup then
          // renders the SPA shell with no matching route, i.e. blank.
          context: [
            '/api',
            '/auth/sso',
            '/auth/slo',
            '/login',
            '/logout',
            '/saml2',
            '/default-ui.css',
          ],
          target: 'http://localhost:3010',
        },
      ],
    },
    plugins: [
      ...(mode === ENV_TYPE.PRODUCTION
        ? [new MiniCssExtractPlugin({ filename: 'app.[contenthash].css' })]
        : []),
      new IndexHtmlPlugin(),
      new CopyWebpackPlugin({
        patterns: [
          { from: 'favicon.ico', to: 'favicon.ico' },
          {
            from: path.join(__dirname, 'node_modules/arachne-ui-components/lib/resources/fonts'),
            to: 'fonts'
          },
          {
            from: path.join(__dirname, 'node_modules/arachne-ui-components/lib/resources/material-design-icons/iconfont'),
            to: 'fonts'
          },
          {
            from: path.join(__dirname, 'resources/icons'),
            to: 'icons'
          },
          {
            from: path.join(sourcePath, 'robots.txt'),
            to: 'robots.txt'
          },
        ],
      }),
      new webpack.DefinePlugin({
        __DEV__: mode === ENV_TYPE.DEV,
      }),
    ],
  };
}
