import {
  DEFAULT_SITE_PROFILE,
  type ClassificationLevel,
  type CreateVideoPayload,
  type SiteProfile,
  type UpdateVideoPayload,
  type VideoCategory,
  type VideoRecord,
} from '../types/archive'
import { parseExternalVideoUrl, slugifyFilename } from './formatters'
import { localStore } from './localStore'
import {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_UPLOAD_PRESET,
  MAX_DIRECT_UPLOAD_BYTES,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  isCloudConfigured,
  isCloudinaryConfigured,
  supabase,
} from './supabase'

interface DbProfileRow {
  id: string
  character_name: string
  agency_label: string
  dossier_code: string
  status_label: string
  clearance_label: string
  bio: string
  avatar_url: string | null
  footer_notice: string
  updated_at: string
}

interface DbVideoRow {
  id: string
  case_code: string
  title: string
  description: string
  category: string
  classification: string
  rp_date: string
  location: string
  tags: string[] | null
  source_type: 'upload' | 'external'
  video_url: string
  storage_path: string | null
  thumbnail_url: string | null
  thumbnail_path: string | null
  duration_seconds: number
  file_size_bytes: number
  allow_download: boolean
  show_hud_default: boolean
  is_published: boolean
  is_featured: boolean
  views: number
  created_at: string
  updated_at: string
}

function mapProfile(row: DbProfileRow): SiteProfile {
  return {
    id: row.id,
    characterName: row.character_name,
    agencyLabel: row.agency_label,
    dossierCode: row.dossier_code,
    statusLabel: row.status_label,
    clearanceLabel: row.clearance_label,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    footerNotice: row.footer_notice,
    updatedAt: row.updated_at,
  }
}

function mapVideo(row: DbVideoRow): VideoRecord {
  return {
    id: row.id,
    caseCode: row.case_code,
    title: row.title,
    description: row.description,
    category: row.category as VideoCategory,
    classification: row.classification as ClassificationLevel,
    rpDate: row.rp_date,
    location: row.location,
    tags: row.tags || [],
    sourceType: row.source_type,
    videoUrl: row.video_url,
    storagePath: row.storage_path,
    thumbnailUrl: row.thumbnail_url,
    thumbnailPath: row.thumbnail_path,
    durationSeconds: Number(row.duration_seconds || 0),
    fileSizeBytes: Number(row.file_size_bytes || 0),
    allowDownload: Boolean(row.allow_download),
    showHudDefault: Boolean(row.show_hud_default),
    isPublished: Boolean(row.is_published),
    isFeatured: Boolean(row.is_featured),
    views: Number(row.views || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function uploadToCloudinaryWithProgress(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)
    formData.append('folder', 'vance-archives')

    const xhr = new XMLHttpRequest()
    xhr.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/video/upload`,
    )

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.min(92, Math.round((e.loaded / e.total) * 92)))
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { secure_url?: string }
          if (data.secure_url) {
            resolve({ url: data.secure_url })
            return
          }
        } catch {
          // fall through
        }
      }
      reject(
        new Error(
          `Échec de l'envoi vers Cloudinary (${xhr.status}). Vérifiez votre Upload Preset unsigned.`,
        ),
      )
    }

    xhr.onerror = () =>
      reject(new Error('Erreur réseau lors du transfert vers Cloudinary.'))
    xhr.send(formData)
  })
}

