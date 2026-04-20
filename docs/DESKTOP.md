# Desktop packaging (Windows / macOS / Linux)

The Expo app compiles to a static web bundle, which can be wrapped in a
native desktop shell. Two well-tested paths:

## Option A — Electron (recommended for fastest ship)

1. Build the Expo web bundle:

   ```bash
   npm --workspace @analytics-platform/app run web -- --output-dir dist
   # or: npx expo export -p web
   ```

2. Scaffold an Electron shell next to the app (`apps/desktop`):

   ```bash
   mkdir -p apps/desktop && cd apps/desktop
   npm init -y
   npm install --save-dev electron electron-builder
   ```

3. Minimal `main.js`:

   ```js
   const { app, BrowserWindow } = require("electron");
   const path = require("node:path");

   function createWindow() {
     const win = new BrowserWindow({
       width: 1280,
       height: 800,
       webPreferences: { contextIsolation: true, nodeIntegration: false },
     });
     win.loadFile(path.join(__dirname, "../../app/dist/index.html"));
   }
   app.whenReady().then(createWindow);
   ```

4. Distribute with `electron-builder` for Windows (`nsis`), macOS (`dmg`),
   and Linux (`AppImage`). Sign and notarize per platform docs.

## Option B — Tauri (smaller binaries, Rust shell)

1. Export the Expo web bundle as above.
2. `npm create tauri-app@latest` and point its `distDir` at the Expo web
   bundle. Tauri binaries are ~10× smaller than Electron and use the
   platform's native webview.

## Security notes for desktop

- Use `contextIsolation: true` and never expose `nodeIntegration` to the
  renderer in Electron.
- Load only the bundled HTML; do **not** load arbitrary remote URLs in the
  main `BrowserWindow`.
- The API base URL is read from `EXPO_PUBLIC_API_URL` at build time — point
  it at your production API before building the desktop artifact.
- Auto-update should be code-signed (Electron: `electron-updater`,
  Tauri: built-in updater).
