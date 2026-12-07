/**
 * Optional Capacitor Android native bridge.
 * Safely no-ops in standard web browsers while enabling hardware Back Button handling,
 * fullscreen StatusBar hiding, SplashScreen dismissal, audio/save pause lifecycle,
 * and WakeLock on Android APK builds.
 */
export function initCapacitorBridge({ onBackButton, onPauseLifecycle, onResumeLifecycle }) {
  const cap = typeof window !== "undefined" ? window.Capacitor : null;
  const plugins = cap?.Plugins || {};
  const isNative = Boolean(cap?.isNativePlatform?.());

  if (isNative) {
    document.documentElement.classList.add("capacitor-native");
  }

  // Hide native Android status bar & splash screen cleanly
  try {
    if (plugins.StatusBar) {
      plugins.StatusBar.setOverlaysWebView?.({ overlay: true }).catch?.(() => {});
      plugins.StatusBar.hide?.().catch?.(() => {});
    }
    if (plugins.SplashScreen) {
      plugins.SplashScreen.hide?.().catch?.(() => {});
    }
  } catch {
    // Plugin optional
  }

  // Hardware Android Back button + Background/Foreground app lifecycle
  try {
    if (plugins.App?.addListener) {
      plugins.App.addListener("backButton", () => {
        if (onBackButton) onBackButton();
      });
      plugins.App.addListener("appStateChange", (state) => {
        if (state && !state.isActive) {
          if (onPauseLifecycle) onPauseLifecycle();
        } else {
          if (onResumeLifecycle) onResumeLifecycle();
        }
      });
    }
  } catch {
    // Plugin optional
  }

  let wakeLock = null;
  const requestWakeLock = async () => {
    try {
      if (navigator.wakeLock && !document.hidden && !wakeLock) {
        wakeLock = await navigator.wakeLock.request("screen");
        wakeLock.addEventListener?.("release", () => {
          wakeLock = null;
        });
      }
    } catch {
      // WakeLock unsupported or disallowed
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && isNative) {
      requestWakeLock();
    }
  });

  if (isNative) {
    requestWakeLock();
  }

  return {
    isNative,
    exitApp() {
      try {
        if (plugins.App?.exitApp) {
          plugins.App.exitApp();
          return true;
        }
      } catch {
        // Fallback below
      }
      return false;
    },
    requestWakeLock
  };
}
