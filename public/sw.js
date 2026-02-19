self.addEventListener('push', event => {
  const d = event.data.json()
  event.waitUntil(
    self.registration.showNotification(d.question_text, {
      body: `A: ${d.option_a}  B: ${d.option_b}  C: ${d.option_c}  D: ${d.option_d}`,
      actions: [
        { action: 'A', title: 'A' },
        { action: 'B', title: 'B' },
        { action: 'C', title: 'C' },
        { action: 'D', title: 'D' },
      ],
      data: d,
      requireInteraction: true,
      tag: d.notification_id,
    })
  )
})

self.addEventListener('notificationclick', event => {
  const { action } = event
  const { notification_id } = event.notification.data
  event.notification.close()
  event.waitUntil(
    fetch('/api/quiz/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notification_id, selected_option: action }),
    })
      .then(r => r.json())
      .then(result => {
        if (result.redirect_open) {
          return clients.openWindow(`/?answer=${notification_id}`)
        }
      })
  )
})
