import {
  DEFAULT_SITE_PROFILE,
  type CreateVideoPayload,
  type SiteProfile,
  type UpdateVideoPayload,
  type VideoRecord,
} from '../types/archive'
import { parseExternalVideoUrl } from './formatters'

const PROFILE_KEY = 'vance_archive_profile_v1'
const VIDEOS_KEY = 'vance_archive_videos_v1'
const DB_NAME = 'vance_archive_media_v1'
const STORE_NAME = 'blobs'

const objectUrlCache = new Map<string, string>()

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function putBlob(key: string, blob: Blob): Promise<void> {
  const db = await openMediaDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(blob, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function getBlob(key: string): Promise<Blob | null> {
  const db = await openMediaDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const req = tx.objectStore(STORE_NAME).get(key)
    req.onsuccess = () => resolve((req.result as Blob | undefined) || null)
    req.onerror = () => reject(req.error)
  })
}

async function deleteBlob(key: string): Promise<void> {
  const cached = objectUrlCache.get(key)
  if (cached) {
    URL.revokeObjectURL(cached)
    objectUrlCache.delete(key)
  }
  const db = await openMediaDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function resolveMediaUrl(url: string | null): Promise<string | null> {
  if (!url) return null
  if (!url.startsWith('idb://')) return url
  const key = url.slice(6)
  const cached = objectUrlCache.get(key)
  if (cached) return cached
  const blob = await getBlob(key)
  if (!blob) return null
  const objUrl = URL.createObjectURL(blob)
  objectUrlCache.set(key, objUrl)
  return objUrl
}

function makeSeedVideos(): VideoRecord[] {
  const now = Date.now()
  return [
    {
      id: 'demo-vnc-001',
      caseCode: 'VNC-001',
      title: 'Interception nocturne — Docks Sud',
      description:
        "Extrait bodycam complet lors de l'approche du hangar n°14. Contact visuel établi avec le convoi à 23h41, échange radio confirmé sur la fréquence cryptée 4-ALPHA. Séquence archivée comme pièce principale du dossier.",
      category: 'BODYCAM',
      classification: 'CONFIDENTIEL',
      rpDate: '16/12/2026 — 23:41',
      location: 'PORT SUD · HANGAR 14',
      tags: ['bodycam', 'nuit', 'docks', 'piece-01'],
      sourceType: 'demo',
      videoUrl: 'demo://bodycam-docks',
      storagePath: null,
      thumbnailUrl: null,
      thumbnailPath: null,
      durationSeconds: 45,
      fileSizeBytes: 28_400_000,
      allowDownload: false,
      showHudDefault: true,
      isPublished: true,
      isFeatured: true,
      views: 14,
      createdAt: new Date(now - 1000 * 60 * 60 * 18).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 18).toISOString(),
      demoScene: 'bodycam-docks',
    },
    {
      id: 'demo-vnc-002',
      caseCode: 'VNC-002',
      title: 'Caméra #04 — Parking souterrain Nord',
      description:
        "Capture issue du réseau de vidéosurveillance municipal avant coupure du flux à 02h14. Identification partielle d'une berline noire sans plaques entrant par la rampe B. À recouper avec le rapport de terrain.",
      category: 'SURVEILLANCE',
      classification: 'TOP SECRET',
      rpDate: '14/12/2026 — 02:11',
      location: 'CENTRE-VILLE · NIVEAU -2',
      tags: ['cctv', 'vehicule', 'surveillance'],
      sourceType: 'demo',
      videoUrl: 'demo://cctv-garage',
      storagePath: null,
      thumbnailUrl: null,
      thumbnailPath: null,
      durationSeconds: 36,
      fileSizeBytes: 19_200_000,
      allowDownload: false,
      showHudDefault: true,
      isPublished: true,
      isFeatured: false,
      views: 9,
      createdAt: new Date(now - 1000 * 60 * 60 * 52).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 52).toISOString(),
      demoScene: 'cctv-garage',
    },
    {
      id: 'demo-vnc-003',
      caseCode: 'VNC-003',
      title: 'Débriefing vocal & enregistrement salle B',
      description:
        "Compte-rendu enregistré par Vance après l'exfiltration. Synthèse des éléments récupérés, chronologie des appels et consignes pour le destinataire de l'archive.",
      category: 'BRIEFING',
      classification: 'SECRET',
      rpDate: '11/12/2026 — 19:05',
      location: 'SAFEHOUSE // SECTEUR EST',
      tags: ['briefing', 'rapport', 'audio-video'],
      sourceType: 'demo',
      videoUrl: 'demo://briefing-ops',
      storagePath: null,
      thumbnailUrl: null,
      thumbnailPath: null,
      durationSeconds: 60,
      fileSizeBytes: 34_800_000,
      allowDownload: true,
      showHudDefault: true,
      isPublished: true,
      isFeatured: false,
      views: 21,
      createdAt: new Date(now - 1000 * 60 * 60 * 110).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 110).toISOString(),
      demoScene: 'briefing-ops',
    },
  ]
}

