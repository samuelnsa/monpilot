self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const target = new URL(event.notification.data?.url || '/objectifs', self.location.origin)
      if (target.origin !== self.location.origin) return

      const clients = await self.clients.matchAll({
        includeUncontrolled: true,
        type: 'window',
      })
      for (const client of clients) {
        if (new URL(client.url).origin !== target.origin) continue
        await client.navigate(target.href)
        await client.focus()
        return
      }
      await self.clients.openWindow(target.href)
    })(),
  )
})
