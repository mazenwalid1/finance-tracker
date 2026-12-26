# Finance Tracker

A small React and TypeScript app for tracking income and expenses, in the
browser or as an Android app. Transactions stay on the device. Use **Backup** in
Settings to save them to a file or move them to another device.

## Features

- Add, edit, delete (with undo), search and filter income and expenses
- Monthly summaries, charts and insights
- Monthly budgets per category
- Add transactions by pasting Banque Misr or National Bank of Egypt (Al Ahly) messages, or automatically on Android
- CSV export, and JSON backup and restore
- Light and dark themes

## Run locally

```bash
npm install
npm run dev
```

## Android app

The same app, wrapped with [Capacitor](https://capacitorjs.com). It works
offline and does not have permission to use the internet. You need Android
Studio.

1. On the phone, turn on **Developer options**, then **USB debugging**.
2. Connect the phone with a USB cable and accept the prompt on it.
3. Run `npm run android`. When Android Studio has finished loading, choose the
   phone at the top and press **Run**.

To add bank messages automatically, turn on **Bank messages** in Settings. The
app then checks for new SMS each time it opens. If the SMS permission is locked,
open the app's page in the phone's settings and choose **Allow restricted
settings** from the menu first.

Uninstalling the app deletes its data, so save a backup first.

## Available scripts

- `npm run dev` - start the Vite development server
- `npm run build` - type-check and create a production build
- `npm run android` - build the app and open it in Android Studio
- `npm run lint` - run ESLint
- `npm test` - run the test suite once
- `npm run test:watch` - re-run tests as files change
- `npm run preview` - preview the production build locally
