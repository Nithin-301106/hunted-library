# HUNTED LIBRARY

A 2D atmospheric horror survival game built with **HTML5**, **CSS3**, **JavaScript (ES Modules)**, and **HTML5 Canvas**, designed specifically for **Android smartphones in landscape orientation** (with full keyboard support for desktop testing).

## Features
- **Landscape Mobile-First Controls**: Multi-touch virtual thumbstick + tactile `LIGHT`, `RUN`, and `ACT` buttons, plus automatic portrait-orientation prompt and Fullscreen PWA manifest support.
- **Dynamic Lighting & Shadows**: Real-time Canvas darkness mask with a directional flashlight cone, flickering wall sconces, and low-sanity fear vignette.
- **Stealth & 4 Horror Enemies**:
  - **The Faceless Librarian**: Relentless patrol & line-of-sight hunter that investigates footsteps and doors.
  - **The Crawler**: Low, erratic lunge-burst predator with weak eyesight but hyper-sensitive hearing and a snaring strike.
  - **The Forgotten Student**: Spectral stalker that recoils inside direct flashlight beams, phases closer in darkness, and drains heavy sanity.
  - **The Archive Keeper**: Heavy lantern-bearing warden that smashes closed wooden doors during pursuit.
- **4 Interconnected Sequentially Unlocked Levels**:
  - **1. The Silent Witness**: Patrolled by *The Faceless Librarian*. Recover all 3 Torn Pages and solve the Archive Brass Cipher to descend.
  - **2. The Forbidden Archives**: Patrolled by *The Faceless Librarian* and *The Crawler*. Power the Floodgate Conduit Switches, gather 3 Folios, and unseal the Catacomb Gate.
  - **3. Below the Dead**: Patrolled by *The Crawler* and *The Forgotten Student*. Attune the Nocturnal UV Mural, recover 2 Crypt Folios, and unlock the Ossuary Sanctum.
  - **4. The Last Page**: Guarded by *The Archive Keeper*, *The Forgotten Student*, and *The Faceless Librarian*. Restore Keeper's Ward Circuit, recover the Ashen Rune Tablet, and break the Final Courtyard Seal.
- **Mobile Inventory & Auto-Save / Checkpoints**: Touch-friendly categorized Satchel (`All`, `Keys`, `Notes`, `Books`, `Puzzle`, `Gear`) to collect, inspect, use, and drop keys, lore notes, 5 ancient books, batteries, and puzzle relics. Automatic periodic local saves, `beforeunload`/`pagehide` browser-refresh persistence, milestone checkpoints (`Load Checkpoint` / `Retry Checkpoint`), and persistent unlocked levels, solved puzzles, and completed objectives in `localStorage`.
- **4-Tier Sanity System**: Decreasing sanity triggers edge darkening, nervous flashlight jitter, phantom whispers/footsteps, unreliable environmental mirages (phantom doors, bleeding shelves), and dissolving hallucinations—while keeping all puzzle stations and modals 100% crisp and fair.
- **Original Horror Audio & Volume Settings**: Loopable original Gothic horror score (`cursed-library-theme.wav`), ambient library soundscape (`ambient-library.wav`), footsteps, spectral whispers, door creaks, enemy warnings, jump scares, and puzzle chimes with procedural Web Audio API fallbacks and 4-channel volume sliders (`Master`, `Music`, `SFX`, `Ambient`) + Mute.
- **40 Unique Gameplay Objectives (10 per Level)**: Tracked live in the HUD (`Goals X/40`) and Objective Tracker modal with unique IDs, real completion conditions, item/stat rewards, progression perks & chapter unlocks, and local `localStorage` saving.
- **10 Logical Puzzles with Optional Hints**: Chronological book sequencing, 4-digit locker & door cipher codes, coupled switch relays, dust-wiped UV hidden symbols, Caesar-shift diary decoding, and the multi-stage final exit combination—each with progressive optional hints.
- **Archive Keeper Boss Encounter, 3 Endings & Cinematic Finale**: Phase-shifting final boss encounter (`Vault Warden` → `Unleashed`) with Ward Circuit staggers, a live Boss Threat HUD banner, and three playable endings (**Normal Escape**, **Sacrifice**, and **Secret Truth**) presented through an animated letterboxed cinematic finale into victory/game-over summary screens with run telemetry and ending badges.

## Project Structure
```text
hunted-library/
├── index.html
├── style.css
├── manifest.json
├── README.md
├── src/
│   ├── main.js        # App bootstrapper wiring engine subsystems, UI, and scenes
│   ├── engine/
│   │   ├── GameLoop.js     # Clamped delta-time loop, fixed physics step, FPS monitor
│   │   ├── Camera.js       # Smooth 2D follow camera, clamping, shake, frustum culling
│   │   ├── Renderer.js     # HiDPI Canvas renderer, static tile cache, lighting mask
│   │   ├── AtmosphereFX.js # Baked fog stamps, dust pool, swaying shadows, disturbances
│   │   ├── TileMap.js      # Reusable tilemap, hitbox registry, collision, DDA raycaster
│   │   ├── AssetLoader.js  # Async image/JSON/audio manifest loader with fallbacks
│   │   └── SceneManager.js # Scene lifecycle registration and transitions
│   ├── scenes/
│   │   ├── TitleScene.js   # Atmospheric title/end-screen backdrop
│   │   └── GameplayScene.js # Active floor, player, ghost AI, puzzles, and camera
│   ├── player.js      # Player movement, stats (HP, sanity, stamina, battery), stealth
│   ├── controls.js    # Android multi-touch joystick/buttons, zoom/scroll guards, keyboard
│   ├── levels.js      # Multi-floor tilemaps, static/dynamic layers, raycasting, items
│   ├── ghost.js       # Ghost FSM AI (patrol, investigate, chase, search) & LOS
│   ├── ui.js          # HUD bars, modals, inventory, lore notes, touch state
│   ├── audio.js       # Procedural Web Audio horror soundscape & SFX
│   ├── inventory.js   # Satchel items, clues, and consumable batteries
│   ├── puzzles.js     # Cipher dial lock & rune sequence puzzle modals
│   ├── capacitor.js   # Android Capacitor bridge (Back button, StatusBar, lifecycle)
│   └── save.js        # localStorage save/load manager
└── assets/
    ├── characters/    # Character sprite sheets (optional overrides)
    ├── enemies/       # Ghost sprite sheets (optional overrides)
    ├── environments/  # Tiles, props, app icon
    ├── sounds/        # Sound effect files (optional overrides)
    └── music/         # Background music tracks (optional overrides)
```

## Running Locally
Because the project uses native ES Modules (`<script type="module">`), serve the folder over a local HTTP server rather than opening `index.html` directly via `file://`.

Using Python:
```bash
python -m http.server 8080
```

Or using Node.js:
```bash
npx serve . -l 8080
```

Then open `http://localhost:8080` in your browser (or on your Android phone over the same Wi-Fi network using your PC's local IP).

## Android APK Packaging (Capacitor)
See [CAPACITOR_BUILD.md](CAPACITOR_BUILD.md) for Capacitor setup, Android landscape lock configuration, and Gradle APK build commands (`npm run build:web` & `npm run cap:sync`).
