export type BrowserNotificationPermission = 'default' | 'granted' | 'denied' | 'unsupported';

export function isBrowserNotificationSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator
  );
}

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

let registrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!registrationPromise) {
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    registrationPromise = navigator.serviceWorker.register(swUrl).catch(() => null);
  }
  return registrationPromise;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  try {
    await registerNotificationServiceWorker();
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return getBrowserNotificationPermission();
  }
}

export async function showBrowserNotification(
  title: string,
  options: { body: string; tag: string; data?: Record<string, unknown> },
): Promise<void> {
  if (getBrowserNotificationPermission() !== 'granted') return;
  try {
    const registration = await registerNotificationServiceWorker();
    if (!registration) return;
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 3000)),
    ]);
    await registration.showNotification(title, {
      body: options.body,
      tag: options.tag,
      data: options.data,
    });
  } catch {
    // Browser notification failures never affect the in-app list.
  }
}
