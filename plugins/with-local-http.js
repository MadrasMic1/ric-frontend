// POC support for the supplied private HTTP API. Use HTTPS for release builds.
const { withAndroidManifest, withInfoPlist } = require('expo/config-plugins');
module.exports = function withLocalHttp(config) {
  const http = !(process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000').startsWith('https://');
  config = withAndroidManifest(config, result => {
    const app = result.modResults.manifest.application?.[0];
    if (app) app.$['android:usesCleartextTraffic'] = String(http);
    return result;
  });
  return withInfoPlist(config, result => {
    if (http) result.modResults.NSAppTransportSecurity = { NSAllowsArbitraryLoads: true, NSAllowsLocalNetworking: true };
    return result;
  });
};
