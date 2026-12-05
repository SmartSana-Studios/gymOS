const { expo } = require('./app.json');
// The product version lives in one place, the root package.json (Story 33.3). The store version string is its first
// two segments ("1.9.0" -> "1.9"); build numbers stay with EAS (autoIncrement). app.json holds no version on purpose.
const { version: productVersion } = require('../../package.json');

function storeVersion(full) {
  const match = /^(\d+)\.(\d+)(?:[.+-].*)?$/.exec(String(full ?? '').trim());
  return match ? `${match[1]}.${match[2]}` : '';
}

const version = storeVersion(productVersion);
// A store build with no version string is worse than a failed build: stop here, loudly, when the root file or its version cannot be read.
if (!version) throw new Error(`The root package.json version (${String(productVersion)}) is missing or not X.Y.Z; app.config.js cannot set the store version.`);

module.exports = {
  ...expo,
  version,
  android: {
    ...expo.android,
    // EAS file variables resolve to a temporary path on the remote builder.
    // Local native builds continue to use the ignored developer-owned file.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
};
