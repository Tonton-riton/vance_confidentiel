export type VideoCategory =
  | 'BODYCAM'
  | 'SURVEILLANCE'
  | 'BRIEFING'
  | 'INTERROGATOIRE'
  | 'MISSION'
  | 'AUTRE'

export type ClassificationLevel =
  | 'PUBLIC'
  | 'CONFIDENTIEL'
  | 'SECRET'
  | 'TOP SECRET'

export type VideoSourceType = 'upload' | 'external' | 'demo'

export interface SiteProfile {
  id: string
  characterName: string
  agencyLabel: string
  dossierCode: string
  statusLabel: string
  clearanceLabel: string
  bio: string
  avatarUrl: string | null
  footerNotice: string
  updatedAt: string
}

export interface VideoRecord {
  id: string
  caseCode: string
  title: string
  description: string
  category: VideoCategory
  classification: ClassificationLevel
  rpDate: string
  location: string
  tags: string[]
  sourceType: VideoSourceType
  videoUrl: string
  storagePath: string | null
  thumbnailUrl: string | null
  thumbnailPath: string | null
  durationSeconds: number
  fileSizeBytes: number
  allowDownload: boolean
  showHudDefault: boolean
  isPublished: boolean
  isFeatured: boolean
  views: number
  createdAt: string
  updatedAt: string
  /** Demo mode only: visual preset for synthetic bodycam/CCTV feed */
  demoScene?: 'bodycam-docks' | 'cctv-garage' | 'briefing-ops'
}

export interface CreateVideoPayload {
  caseCode: string
  title: string
  description: string
  category: VideoCategory
  classification: ClassificationLevel
  rpDate: string
  location: string
  tags: string[]
  sourceType: 'upload' | 'external'
  videoFile?: File | null
  externalUrl?: string
  thumbnailBlob?: Blob | null
  thumbnailFileName?: string
  durationSeconds: number
  allowDownload: boolean
  showHudDefault: boolean
  isPublished: boolean
  isFeatured: boolean
}

export interface UpdateVideoPayload {
  caseCode?: string
  title?: string
  description?: string
  category?: VideoCategory
  classification?: ClassificationLevel
  rpDate?: string
  location?: string
  tags?: string[]
  allowDownload?: boolean
  showHudDefault?: boolean
  isPublished?: boolean
  isFeatured?: boolean
  thumbnailBlob?: Blob | null
}

export const VIDEO_CATEGORIES: VideoCategory[] = [
  'BODYCAM',
  'SURVEILLANCE',
  'BRIEFING',
  'INTERROGATOIRE',
  'MISSION',
  'AUTRE',
]

export const CLASSIFICATION_LEVELS: ClassificationLevel[] = [
  'PUBLIC',
  'CONFIDENTIEL',
  'SECRET',
  'TOP SECRET',
]

export const DEFAULT_SITE_PROFILE: SiteProfile = {
  id: 'main',
  characterName: 'VANCE',
  agencyLabel: "UNITÉ D'ARCHIVAGE CONFIDENTIEL",
  dossierCode: 'DOSSIER #VN-09',
  statusLabel: 'ACTIF // SUR LE TERRAIN',
  clearanceLabel: 'ACCÈS AUTORISÉ',
  bio: "Archive centrale regroupant les enregistrements bodycam, extraits de surveillance et rapports vidéo liés aux opérations de Vance. Accès direct réservé aux destinataires disposant de ce lien.",
  avatarUrl: null,
  footerNotice:
    'ARCHIVES CONFIDENTIELLES RP — CONSULTATION ENREGISTRÉE // DIFFUSION RESTREINTE',
  updatedAt: new Date().toISOString(),
}
