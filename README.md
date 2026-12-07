# API Copy

A Chrome DevTools panel that turns any API call into a report-ready block: **URL, request, response**,
formatted as Markdown and copied in one click.

Built with WXT, React 19, TypeScript, MUI, and Redux Toolkit.

## Setup

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

`npm run dev` opens Chrome with the extension loaded and hot reload on. The browser profile is kept in
`.wxt/chrome-data`, so you only log in to your work apps once.

## Use it

1. In the Chrome window that opened, go to the app you're testing.
2. Press **F12** (or Ctrl/Cmd+Shift+I) to open DevTools.
3. Open the **API Copy** tab. It may be hidden behind the `»` overflow arrow.
4. Use the app. XHR and fetch calls appear in the list.
5. Click a call, check the preview, then click **Copy report** and paste it into your ticket.

Other buttons copy just the **URL**, the **Request** body, the **Response** body, or a **cURL** command.

## Toggles

| Toggle | What it does |
|---|---|
| XHR/Fetch only | Hides images, scripts, CSS, etc. Turn off to see everything. |
| Failed only | Shows only calls with status 400+ (or network errors). |
| Include headers | Adds request headers to the copied report. |
| Mask secrets | Replaces tokens, passwords, cookies, API keys, etc. with `[REDACTED]`. On by default. |

Toggle choices are remembered between sessions.

## Load it in your normal Chrome (no dev server)

```bash
npm run build
```

Then open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select
`.output/chrome-mv3`. After any rebuild, click the reload icon on the extension card, then close and
reopen DevTools.

To package it for sharing with teammates: `npm run zip` (creates a zip in `.output/`).

## Troubleshooting

- **No "API Copy" tab:** reload the extension, then close and reopen DevTools.
- **List is empty:** only requests made while DevTools is open are captured. Open DevTools, then refresh
  the page. Also try turning off "XHR/Fetch only".
- **Chrome doesn't open with `npm run dev`:** set your Chrome path in `web-ext.config.ts`
  (`binaries: { chrome: '...' }`).
- **Response shows as empty:** binary responses (images, PDFs) are skipped on purpose.
- **Copy fails:** select the text in the preview and press Ctrl/Cmd+C.

## Project layout

```
entrypoints/
  devtools/        Registers the DevTools tab
  panel/           The React UI (App, components, MUI theme)
shared/
  capture.ts       Reads requests from the DevTools network API
  format.ts        Markdown report + cURL formatting
  redact.ts        Masks secrets in URLs, headers, and bodies
  clipboard.ts     Copy with fallback
  storage.ts       Persisted toggles
store/             Redux Toolkit slices, selectors, hooks
```

## Security note

The report can contain customer data or tokens. Keep "Mask secrets" on, and skim the preview before
pasting into shared tickets. Masking is key-name based (for example `password`, `token`, `apiKey`), so it
can't catch secrets stored under unusual names.
