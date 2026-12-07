# Building Hunted Library as an Android APK (Capacitor)

The project uses zero-build native ES modules, offline pre-generated `.png`/`.wav` assets, and an integrated Capacitor Android bridge ([src/capacitor.js](src/capacitor.js)) for hardware Back button handling, fullscreen immersive StatusBar hiding, SplashScreen dismissal, and lifecycle save/audio pause.

## Prerequisites
- **Node.js 18+** & **npm**
- **Android Studio** (Android SDK 34+, JDK 17+)

## Packaging Steps
```bash
# 1. Install Capacitor CLI & Android plugins
npm install

# 2. Bundle clean runtime web assets into www/
npm run build:web

# 3. Add the native Android platform (first time only)
npm run cap:add:android

# 4. Sync www/ assets & plugins into the Android project
npm run cap:sync
```

## Enforce Landscape & Immersive Mode in Android
After running `npm run cap:add:android`, open `android/app/src/main/AndroidManifest.xml` and set `android:screenOrientation="sensorLandscape"` on `<activity android:name=".MainActivity" ...>`:

```xml
<activity
    android:name=".MainActivity"
    android:screenOrientation="sensorLandscape"
    android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
    android:launchMode="singleTask"
    android:exported="true">
```

Copy `assets/environments/icon-512.png` into Android mipmap launcher icons (or generate them via `@capacitor/assets`), then build your APK:

```bash
# Build Debug APK directly from CLI:
cd android
./gradlew assembleDebug
# Output APK: android/app/build/outputs/apk/debug/app-debug.apk

# Or open Android Studio to sign and build Release APK / AAB:
npm run cap:open
```
