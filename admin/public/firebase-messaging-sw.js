// Tombstone service worker: unregisters itself and releases control so that the
// previously-installed Firebase messaging worker stops controlling this origin.
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', () => {
  self.clients.claim()
  self.registration.unregister()
})
