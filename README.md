# HUNTED LIBRARY — 2D Top-Down Horror Survival Game

A complete, 4-level 2D pixel-art horror survival game built with **HTML5, CSS3, JavaScript, and HTML5 Canvas**, designed specifically for **Android smartphones in landscape orientation** with full multi-touch controls, dynamic flashlight lighting, 7-state intelligent Ghost AI, 8 logical puzzles, inventory management, and `localStorage` auto-saving.

---

## Project Folder Structure

```text
HUNTED-LIBRARY/
├── index.html
├── style.css
├── manifest.json
├── README.md
├── src/
│   ├── main.js          # Game loop, dynamic lighting, rendering, interaction & level flow
│   ├── player.js        # Student character, 4-way movement, stamina, flashlight, hiding
│   ├── ghost.js         # 7-state Ghost AI (Patrol, Investigate, Detection, Chase, Search, Lost, Ambush)
│   ├── controls.js      # Multi-touch virtual joystick, action buttons & keyboard support
│   ├── collision.js     # Tile collision, line-of-sight raycast & BFS enemy pathfinding
│   ├── inventory.js     # Items, 5 Ancient Books, keys, batteries, brass bells & readable notes
│   ├── puzzles.js       # Interactive puzzle modals (keypads, sequences, symbols, hints)
│   ├── levels.js        # All 4 interconnected levels, maps, traps, hiding spots & clues
│   ├── audio.js         # Web Audio API dynamic horror ambience, heartbeat & SFX
│   ├── save.js          # localStorage auto-save, checkpoints, level unlocks & settings
│   └── ui.js            # All 11 screens, HUD, minimap toggle & cinematic ending sequence
└── assets/
    ├── characters/      # student_spritesheet.png
    ├── enemies/         # ghost_spritesheet.png
    ├── environments/    # tileset.png
    ├── objects/         # items.png, icon-192.png, icon-512.png
    ├── effects/         # vignette.png
    ├── sounds/          # footstep.wav, door_creak.wav, ghost_warn.wav, heartbeat.wav, puzzle_solve.wav, jumpscare.wav, pickup.wav
    └── music/           # ambient_horror.wav, victory_theme.wav
```

---

## How to Run Locally (Desktop / LAN)

1. **Direct Open**: Double-click `index.html` in Chrome, Edge, or Firefox (classic `<script defer>` modules work without CORS errors).
2. **Local Web Server (Recommended for Mobile Testing)**:
   - Using Node.js:
     ```bash
     npx serve . -p 8080
     ```
   - Or using Python:
     ```bash
     python -m http.server 8080
     ```
   - Open `http://localhost:8080` in your browser.

---

## Android Smartphone Testing Instructions

### Option A: Test Instantly Over Wi-Fi (Chrome on Android)
1. Start a local server on your PC (e.g., `npx serve . -p 8080` or `python -m http.server 8080`).
2. Find your PC's local IP address (`ipconfig` on Windows / `ifconfig` on macOS/Linux).
3. Connect your Android phone to the **same Wi-Fi network** and visit `http://<YOUR_PC_IP>:8080`.
4. Rotate your phone to **Landscape** and tap **Add to Home Screen** in Chrome to install it as a fullscreen Landscape PWA (`manifest.json`).

### Option B: USB Debugging via ADB Port Forwarding
1. Enable **Developer Options → USB Debugging** on your Android phone and connect via USB.
2. Open `chrome://inspect#devices` on desktop Chrome and enable **Port Forwarding** (`8080 -> localhost:8080`).
3. Open `http://localhost:8080` on your Android phone's Chrome browser.

---

## Packaging as an Android APK with Capacitor

Follow these steps to convert **Hunted Library** into a native Android APK:

1. **Install Prerequisites**:
   - Node.js (v18+)
   - Android Studio + Android SDK (API 33+)
   - Java JDK 17

2. **Initialize Capacitor in a `www/` Wrapper** (or copy web files into `www/`):
   ```bash
   npm init -y
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap init "Hunted Library" "com.huntedlibrary.game" --web-dir=www
   ```
   Copy `index.html`, `style.css`, `manifest.json`, `src/`, and `assets/` into `www/`.

3. **Add Android Platform & Lock Landscape Orientation**:
   ```bash
   npx cap add android
   ```
   Open `android/app/src/main/AndroidManifest.xml` and set `android:screenOrientation="landscape"` on `<activity android:name=".MainActivity">`.
   No dangerous permissions are required (audio and `localStorage` work inside WebView out of the box).

4. **Build & Run on Device**:
   ```bash
   npx cap sync android
   npx cap open android
   ```
   In Android Studio, click **Run ▶** to deploy directly to a connected Android phone.

5. **Generate a Signed Release APK**:
   - In Android Studio: **Build → Generate Signed Bundle / APK → APK**.
   - Create or select a `.jks` keystore, enter alias & passwords, select **release**, and build.
   - Install `app-release.apk` on any Android phone (`adb install app-release.apk`).

---

## Controls & Puzzle Guide

- **Virtual Joystick (Bottom-Left)** or `WASD` / Arrow Keys: Move quietly
- **⚡ RUN** (`Shift`): Sprint faster (emits loud footsteps that attract the ghost)
- **🔦 LIGHT** (`F`): Toggle flashlight (saves battery, narrows ghost sight distance)
- **✋ USE** (`E` / `Space`): Collect items, read notes, open doors, solve puzzles
- **🚪 HIDE** (`H`): Hide behind blue-curtain bookshelves or inside cupboards
- **🔔 LURE** (`Q`): Throw a brass bell distraction to pull the ghost away
- **🎒 BAG** (`I`): Open inventory, recharge battery cells, use first-aid kits, re-read clues

### Puzzle Solutions Summary (Spoilers)
1. **Level 1 — Reception Safe**: `472` (Clock `4`, Candles `7`, Lions `2`)
2. **Level 2 — Restricted Locker**: `3108` (Shelf 3 Row 1 `31` + August `08`)
3. **Level 2 — Forbidden Shelf Sequence**: `Dawn → Dusk → Eclipse → Void`
4. **Level 2 — Basement Symbol Seal**: `Eye`, `Flame`, `Crown`
5. **Level 3 — Underground Switches**: Activate in order `Switch II → Switch III → Switch I`
6. **Level 3 — Laboratory Vault Seal**: `Serpent`, `Moon`, `Key`
7. **Level 4 — Librarian's Secret Portrait Lock**: `5931`
8. **Level 4 — Emergency Exit Mechanism**: `I: Shadows → II: Whispers → III: Ash → IV: Hollow → V: Umbrae`
