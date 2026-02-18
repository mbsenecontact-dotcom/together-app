export function isNative() {
    return !!window.Capacitor?.isNativePlatform?.();
  }
  