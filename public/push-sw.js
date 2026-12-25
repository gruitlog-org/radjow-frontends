// Shows a notification from gruitlog-backend (src/notify), also with every page
// closed, and opens its page when it is tapped. It keeps no pages: without a
// connection there is no register to look at.
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    // not ours
  }
  event.waitUntil(self.registration.showNotification(data.title || 'gruitlog', { body: data.body || '', tag: data.tag, data: { url: data.url || '/' }, icon: '/icons/brew-192.png?v=712ee4a7' }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/', self.location.origin)
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
      const there = open.find((c) => new URL(c.url).pathname === url.pathname)
      return there ? there.focus() : self.clients.openWindow(url.href)
    })
  )
})
