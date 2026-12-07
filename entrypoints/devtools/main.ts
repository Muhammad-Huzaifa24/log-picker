import { browser } from '#imports';

// Registers the "API Logs Picker" tab next to Elements / Console / Network.
// '/panel.html' is built from entrypoints/panel/index.html.
browser.devtools.panels.create('API Logs Picker', 'icon/32.png', '/panel.html');
