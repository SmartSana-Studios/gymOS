const { expo } = require('./app.json');
// The product version lives in one place, the root package.json (Story 33.3). The store version string is its first
// two segments ("1.9.0" -> "1.9"); build numbers stay with EAS (autoIncrement). app.json holds no version on purpose.
const { version: productVersion } = require('../../package.json');

function storeVersion(full) {
  const match = /^(\d+)\.(\d+)(?:[.+-].*)?$/.exec(String(full ?? '').trim());
  return match ? `${match[1]}.${match[2]}` : '';
}

module.exports = {
  ...expo,
  version: storeVersion(productVersion),
  android: {
    ...expo.android,
    // EAS file variables resolve to a temporary path on the remote builder.
    // Local native builds continue to use the ignored developer-owned file.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
};
