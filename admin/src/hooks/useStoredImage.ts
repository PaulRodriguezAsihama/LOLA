'use client'

import { useEffect, useState } from 'react'

import { HttpClient } from '@/peticiones/client/http'

export function useStoredImage(path: string | undefined, open: boolean) {
  const [image, setImage] = useState<{ path: string; url: string }>()
  useEffect(() => {
    if (!open || !path?.startsWith('/identity-assets/')) return
    const controller = new AbortController()
    let objectUrl: string | undefined
    HttpClient.getFile(path, controller.signal)
      .then(blob => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setImage({ path, url: objectUrl })
      })
      .catch(() => {
        if (!controller.signal.aborted) setImage(undefined)
      })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
      setImage(current => current?.url === objectUrl ? undefined : current)
    }
  }, [path, open])
  if (!path?.startsWith('/identity-assets/')) return path
  return image?.path === path ? image.url : undefined
}
