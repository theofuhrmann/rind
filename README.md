# Rind

A local-first, MIT-licensed journal for making plant-based cheese. Track wheels from fermentation to tasting with photos, ingredient lists, equipment, fridge readings and tasting notes. Use it in a browser, as an iPhone Home Screen app, or in Electron on desktop.

**Early release.** No account, analytics, third-party fonts, or external assets are required. Cloud services are off by default.

## Install on iPhone

1. Open Rind in **Safari** on an HTTPS host. The planned portfolio address is `https://theofuhrmann.github.io/projects/rind/`. The site has not been deployed.
2. Tap **Share → Add to Home Screen**, enable **Open as Web App** if offered, then tap **Add**. See [Apple’s guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios).
3. Launch Rind from the new icon while online. Once the app shell is cached, try closing and reopening it in Airplane Mode. Start a journal there or merge a .rind backup from Files. If you already recorded batches in Safari, export those first.

Hosting the interface does not sync your records. GitHub Pages only serves static files. For personal use choose a trusted origin. Sites under different paths of the same domain share browser storage access, so prefer a dedicated domain if other projects are hosted there.

### Preview the portfolio path locally

Run `python3 serve.py --open` and visit `http://127.0.0.1:8765/projects/rind/`. The preview server also supports the root URL for existing journals. The trailing slash keeps script, icon and manifest URLs relative to the app. The service worker only caches the app shell in its own scope.

For a static Astro portfolio, the contents of `web/` map to `public/projects/rind/`. Keep private backups, server files and the Git repository outside that directory. This repository has no website deployment workflow.

Other HTTPS hosts can serve web/ at the root or under a project path with a trailing slash. Bump the cache version in web/sw.js whenever shipping changes. Avoid hosting your private vault or backups under web/.

## Try it on Mac

Double-click **Open Rind.command** in Finder. It requires Python 3 at /usr/bin/python3 and opens http://127.0.0.1:8765/projects/rind/ in your default browser. Keep the Terminal window open and press Control-C to stop the server. Alternatively, from this directory run:

    python3 serve.py --open

Click **Sample journal → Start my journal** for a clean, persistent journal. Sample edits disappear when you reload. In Inventory add your ingredients first to get quick-add buttons in the batch form. Quantities are free text and using ingredients does not deduct stock. Use **Log stage** as often as you like, including several photos at the same stage, one per entry. The most recent entry sets the batch stage. Timestamps use local wall time. Photos are resized to 1440 pixels on the long side and re-encoded as JPEG. Keep originals elsewhere.

## Desktop

With Node.js 24 and npm available, run these commands in the project folder:

    npm install
    npm start

To build a local desktop app for the current OS, install [Electron Packager](https://www.npmjs.com/package/@electron/packager) and run the build script. It stages only the app shell and web files. Keep personal files out of web/.

    npm install --save-dev @electron/packager
    npm run package

The output goes into dist/. Signing, notarization, distribution and automatic updates are not configured. Check [Electron security releases](https://releases.electronjs.org/release?channel=stable) before packaging.

## Moving between devices

- Electron, Safari, other browsers and installed web apps may each have separate local storage. Data in IndexedDB is not encrypted by Rind. Use a private OS login, device encryption and device lock. Clearing app data can erase the local journal.
- **Local only → Export encrypted backup** creates a .rind file. Choose a strong unique passphrase and save it in a personal password manager. Save the file to iCloud Drive using the system file chooser or move it there afterwards. On the second device, **Merge a backup** combines records by ID. Repeat in both directions as needed. This is manual. Native [CloudKit](https://developer.apple.com/documentation/cloudkitjs/cloudkit.database) would need an Apple developer container, schema and sign-in.
- The hosted web app can generate tasting links. The link fragment contains the batch UUID and cheese name, readable by anyone with the link. Guest code runs separately and does not query your journal. Friends share a reply through their own messaging app. Use **Tastings → Add friend’s reply** to review and import it. Replies are unverified. A private host must be reachable by your guest, or host the guest files separately and use that origin in the invitation.

## Optional web sync prototype

One private journal per server. Use a dedicated, trusted host. The built-in server binds to loopback only. Do not directly expose Python's development server to the internet.

    python3 serve.py --init
    python3 serve.py --sync --open

The first command creates .vault/ and prints a random pairing key once. Store that key privately. The server keeps a verifier, not the key. Do not share the key or host .vault/ as static files. For other devices use a private HTTPS reverse proxy with request limits, timeouts, no credential logging and no caching. Serve the web app and /vault on the same origin. Forward Authorization, If-Match and ETag. Only trust a server that you control because it serves the code that handles your key.

Open the web app on each device. Select **Connect private server** and enter the key each session. It merges local and remote data immediately, then syncs on edits, returning to the tab and reconnecting. Select **Sync now** to refresh a tab manually. Sync on only one tab per device. The desktop app uses backups for transfer.

Snapshots use AES-GCM with a fresh IV and salt and PBKDF2-SHA256 with 600,000 iterations. The complete encrypted file travels on each change, with a 64 MiB limit including photos. Make separate backups. Independent entries merge, but editing the same record on two devices keeps the latest timestamp, including deletions. Keep device clocks accurate. On a stale server write, sync again. This prototype has not had a security audit or live multi-device testing.

## Checks and next steps

Run from this folder. The Node checks use only built-in modules. They require no Electron install.

    npm test
    npm run benchmark

    python3 -B -m unittest discover -s tests
    /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/model.js
    swift tests/check.swift

The jsc command is a Mac alternative for the model checks. The last check needs a working macOS GUI session and uses a temporary WebKit data store. Before trusting real records, try a test photo, export a backup, restore in a separate browser, and confirm that the journal survived. Test conflicting offline edits on two devices before enabling sync.

Future work: map a sample Obsidian note and its attachments into a previewable import, add a read-only wine-fridge sensor adapter once the hardware is known, and expose an opt-in MCP server with draft entries for review. No agent access or hardware integration is enabled.

## Contributing

Keep every local action usable with sync disconnected. Journal records are immutable after saving. Changes go through merge and persist, including deletion markers. web/database.js upgrades the original snapshot in one IndexedDB transaction and writes changed records only. web/catalog.js indexes by ID, type and batch once per snapshot. web/sync.js handles optional server transfers independently. Startup still loads all records, including photos, and sync still transfers a full snapshot. Use the benchmark for stage lookup only.

Use synthetic fixtures in tests and issue reports. Never include private journal exports, real photos, pairing keys, .vault/ or credentials. For storage changes, test a previous journal, an offline edit and a backup round trip.

## License

[MIT](LICENSE). The private flag in package.json prevents accidental publication to npm.