function readRawVideos(): VideoRecord[] {
  try {
    const raw = localStorage.getItem(VIDEOS_KEY)
    if (!raw) {
      const seeded = makeSeedVideos()
      localStorage.setItem(VIDEOS_KEY, JSON.stringify(seeded))
      return seeded
    }
    return JSON.parse(raw) as VideoRecord[]
  } catch {
    return makeSeedVideos()
  }
}

function writeRawVideos(videos: VideoRecord[]): void {
  localStorage.setItem(VIDEOS_KEY, JSON.stringify(videos))
}

async function hydrateVideo(video: VideoRecord): Promise<VideoRecord> {
  const [resolvedVideo, resolvedThumb] = await Promise.all([
    resolveMediaUrl(video.videoUrl),
    resolveMediaUrl(video.thumbnailUrl),
  ])
  return {
    ...video,
    videoUrl: resolvedVideo || video.videoUrl,
    thumbnailUrl: resolvedThumb,
  }
}

export const localStore = {
  async fetchProfile(): Promise<SiteProfile> {
    try {
      const raw = localStorage.getItem(PROFILE_KEY)
      const parsed: SiteProfile = raw
        ? { ...DEFAULT_SITE_PROFILE, ...JSON.parse(raw) }
        : DEFAULT_SITE_PROFILE
      const resolvedAvatar = await resolveMediaUrl(parsed.avatarUrl)
      return { ...parsed, avatarUrl: resolvedAvatar }
    } catch {
      return DEFAULT_SITE_PROFILE
    }
  },

  async updateProfile(
    updates: Partial<SiteProfile>,
    avatarFile?: File | null,
  ): Promise<SiteProfile> {
    const raw = localStorage.getItem(PROFILE_KEY)
    const current: SiteProfile = raw
      ? { ...DEFAULT_SITE_PROFILE, ...JSON.parse(raw) }
      : DEFAULT_SITE_PROFILE

    let avatarUrl = updates.avatarUrl !== undefined ? updates.avatarUrl : current.avatarUrl
    if (avatarFile) {
      const key = `avatar-${Date.now()}`
      await putBlob(key, avatarFile)
      avatarUrl = `idb://${key}`
    }

    const next: SiteProfile = {
      ...current,
      ...updates,
      avatarUrl,
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
    const resolvedAvatar = await resolveMediaUrl(next.avatarUrl)
    return { ...next, avatarUrl: resolvedAvatar }
  },

  async fetchVideos(includeDrafts: boolean): Promise<VideoRecord[]> {
    const raw = readRawVideos()
    const filtered = includeDrafts ? raw : raw.filter((v) => v.isPublished)
    const sorted = [...filtered].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    return Promise.all(sorted.map(hydrateVideo))
  },

  async fetchVideoByIdOrCode(
    idOrCode: string,
    includeDrafts: boolean,
  ): Promise<VideoRecord | null> {
    const raw = readRawVideos()
    const normalized = idOrCode.trim().toLowerCase()
    const found = raw.find(
      (v) =>
        (v.id.toLowerCase() === normalized ||
          v.caseCode.toLowerCase() === normalized) &&
        (includeDrafts || v.isPublished),
    )
    if (!found) return null
    return hydrateVideo(found)
  },

  async createVideo(
    payload: CreateVideoPayload,
    onProgress?: (pct: number) => void,
  ): Promise<VideoRecord> {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    let videoUrl = ''
    let storagePath: string | null = null
    let fileSizeBytes = 0
    let autoThumb: string | null = null

    if (payload.sourceType === 'upload' && payload.videoFile) {
      onProgress?.(20)
      const videoKey = `video-${id}`
      await putBlob(videoKey, payload.videoFile)
      onProgress?.(75)
      videoUrl = `idb://${videoKey}`
      storagePath = videoKey
      fileSizeBytes = payload.videoFile.size
    } else if (payload.externalUrl) {
      const parsed = parseExternalVideoUrl(payload.externalUrl)
      videoUrl = payload.externalUrl.trim()
      autoThumb = parsed.autoThumbnailUrl || null
      onProgress?.(70)
    }

    let thumbnailUrl: string | null = autoThumb
    let thumbnailPath: string | null = null
    if (payload.thumbnailBlob) {
      const thumbKey = `thumb-${id}`
      await putBlob(thumbKey, payload.thumbnailBlob)
      thumbnailUrl = `idb://${thumbKey}`
      thumbnailPath = thumbKey
    }

    onProgress?.(100)

    const record: VideoRecord = {
      id,
      caseCode: payload.caseCode.trim().toUpperCase(),
      title: payload.title.trim(),
      description: payload.description.trim(),
      category: payload.category,
      classification: payload.classification,
      rpDate: payload.rpDate.trim(),
      location: payload.location.trim(),
      tags: payload.tags,
      sourceType: payload.sourceType,
      videoUrl,
      storagePath,
      thumbnailUrl,
      thumbnailPath,
      durationSeconds: Math.max(0, Math.round(payload.durationSeconds || 0)),
      fileSizeBytes,
      allowDownload: payload.allowDownload,
      showHudDefault: payload.showHudDefault,
      isPublished: payload.isPublished,
      isFeatured: payload.isFeatured,
      views: 0,
      createdAt: now,
      updatedAt: now,
    }

    const list = readRawVideos()
    // If new video is featured, unfeature previous ones
    const updatedList = record.isFeatured
      ? list.map((v) => ({ ...v, isFeatured: false }))
      : list
    writeRawVideos([record, ...updatedList])
    return hydrateVideo(record)
  },

  async updateVideo(
    id: string,
    updates: UpdateVideoPayload,
  ): Promise<VideoRecord> {
    const list = readRawVideos()
    const idx = list.findIndex((v) => v.id === id)
    if (idx === -1) {
      throw new Error('Enregistrement introuvable.')
    }

    const current = list[idx]
    let thumbnailUrl = current.thumbnailUrl
    let thumbnailPath = current.thumbnailPath

    if (updates.thumbnailBlob) {
      if (thumbnailPath) {
        await deleteBlob(thumbnailPath).catch(() => {})
      }
      const newKey = `thumb-${id}-${Date.now()}`
      await putBlob(newKey, updates.thumbnailBlob)
      thumbnailUrl = `idb://${newKey}`
      thumbnailPath = newKey
    }

    const { thumbnailBlob: _ignored, ...rest } = updates
    const next: VideoRecord = {
      ...current,
      ...rest,
      thumbnailUrl,
      thumbnailPath,
      updatedAt: new Date().toISOString(),
    }

    const nextList = list.map((v, i) => {
      if (i === idx) return next
      if (updates.isFeatured) return { ...v, isFeatured: false }
      return v
    })
    writeRawVideos(nextList)
    return hydrateVideo(next)
  },

  async deleteVideo(video: VideoRecord): Promise<void> {
    const list = readRawVideos()
    const target = list.find((v) => v.id === video.id)
    if (target?.storagePath) {
      await deleteBlob(target.storagePath).catch(() => {})
    }
    if (target?.thumbnailPath) {
      await deleteBlob(target.thumbnailPath).catch(() => {})
    }
    writeRawVideos(list.filter((v) => v.id !== video.id))
  },

  async recordView(id: string): Promise<void> {
    const list = readRawVideos()
    const next = list.map((v) =>
      v.id === id ? { ...v, views: v.views + 1 } : v,
    )
    writeRawVideos(next)
  },

  async resetDemoData(): Promise<void> {
    const seeded = makeSeedVideos()
    writeRawVideos(seeded)
  },
}
