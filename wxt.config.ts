import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'API Logs Picker (APL)',
    short_name: 'APL',
    description:
      'DevTools network inspector that captures API calls and copies formatted Slack, Markdown, and JSON logs.',
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    // Only "storage" is needed (to remember your toggles). DevTools network
    // access does not require any host permissions.
    permissions: ['storage'],
  },
});
