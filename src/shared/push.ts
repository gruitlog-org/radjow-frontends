// Notifications on this phone or computer. Android and desktop browsers can
// do it right here; an iPhone only from a page on its home screen, opened
// from there.
export type PushSupport = 'yes' | 'home-screen-first' | 'no'

export function isIos(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints): boolean {
  // An iPad says it is a Mac; it has a touch screen though.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
}
const onHomeScreen = () => (navigator as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches

export function pushSupport(): PushSupport {
  if (isIos() && !onHomeScreen()) return 'home-screen-first'
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window ? 'yes' : 'no'
}

export function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const s = atob(base64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (base64url.length % 4)) % 4))
  const out = new Uint8Array(new ArrayBuffer(s.length))
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

const WORKER = '/push-sw.js'
const subscription = async () => (await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()) ?? null

// The question first, before anything is awaited: Safari only asks it
// straight from the tap.
export async function subscribe(publicKey: string): Promise<PushSubscriptionJSON | 'denied'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  const registration = await navigator.serviceWorker.register(WORKER, { scope: '/' })
  const applicationServerKey = keyBytes(publicKey)
  const existing = await registration.pushManager.getSubscription()
  // Made for another key (an installation set up anew): no longer valid.
  const same = existing && String(new Uint8Array(existing.options.applicationServerKey ?? new ArrayBuffer(0))) === String(applicationServerKey)
  if (existing && !same) await existing.unsubscribe()
  await navigator.serviceWorker.ready
  return (existing && same ? existing : await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })).toJSON()
}

export const currentEndpoint = async () => (Notification.permission === 'granted' ? ((await subscription())?.endpoint ?? null) : null)
