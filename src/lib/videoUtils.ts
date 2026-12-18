export interface ExtractedVideoInfo {
  durationSeconds: number
  width: number
  height: number
  thumbnailBlob: Blob | null
  thumbnailPreviewUrl: string | null
}

/**
 * Reads local video file duration, dimensions, and captures a sharp JPEG thumbnail.
 */
export async function extractVideoMetadata(
  file: File,
  seekTimeSeconds?: number,
): Promise<ExtractedVideoInfo> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    video.playsInline = true
    video.crossOrigin = 'anonymous'
    video.src = objectUrl

    let settled = false
    const cleanup = () => {
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(objectUrl)
    }

    const finish = (info: ExtractedVideoInfo) => {
      if (settled) return
      settled = true
      cleanup()
      resolve(info)
    }

    const timeout = window.setTimeout(() => {
      finish({
        durationSeconds: Math.round(video.duration || 0),
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        thumbnailBlob: null,
        thumbnailPreviewUrl: null,
      })
    }, 10000)

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0
      const targetTime =
        typeof seekTimeSeconds === 'number'
          ? Math.min(Math.max(0, seekTimeSeconds), Math.max(0, duration - 0.1))
          : duration > 2
            ? Math.min(duration * 0.15, 4)
            : Math.min(duration * 0.5, 0.4)

      if (duration <= 0) {
        window.clearTimeout(timeout)
        finish({
          durationSeconds: 0,
          width: video.videoWidth || 0,
          height: video.videoHeight || 0,
          thumbnailBlob: null,
          thumbnailPreviewUrl: null,
        })
        return
      }

      try {
        video.currentTime = targetTime
      } catch {
        window.clearTimeout(timeout)
        finish({
          durationSeconds: Math.round(duration),
          width: video.videoWidth || 0,
          height: video.videoHeight || 0,
          thumbnailBlob: null,
          thumbnailPreviewUrl: null,
        })
      }
    }

    video.onseeked = () => {
      window.clearTimeout(timeout)
      const width = video.videoWidth || 1280
      const height = video.videoHeight || 720
      const targetW = Math.min(960, width)
      const targetH = Math.round((targetW / width) * height)

      const canvas = document.createElement('canvas')
      canvas.width = targetW
      canvas.height = targetH
      const ctx = canvas.getContext('2d')

      if (!ctx) {
        finish({
          durationSeconds: Math.round(video.duration || 0),
          width,
          height,
          thumbnailBlob: null,
          thumbnailPreviewUrl: null,
        })
        return
      }

      ctx.drawImage(video, 0, 0, targetW, targetH)
      canvas.toBlob(
        (blob) => {
          const previewUrl = blob ? URL.createObjectURL(blob) : null
          finish({
            durationSeconds: Math.round(video.duration || 0),
            width,
            height,
            thumbnailBlob: blob,
            thumbnailPreviewUrl: previewUrl,
          })
        },
        'image/jpeg',
        0.84,
      )
    }

    video.onerror = () => {
      window.clearTimeout(timeout)
      finish({
        durationSeconds: 0,
        width: 0,
        height: 0,
        thumbnailBlob: null,
        thumbnailPreviewUrl: null,
      })
    }
  })
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.left = '-9999px'
    document.body.appendChild(area)
    area.focus()
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}
