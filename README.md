# Finance Tracker

A small React and TypeScript app for tracking income and expenses, in the
browser or as an Android app. Transactions stay on the device. Use **Backup** in
Settings to save them to a file or move them to another device.

[**Try the live demo**](https://mazenwalid1.github.io/finance-tracker/) with
made-up data. Nothing you enter there is saved.

<p>
  <img src="docs/screenshots/home.png" width="32%" alt="Home: what is left this month, a spending forecast and budgets" />
  <img src="docs/screenshots/messages.png" width="32%" alt="Two bank messages turned into transactions with suggested categories" />
  <img src="docs/screenshots/trends.png" width="32%" alt="Trends: income and spending over six months" />
</p>

<img src="docs/screenshots/desktop.png" alt="Home on a wide screen in the dark theme" />

## Features

- Add, edit, delete (with undo), search and filter income and expenses
- Monthly summaries and six-month trends
- Monthly budgets per category, with early warnings
- A forecast of what you will spend this month
- Bank transfers grouped by person each month, with the option to leave someone out of the totals
- Money in and spending for each bank, when you have more than one
- Add transactions by pasting Banque Misr, National Bank of Egypt (Al Ahly), Arab Bank or CIB messages, or automatically on Android
- CSV export, and JSON backup and restore
- Light and dark themes

## Install on Android

[**Download the newest version**](https://github.com/mazenwalid1/finance-tracker/releases/latest/download/finance-tracker.apk)
(Android 8 or newer), open the file and allow the install. To update, do the
same again: your data stays. The app cannot check for updates by itself because
it has no internet access.

To add bank messages automatically, turn on **Bank messages** in Settings. The
app then checks for new SMS each time it opens. If the SMS permission is locked,
open the app's page in the phone's settings and choose **Allow restricted
settings** from the menu first.

Uninstalling the app deletes its data, so save a backup first.

## Run locally

```bash
npm install
npm run dev
```

## Build the Android app

The same app, wrapped with [Capacitor](https://capacitorjs.com). It works
offline and does not have permission to use the internet. You need Android
Studio.

1. On the phone, turn on **Developer options**, then **USB debugging**.
2. Connect the phone with a USB cable and accept the prompt on it.
3. Run `npm run android`. When Android Studio has finished loading, choose the
   phone at the top and press **Run**.

This installs "Finance Tracker Dev" next to the downloaded app, with its own
data. Each merge to `main` publishes a new version that is signed with a private
key kept in GitHub's encrypted secrets.

## Available scripts

- `npm run dev` - start the Vite development server
- `npm run build` - type-check and create a production build
- `npm run build:demo` - build the web demo, which GitHub publishes on each merge to `main`
- `npm run android` - build the app and open it in Android Studio
- `npm run lint` - run ESLint
- `npm test` - run the test suite once
- `npm run test:watch` - re-run tests as files change
- `npm run preview` - preview the production build locally