async function uploadToSupabaseBucketWithProgress(
  bucket: 'videos' | 'thumbnails',
  path: string,
  file: Blob,
  contentType: string,
  onProgress?: (pct: number) => void,
): Promise<string> {
  if (!supabase) throw new Error('Supabase non configuré.')
  const { data: sessionData } = await supabase.auth.getSession()
  const token = sessionData.session?.access_token
  if (!token) {
    throw new Error('Session administrateur expirée. Reconnectez-vous.')
  }

  const encodedPath = path
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${bucket}/${encodedPath}`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY)
    xhr.setRequestHeader('x-upsert', 'true')
    if (contentType) {
      xhr.setRequestHeader('Content-Type', contentType)
    }

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.min(90, Math.round((e.loaded / e.total) * 90)))
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }
      let msg = `Échec de l'upload (${xhr.status}).`
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          message?: string
          error?: string
        }
        if (parsed.message) msg = parsed.message
      } catch {
        // ignore
      }
      if (xhr.status === 413 || msg.toLowerCase().includes('payload too large')) {
        msg =
          'Fichier trop volumineux pour la limite gratuite Supabase (50 Mo max). Compressez la vidéo, utilisez l’onglet "Lien externe" (YouTube non répertorié / Streamable) ou activez Cloudinary gratuit (100 Mo).'
      }
      reject(new Error(msg))
    }

    xhr.onerror = () =>
      reject(new Error('Erreur réseau pendant le transfert vers Supabase Storage.'))

    xhr.send(file)
  })

  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const archiveService = {
  async fetchProfile(): Promise<SiteProfile> {
    if (!isCloudConfigured || !supabase) {
      return localStore.fetchProfile()
    }
    const { data, error } = await supabase
      .from('site_profile')
      .select('*')
      .eq('id', 'main')
      .maybeSingle()

    if (error || !data) {
      return DEFAULT_SITE_PROFILE
    }
    return mapProfile(data as DbProfileRow)
  },

  async updateProfile(
    updates: Partial<SiteProfile>,
    avatarFile?: File | null,
  ): Promise<SiteProfile> {
    if (!isCloudConfigured || !supabase) {
      return localStore.updateProfile(updates, avatarFile)
    }

    let avatarUrl = updates.avatarUrl
    if (avatarFile) {
      const ext = avatarFile.name.split('.').pop() || 'png'
      const path = `profile/avatar-${Date.now()}.${slugifyFilename(ext)}`
      avatarUrl = await uploadToSupabaseBucketWithProgress(
        'thumbnails',
        path,
        avatarFile,
        avatarFile.type || 'image/png',
      )
    }

    const dbPayload: Record<string, unknown> = { id: 'main' }
    if (updates.characterName !== undefined)
      dbPayload.character_name = updates.characterName
    if (updates.agencyLabel !== undefined)
      dbPayload.agency_label = updates.agencyLabel
    if (updates.dossierCode !== undefined)
      dbPayload.dossier_code = updates.dossierCode
    if (updates.statusLabel !== undefined)
      dbPayload.status_label = updates.statusLabel
    if (updates.clearanceLabel !== undefined)
      dbPayload.clearance_label = updates.clearanceLabel
    if (updates.bio !== undefined) dbPayload.bio = updates.bio
    if (avatarUrl !== undefined) dbPayload.avatar_url = avatarUrl
    if (updates.footerNotice !== undefined)
      dbPayload.footer_notice = updates.footerNotice

    const { data, error } = await supabase
      .from('site_profile')
      .upsert(dbPayload)
      .select()
      .single()

    if (error) {
      throw new Error(error.message)
    }
    return mapProfile(data as DbProfileRow)
  },

  async fetchVideos(includeDrafts = false): Promise<VideoRecord[]> {
    if (!isCloudConfigured || !supabase) {
      return localStore.fetchVideos(includeDrafts)
    }
    let query = supabase
      .from('videos')
      .select('*')
      .order('created_at', { ascending: false })

    if (!includeDrafts) {
      query = query.eq('is_published', true)
    }

    const { data, error } = await query
    if (error) {
      throw new Error(error.message)
    }
    return ((data as DbVideoRow[]) || []).map(mapVideo)
  },

  async fetchVideoByIdOrCode(
    idOrCode: string,
    includeDrafts = false,
  ): Promise<VideoRecord | null> {
    if (!isCloudConfigured || !supabase) {
      return localStore.fetchVideoByIdOrCode(idOrCode, includeDrafts)
    }

    let query = supabase.from('videos').select('*')
    if (UUID_REGEX.test(idOrCode)) {
      query = query.eq('id', idOrCode)
    } else {
      query = query.ilike('case_code', idOrCode)
    }
    if (!includeDrafts) {
      query = query.eq('is_published', true)
    }

    const { data, error } = await query.maybeSingle()
    if (error || !data) return null
    return mapVideo(data as DbVideoRow)
  },

  async createVideo(
    payload: CreateVideoPayload,
    onProgress?: (pct: number) => void,
  ): Promise<VideoRecord> {
    if (payload.sourceType === 'upload' && payload.videoFile) {
      if (payload.videoFile.size > MAX_DIRECT_UPLOAD_BYTES) {
        const limitMo = Math.round(MAX_DIRECT_UPLOAD_BYTES / (1024 * 1024))
        throw new Error(
          `Ce fichier dépasse la limite de ${limitMo} Mo. Compressez la vidéo ou utilisez l’onglet "Lien externe" (YouTube non répertorié, Streamable, etc.).`,
        )
      }
    }

    if (!isCloudConfigured || !supabase) {
      return localStore.createVideo(payload, onProgress)
    }

    let videoUrl = ''
    let storagePath: string | null = null
    let fileSizeBytes = 0
    let autoThumb: string | null = null

    if (payload.sourceType === 'upload' && payload.videoFile) {
      fileSizeBytes = payload.videoFile.size
      if (isCloudinaryConfigured) {
        const uploaded = await uploadToCloudinaryWithProgress(
          payload.videoFile,
          onProgress,
        )
        videoUrl = uploaded.url
      } else {
        const safeName = slugifyFilename(payload.videoFile.name || 'video.mp4')
        storagePath = `clips/${Date.now()}-${safeName}`
        videoUrl = await uploadToSupabaseBucketWithProgress(
          'videos',
          storagePath,
          payload.videoFile,
          payload.videoFile.type || 'video/mp4',
          onProgress,
        )
      }
    } else if (payload.externalUrl) {
      const parsed = parseExternalVideoUrl(payload.externalUrl)
      videoUrl = payload.externalUrl.trim()
      autoThumb = parsed.autoThumbnailUrl || null
      onProgress?.(65)
    } else {
      throw new Error('Veuillez sélectionner une vidéo ou coller un lien.')
    }

    let thumbnailUrl: string | null = autoThumb
    let thumbnailPath: string | null = null

    if (payload.thumbnailBlob) {
      const ext =
        payload.thumbnailBlob.type === 'image/png'
          ? 'png'
          : payload.thumbnailBlob.type === 'image/webp'
            ? 'webp'
            : 'jpg'
      thumbnailPath = `thumbs/${Date.now()}-${slugifyFilename(payload.caseCode)}.${ext}`
      thumbnailUrl = await uploadToSupabaseBucketWithProgress(
        'thumbnails',
        thumbnailPath,
        payload.thumbnailBlob,
        payload.thumbnailBlob.type || 'image/jpeg',
      )
    }

    onProgress?.(96)

    if (payload.isFeatured) {
      await supabase
        .from('videos')
        .update({ is_featured: false })
        .eq('is_featured', true)
    }

    const { data, error } = await supabase
      .from('videos')
      .insert({
        case_code: payload.caseCode.trim().toUpperCase(),
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category,
        classification: payload.classification,
        rp_date: payload.rpDate.trim(),
        location: payload.location.trim(),
        tags: payload.tags,
        source_type: payload.sourceType,
        video_url: videoUrl,
        storage_path: storagePath,
        thumbnail_url: thumbnailUrl,
        thumbnail_path: thumbnailPath,
        duration_seconds: Math.max(0, Math.round(payload.durationSeconds || 0)),
        file_size_bytes: fileSizeBytes,
        allow_download: payload.allowDownload,
        show_hud_default: payload.showHudDefault,
        is_published: payload.isPublished,
        is_featured: payload.isFeatured,
      })
      .select()
      .single()

    if (error) {
      throw new Error(error.message)
    }

    onProgress?.(100)
    return mapVideo(data as DbVideoRow)
  },

  async updateVideo(
    id: string,
    updates: UpdateVideoPayload,
    existingThumbPath?: string | null,
  ): Promise<VideoRecord> {
    if (!isCloudConfigured || !supabase) {
      return localStore.updateVideo(id, updates)
    }

    const dbPayload: Record<string, unknown> = {}
    if (updates.caseCode !== undefined)
      dbPayload.case_code = updates.caseCode.trim().toUpperCase()
    if (updates.title !== undefined) dbPayload.title = updates.title.trim()
    if (updates.description !== undefined)
      dbPayload.description = updates.description.trim()
    if (updates.category !== undefined) dbPayload.category = updates.category
    if (updates.classification !== undefined)
      dbPayload.classification = updates.classification
    if (updates.rpDate !== undefined) dbPayload.rp_date = updates.rpDate.trim()
    if (updates.location !== undefined)
      dbPayload.location = updates.location.trim()
    if (updates.tags !== undefined) dbPayload.tags = updates.tags
    if (updates.allowDownload !== undefined)
      dbPayload.allow_download = updates.allowDownload
    if (updates.showHudDefault !== undefined)
      dbPayload.show_hud_default = updates.showHudDefault
    if (updates.isPublished !== undefined)
      dbPayload.is_published = updates.isPublished
    if (updates.isFeatured !== undefined)
      dbPayload.is_featured = updates.isFeatured

    if (updates.thumbnailBlob) {
      const ext = updates.thumbnailBlob.type === 'image/png' ? 'png' : 'jpg'
      const newPath = `thumbs/${Date.now()}-${id.slice(0, 8)}.${ext}`
      const publicUrl = await uploadToSupabaseBucketWithProgress(
        'thumbnails',
        newPath,
        updates.thumbnailBlob,
        updates.thumbnailBlob.type || 'image/jpeg',
      )
      dbPayload.thumbnail_url = publicUrl
      dbPayload.thumbnail_path = newPath
      if (existingThumbPath) {
        await supabase.storage
          .from('thumbnails')
          .remove([existingThumbPath])
          .catch(() => {})
      }
    }

    if (updates.isFeatured) {
      await supabase
        .from('videos')
        .update({ is_featured: false })
        .eq('is_featured', true)
        .neq('id', id)
    }

    const { data, error } = await supabase
      .from('videos')
      .update(dbPayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      throw new Error(error.message)
    }
    return mapVideo(data as DbVideoRow)
  },

  async deleteVideo(video: VideoRecord): Promise<void> {
    if (!isCloudConfigured || !supabase) {
      return localStore.deleteVideo(video)
    }

    const { error } = await supabase.from('videos').delete().eq('id', video.id)
    if (error) {
      throw new Error(error.message)
    }

    if (video.storagePath) {
      await supabase.storage
        .from('videos')
        .remove([video.storagePath])
        .catch(() => {})
    }
    if (video.thumbnailPath) {
      await supabase.storage
        .from('thumbnails')
        .remove([video.thumbnailPath])
        .catch(() => {})
    }
  },

  async recordVideoView(videoId: string): Promise<void> {
    const dedupeKey = `vance_viewed_${videoId}`
    try {
      if (sessionStorage.getItem(dedupeKey)) return
      sessionStorage.setItem(dedupeKey, '1')
    } catch {
      // ignore storage errors
    }

    if (!isCloudConfigured || !supabase) {
      await localStore.recordView(videoId)
      return
    }

    await supabase.rpc('increment_video_views', {
      target_video_id: videoId,
    })
  },
}
