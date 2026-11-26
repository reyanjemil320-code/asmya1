'use client'
import { useEffect } from 'react'
import { useStore } from '@/lib/store'

export default function PushSetup() {
  const { user } = useStore()
  useEffect(() => {
    if (!user || !('serviceWorker' in navigator) || !('PushManager' in window)) return

    async function saveSubscription(userId: string, sub: PushSubscription) {
      const keys = sub.toJSON().keys as { p256dh?: string; auth?: string } | undefined
      if (!keys?.p256dh || !keys?.auth) return
      // API expects FLAT fields: { userId, endpoint, p256dh, auth }
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          endpoint: sub.endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth,
        }),
      })
      if (!res.ok) console.error('Push subscribe save failed:', res.status)
    }

    async function setup() {
      try {
        const reg = await navigator.serviceWorker.ready
        let sub = await reg.pushManager.getSubscription()
        if (!sub) {
          const vpk = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
          if (!vpk) return
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vpk),
          })
        }
        await saveSubscription(user.id, sub)
      } catch (e) {
        console.error('Push sub error:', e)
      }
    }

    function urlBase64ToUint8Array(b64: string): Uint8Array {
      const padding = '='.repeat((4 - (b64.length % 4)) % 4)
      const base64 = (b64 + padding).replace(/-/g, '+').replace(/_/g, '/')
      const rawData = window.atob(base64)
      return Uint8Array.from(rawData, (c) => c.charCodeAt(0))
    }

    setup()
  }, [user?.id])
  return null
}
