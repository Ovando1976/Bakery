const createExpoWebpackConfigAsync = require("@expo/webpack-config");

module.exports = async function (env, argv) {
  const config = await createExpoWebpackConfigAsync(env, argv);

  // Polyfill Node modules for web
  config.resolve.fallback = {
    crypto: require.resolve("crypto-browserify"),
    stream: require.resolve("stream-browserify"),
    buffer: require.resolve("buffer/"),
    vm: require.resolve("vm-browserify"),
    process: require.resolve("process/browser"),
  };

  const webpack = require("webpack");
  config.plugins.push(
    new webpack.ProvidePlugin({
      Buffer: ["buffer", "Buffer"],
      process: ["process/browser"],
    })
  );

  // Force router root at build time
  config.plugins.push(
    new webpack.DefinePlugin({
      "process.env.EXPO_ROUTER_APP_ROOT": JSON.stringify("./app"),
    })
  );

  return config;
};
