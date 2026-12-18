import type { VideoRecord } from '../types/archive'

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  const pad = (n: number) => n.toString().padStart(2, '0')
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

export function formatTimecode(currentSeconds: number): string {
  const safe = Math.max(0, currentSeconds || 0)
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = Math.floor(safe % 60)
  const frames = Math.floor((safe % 1) * 30)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2).replace('.', ',')} Go`
}

export function formatShortDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoDate))
  } catch {
    return isoDate
  }
}

export function generateNextCaseCode(
  videos: VideoRecord[],
  prefix = 'VNC',
): string {
  const existingPrefixMatch = videos[0]?.caseCode.match(/^([A-Za-z0-9]+)-/)
  const cleanPrefix =
    existingPrefixMatch?.[1]?.toUpperCase() ||
    prefix
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4) ||
    'VNC'

  let maxNum = 0
  for (const v of videos) {
    const match = v.caseCode.match(/(\d+)$/)
    if (match) {
      const n = parseInt(match[1], 10)
      if (!Number.isNaN(n) && n > maxNum) {
        maxNum = n
      }
    }
  }
  return `${cleanPrefix}-${String(maxNum + 1).padStart(3, '0')}`
}

export interface ParsedExternalVideo {
  kind: 'direct' | 'embed'
  url: string
  provider: string
  autoThumbnailUrl?: string
}

export function parseExternalVideoUrl(rawUrl: string): ParsedExternalVideo {
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return { kind: 'direct', url: '', provider: 'DIRECT' }
  }

  // YouTube (watch, youtu.be, shorts, embed)
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  )
  if (ytMatch) {
    const id = ytMatch[1]
    return {
      kind: 'embed',
      url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
      provider: 'YOUTUBE',
      autoThumbnailUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
    }
  }

  // Streamable
  const streamableMatch = trimmed.match(/streamable\.com\/(?:e\/)?([A-Za-z0-9]+)/)
  if (streamableMatch) {
    return {
      kind: 'embed',
      url: `https://streamable.com/e/${streamableMatch[1]}`,
      provider: 'STREAMABLE',
    }
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeoMatch) {
    return {
      kind: 'embed',
      url: `https://player.vimeo.com/video/${vimeoMatch[1]}?title=0&byline=0&portrait=0`,
      provider: 'VIMEO',
    }
  }

  // Google Drive
  const driveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/)
  if (driveMatch) {
    return {
      kind: 'embed',
      url: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      provider: 'GOOGLE DRIVE',
    }
  }

  // Medal.tv
  const medalMatch = trimmed.match(/medal\.tv\/(?:games\/[^/]+\/clips|clips)\/([A-Za-z0-9_-]+)/)
  if (medalMatch) {
    return {
      kind: 'embed',
      url: `https://medal.tv/clip/${medalMatch[1]}/embed`,
      provider: 'MEDAL',
    }
  }

  return {
    kind: 'direct',
    url: trimmed,
    provider: 'FLUX DIRECT',
  }
}

export function getClassificationStyles(level: string): {
  badge: string
  dot: string
} {
  switch (level) {
    case 'TOP SECRET':
      return {
        badge: 'bg-red-500/15 text-red-400 border-red-500/40',
        dot: 'bg-red-500',
      }
    case 'SECRET':
      return {
        badge: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
        dot: 'bg-orange-400',
      }
    case 'CONFIDENTIEL':
      return {
        badge: 'bg-[#E5A93C]/15 text-[#F5C056] border-[#E5A93C]/40',
        dot: 'bg-[#E5A93C]',
      }
    default:
      return {
        badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
        dot: 'bg-emerald-400',
      }
  }
}

export function slugifyFilename(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase()
}
