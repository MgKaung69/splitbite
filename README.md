# SplitBite

Split a restaurant receipt by who shared each dish. The app supports equal shares, individual items, whole units and percentages. The scanner runs in the browser. It uses Tesseract.js and bundled English, Thai and Burmese recognition models. No API key or paid service is needed.

## Use Google AI Studio

This is a Vite and React app. Keep your existing Next.js repository separate. Create a new empty private GitHub repository, for example splitbite-studio. Put the contents of this folder at the top level of that repository. The repository root should show package.json, src and public. Exclude the standalone demo and local build output.

In Google AI Studio Build choose the plus sign in the prompt area, then Import from GitHub. Select the new repository. Keep last night's chat as a backup. After importing, use this short first prompt.

> Open this existing SplitBite project. Keep the React/Vite stack, all ten avatars, motion, receipt reader and splitting math. First run npm ci, npm test, npm run lint and npm run build. Report any failing command and the smallest fix. Do not regenerate the app, replace the UI, add external APIs, or publish anything.

If the sandbox blocks camera access, use Upload photo. Test installation on a top-level HTTPS site outside the editor preview.

## Run from VS Code

Use Node 24 and npm. Open this folder in VS Code. Run the following from the Windows terminal.

~~~cmd
npm.cmd ci
npm.cmd run dev
~~~

Open the local URL printed in the terminal. To verify a change and build the production app, use the following.

~~~cmd
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
~~~

The lint command runs TypeScript. The build generates dist, copies OCR assets from npm packages and prepares the service worker. Deploy the contents of dist at the root of an HTTPS site to enable installation. Open once online to cache the app and reader. Use the browser's installation option or Add to Home Screen on iOS. Rebuild after changes. To produce a separate single-file demo, run npm.cmd run offline and open dist/Open-SplitBite.html. A local file does not install the web app.

## What to test

- On the home page, use the three dots to switch language and theme. The layout centers the header and hero at desktop sizes.
- Upload a clear, upright receipt with one item per line and prices on the right. Choose English, Thai plus English or Burmese plus English. Review every result. Low-confidence entries require confirmation. A missed or misread line can still have a high confidence score. Retrying recognition resets the review draft.
- Prices on a receipt line are treated as line totals. The editor also supports a per-unit price. The printed total is compared against the total after manual adjustments. A discrepancy is a warning. Check fees, taxes and discounts before accepting.
- Save a crew in the bill editor to reuse names and avatars on new bills. History keeps up to 100 bills per browser, subject to storage capacity. Photos are excluded from saved history. No accounts or cloud sync.
- Tap a dish to enter quantities or percentages. The latter use integer hundredths of a percent and must total 100%. For a percentage split of an entire meal, make one item with the full amount and choose Percentage on it.
- Undo restores the last dish selection or allocation on the assignment and Pass the Plate screens. Payments have their own undo. Recorded amounts stay unchanged when a bill changes. Reconcile any refunds or additional balance manually.
- The calculation code in src/utils/splitMath.ts allocates line totals in integer minor units by largest remainder. Ties follow friend order. The tests in src/utils cover amount conservation, currencies, receipt parsing and previous flows.
- Payments use copied or shared messages and manual confirmation only. No bank connection. Use demo details on shared computers. Some example names, accessibility labels and payment instructions remain in their original language.

See licenses for included software and src/fonts/OFL.txt for Plus Jakarta Sans.
