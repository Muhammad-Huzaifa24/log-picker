import { resolve } from 'node:path';
import { defineWebExtConfig } from 'wxt';

// Keeps one Chrome profile between `npm run dev` runs so you only have to
// log in to your work apps once.
export default defineWebExtConfig({
  chromiumProfile: resolve('.wxt/chrome-data'),
  keepProfileChanges: true,
  // If Chrome doesn't open automatically, uncomment and set your path:
  // binaries: { chrome: '/path/to/chrome' },
});
