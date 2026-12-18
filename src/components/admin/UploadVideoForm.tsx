import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Upload,
  Link2,
  Film,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  Copy,
  ExternalLink,
  Sliders,
  X,
} from 'lucide-react'
import { archiveService } from '../../lib/archiveService'
import {
  formatDuration,
  formatFileSize,
  generateNextCaseCode,
  parseExternalVideoUrl,
} from '../../lib/formatters'
import { MAX_DIRECT_UPLOAD_BYTES, isCloudinaryConfigured, isCloudConfigured } from '../../lib/supabase'
import { copyToClipboard, extractVideoMetadata } from '../../lib/videoUtils'
import { useToast } from '../../context/ToastContext'
import {
  CLASSIFICATION_LEVELS,
  VIDEO_CATEGORIES,
  type ClassificationLevel,
  type VideoCategory,
  type VideoRecord,
} from '../../types/archive'

interface UploadVideoFormProps {
  existingVideos: VideoRecord[]
  characterName: string
  onCreated: (video: VideoRecord) => void
}

export function UploadVideoForm({
  existingVideos,
  characterName,
  onCreated,
}: UploadVideoFormProps) {
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const thumbInputRef = useRef<HTMLInputElement>(null)

  const suggestedCode = useMemo(
    () =>
      generateNextCaseCode(
        existingVideos,
        characterName.slice(0, 3) || 'VNC',
      ),
    [existingVideos, characterName],
  )

  const [sourceType, setSourceType] = useState<'upload' | 'external'>('upload')
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [externalUrl, setExternalUrl] = useState('')

  const [durationSeconds, setDurationSeconds] = useState(0)
  const [frameSeek, setFrameSeek] = useState(1)
  const [thumbnailBlob, setThumbnailBlob] = useState<Blob | null>(null)
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null)
  const [customThumbUsed, setCustomThumbUsed] = useState(false)

  // Metadata fields
  const [caseCode, setCaseCode] = useState(suggestedCode)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<VideoCategory>('BODYCAM')
  const [classification, setClassification] =
    useState<ClassificationLevel>('CONFIDENTIEL')
  const [rpDate, setRpDate] = useState(() => {
    const d = new Date()
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const yyyy = d.getFullYear()
    const hh = String(d.getHours()).padStart(2, '0')
    const min = String(d.getMinutes()).padStart(2, '0')
    return `${dd}/${mm}/${yyyy} — ${hh}:${min}`
  })
  const [location, setLocation] = useState('')
  const [tagsRaw, setTagsRaw] = useState('')
  const [allowDownload, setAllowDownload] = useState(false)
  const [showHudDefault, setShowHudDefault] = useState(true)
  const [isPublished, setIsPublished] = useState(true)
  const [isFeatured, setIsFeatured] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [lastCreated, setLastCreated] = useState<VideoRecord | null>(null)

  useEffect(() => {
    setCaseCode(suggestedCode)
  }, [suggestedCode])

  const parsedExternal = useMemo(
    () => (externalUrl ? parseExternalVideoUrl(externalUrl) : null),
    [externalUrl],
  )

  const limitMo = Math.round(MAX_DIRECT_UPLOAD_BYTES / (1024 * 1024))

  const handleSelectVideoFile = async (file: File) => {
    setError(null)
    if (!file.type.startsWith('video/')) {
      setError('Veuillez sélectionner un fichier vidéo valide (.mp4, .webm, .mov).')
      return
    }
    if (file.size > MAX_DIRECT_UPLOAD_BYTES) {
      setError(
        `Ce fichier pèse ${formatFileSize(file.size)}, ce qui dépasse la limite actuelle de ${limitMo} Mo. Utilisez l’onglet "Lien externe" (YouTube non répertorié / Streamable) ou compressez la vidéo.`,
      )
      return
    }

    setVideoFile(file)
    setCustomThumbUsed(false)

    // Pre-fill title from filename if empty
    if (!title.trim()) {
      const cleanName = file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim()
      setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1))
    }

    const meta = await extractVideoMetadata(file)
    setDurationSeconds(meta.durationSeconds)
    setFrameSeek(
      meta.durationSeconds > 2
        ? Math.round(Math.min(meta.durationSeconds * 0.15, 4))
        : 0,
    )
    if (meta.thumbnailBlob && meta.thumbnailPreviewUrl) {
      setThumbnailBlob(meta.thumbnailBlob)
      setThumbnailPreview(meta.thumbnailPreviewUrl)
    }
  }

  const handleRecaptureFrame = async (seconds: number) => {
    setFrameSeek(seconds)
    if (!videoFile) return
    const meta = await extractVideoMetadata(videoFile, seconds)
    if (meta.thumbnailBlob && meta.thumbnailPreviewUrl) {
      setThumbnailBlob(meta.thumbnailBlob)
      setThumbnailPreview(meta.thumbnailPreviewUrl)
      setCustomThumbUsed(false)
    }
  }

  const handleSelectCustomThumb = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Veuillez choisir une image (.jpg, .png, .webp).', 'error')
      return
    }
    setThumbnailBlob(file)
    setThumbnailPreview(URL.createObjectURL(file))
    setCustomThumbUsed(true)
  }

  const resetForm = () => {
    setVideoFile(null)
    setExternalUrl('')
    setTitle('')
    setDescription('')
    setLocation('')
    setTagsRaw('')
    setDurationSeconds(0)
    setThumbnailBlob(null)
    setThumbnailPreview(null)
    setCustomThumbUsed(false)
    setIsFeatured(false)
    setProgress(0)
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Veuillez indiquer un titre pour cet enregistrement.')
      return
    }
    if (!caseCode.trim()) {
      setError('Veuillez indiquer un code de dossier (ex: VNC-004).')
      return
    }
    if (sourceType === 'upload' && !videoFile) {
      setError('Veuillez sélectionner ou déposer un fichier vidéo.')
      return
    }
    if (sourceType === 'external' && !externalUrl.trim()) {
      setError('Veuillez coller le lien de la vidéo externe.')
      return
    }

    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean)

    setSubmitting(true)
    setProgress(5)
    try {
      const created = await archiveService.createVideo(
        {
          caseCode,
          title,
          description,
          category,
          classification,
          rpDate,
          location,
          tags,
          sourceType,
          videoFile,
          externalUrl,
          thumbnailBlob,
          durationSeconds,
          allowDownload,
          showHudDefault,
          isPublished,
          isFeatured,
        },
        (pct) => setProgress(pct),
      )

      setLastCreated(created)
      onCreated(created)
      showToast(`Dossier ${created.caseCode} archivé avec succès !`)
      resetForm()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue pendant l'envoi.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleCopyCreatedLink = async () => {
    if (!lastCreated) return
    const url = `${window.location.origin}/dossier/${encodeURIComponent(lastCreated.caseCode)}`
    const ok = await copyToClipboard(url)
    if (ok) showToast('Lien direct de la vidéo copié !')
  }

  return (
    <div className="space-y-6">
      {/* Instant Share Banner after successful upload */}
      {lastCreated && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-emerald-100">
                {lastCreated.caseCode} — « {lastCreated.title} » est prêt !
              </p>
              <p className="mt-0.5 font-mono text-xs text-emerald-300/85">
                Partagez le lien direct à votre destinataire RP pour qu&apos;il regarde la vidéo immédiatement.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCreatedLink}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 font-mono text-xs font-bold text-black transition hover:bg-emerald-400"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copier le lien</span>
            </button>
            <Link
              to={`/dossier/${encodeURIComponent(lastCreated.caseCode)}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-black/30 px-3 py-2 font-mono text-xs text-emerald-200 transition hover:bg-black/50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Ouvrir</span>
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Video Source & Thumbnail Preview */}
        <div className="space-y-5 lg:col-span-5">
          {/* Source Selector Tabs */}
          <div className="grid grid-cols-2 rounded-lg border border-white/10 bg-[#0A0C12] p-1">
            <button
              type="button"
              onClick={() => {
                setSourceType('upload')
                setError(null)
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-md py-2 font-mono text-xs font-semibold transition ${
                sourceType === 'upload'
                  ? 'bg-[#E5A93C] text-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Fichier direct</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSourceType('external')
                setError(null)
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-md py-2 font-mono text-xs font-semibold transition ${
                sourceType === 'external'
                  ? 'bg-[#E5A93C] text-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Lien externe</span>
            </button>
          </div>

          {/* Direct File Dropzone */}
          {sourceType === 'upload' ? (
            <div className="space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  const dropped = e.dataTransfer.files?.[0]
                  if (dropped) handleSelectVideoFile(dropped)
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
                  isDragging
                    ? 'border-[#E5A93C] bg-[#E5A93C]/12'
                    : videoFile
                      ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                      : 'border-white/15 bg-[#0A0C12]/80 hover:border-[#E5A93C]/50 hover:bg-white/[0.02]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/ogg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleSelectVideoFile(f)
                  }}
                />

                {videoFile ? (
                  <div className="space-y-2">
                    <Film className="mx-auto h-8 w-8 text-emerald-400" />
                    <p className="truncate font-mono text-xs font-semibold text-white">
                      {videoFile.name}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-300">
                      {formatFileSize(videoFile.size)}
                      {durationSeconds > 0
                        ? ` · Durée : ${formatDuration(durationSeconds)}`
                        : ''}
                    </p>
                    <span className="inline-block font-mono text-[10px] text-slate-400 underline">
                      Cliquer pour changer de vidéo
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="mx-auto h-8 w-8 text-[#E5A93C]" />
                    <p className="text-sm font-medium text-white">
                      Glissez-déposez votre vidéo ici
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">
                      MP4, WEBM ou MOV · Max {limitMo} Mo{' '}
                      {isCloudConfigured
                        ? isCloudinaryConfigured
                          ? '(Cloudinary)'
                          : '(Supabase gratuit)'
                        : '(Aperçu local)'}
                    </p>
                  </div>
                )}
              </div>

              {isCloudConfigured && !isCloudinaryConfigured && (
                <p className="font-mono text-[10px] leading-relaxed text-slate-400">
                  Astuce : pour des vidéos de plus de 50 Mo (ex. longues scènes RP), passez par l&apos;onglet{' '}
                  <strong className="text-slate-200">Lien externe</strong> (YouTube non répertorié / Streamable) ou activez Cloudinary gratuit (100 Mo).
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#0A0C12]/80 p-4">
              <label
                htmlFor="external-url"
                className="block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                URL de la vidéo (taille illimitée)
              </label>
              <input
                id="external-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://youtu.be/... ou https://streamable.com/... ou lien .mp4"
                className="w-full rounded-lg border border-white/12 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
              />
              {parsedExternal && externalUrl.trim() && (
                <div className="flex items-center justify-between rounded border border-white/8 bg-white/[0.03] px-3 py-2 font-mono text-[11px]">
                  <span className="text-slate-400">Source détectée :</span>
                  <span className="font-semibold text-[#F5C056]">
                    {parsedExternal.provider}
                  </span>
                </div>
              )}
              <p className="text-[11px] leading-relaxed text-slate-400">
                Compatible avec <strong>YouTube (non répertorié)</strong>,{' '}
                <strong>Streamable</strong>, <strong>Vimeo</strong>,{' '}
                <strong>Medal</strong>, <strong>Google Drive</strong> ou tout lien direct <code>.mp4/.webm</code>.
              </p>
            </div>
          )}

          {/* Thumbnail Preview & Frame Picker */}
          <div className="rounded-xl border border-white/10 bg-[#0A0C12]/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-slate-300 uppercase">
                <ImageIcon className="h-3.5 w-3.5 text-[#E5A93C]" />
                Miniature
              </span>
              <div className="flex items-center gap-2">
                {thumbnailPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnailBlob(null)
                      setThumbnailPreview(null)
                      setCustomThumbUsed(false)
                    }}
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 hover:text-red-400"
                  >
                    <X className="h-3 w-3" />
                    Effacer
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => thumbInputRef.current?.click()}
                  className="rounded border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-slate-200 transition hover:border-[#E5A93C]/50 hover:text-[#F5C056]"
                >
                  Importer une image
                </button>
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const img = e.target.files?.[0]
                    if (img) handleSelectCustomThumb(img)
                  }}
                />
              </div>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-black">
              {thumbnailPreview || parsedExternal?.autoThumbnailUrl ? (
                <img
                  src={thumbnailPreview || parsedExternal?.autoThumbnailUrl}
                  alt="Aperçu miniature"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                  <ImageIcon className="mb-1.5 h-6 w-6 opacity-50" />
                  <span className="font-mono text-[10px]">
                    Capture automatique dès le dépôt d&apos;une vidéo
                  </span>
                </div>
              )}
            </div>

            {videoFile && durationSeconds > 1 && !customThumbUsed && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Sliders className="h-3 w-3 text-[#E5A93C]" />
                    Choisir l&apos;instant de la miniature
                  </span>
                  <span className="text-[#F5C056]">
                    {formatDuration(frameSeek)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, durationSeconds - 1)}
                  step={1}
                  value={frameSeek}
                  onChange={(e) => handleRecaptureFrame(Number(e.target.value))}
                  className="tactical-range w-full"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Column: RP Dossier Metadata Form */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#0A0C12]/80 p-5 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="case-code"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                Code dossier *
              </label>
              <input
                id="case-code"
                type="text"
                required
                value={caseCode}
                onChange={(e) => setCaseCode(e.target.value.toUpperCase())}
                placeholder="VNC-004"
                className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 font-mono text-sm text-[#F5C056] uppercase focus:border-[#E5A93C] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="video-title"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                Titre de l&apos;enregistrement *
              </label>
              <input
                id="video-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Poursuite sur la Route 68 — Bodycam"
                className="w-full rounded-lg border border-white/12 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="video-category"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                Catégorie
              </label>
              <select
                id="video-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as VideoCategory)}
                className="w-full rounded-lg border border-white/12 bg-black/70 px-3 py-2 font-mono text-xs text-white focus:border-[#E5A93C] focus:outline-none"
              >
                {VIDEO_CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-[#0D1017]">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="video-class"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                Niveau de classification
              </label>
              <select
                id="video-class"
                value={classification}
                onChange={(e) =>
                  setClassification(e.target.value as ClassificationLevel)
                }
                className="w-full rounded-lg border border-white/12 bg-black/70 px-3 py-2 font-mono text-xs text-white focus:border-[#E5A93C] focus:outline-none"
              >
                {CLASSIFICATION_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl} className="bg-[#0D1017]">
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rp-date"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                Date & Heure RP
              </label>
              <input
                id="rp-date"
                type="text"
                value={rpDate}
                onChange={(e) => setRpDate(e.target.value)}
                placeholder="18/12/2026 — 23:45"
                className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="rp-location"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                Lieu / Secteur RP
              </label>
              <input
                id="rp-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="LOS SANTOS · DOCKS SUD"
                className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="video-desc"
              className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
            >
              Rapport / Notes RP (visible sous la vidéo)
            </label>
            <textarea
              id="video-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez le contexte de la scène RP, les suspects ou les éléments importants à remarquer..."
              className="w-full rounded-lg border border-white/12 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="video-tags"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                Mots-clés (séparés par des virgules)
              </label>
              <input
                id="video-tags"
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="bodycam, preuve, nuit"
                className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
              />
            </div>

            {sourceType === 'external' && (
              <div>
                <label
                  htmlFor="ext-duration"
                  className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
                >
                  Durée estimée (secondes, optionnel)
                </label>
                <input
                  id="ext-duration"
                  type="number"
                  min={0}
                  value={durationSeconds || ''}
                  onChange={(e) => setDurationSeconds(Number(e.target.value) || 0)}
                  placeholder="Ex: 185"
                  className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Toggles Grid */}
          <div className="grid gap-2.5 border-t border-white/8 pt-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/8 bg-black/30 px-3 py-2.5 text-xs text-slate-200 hover:border-white/20">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-[#E5A93C]"
              />
              <span>Publier immédiatement (visible aux visiteurs)</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/8 bg-black/30 px-3 py-2.5 text-xs text-slate-200 hover:border-white/20">
              <input
                type="checkbox"
                checked={showHudDefault}
                onChange={(e) => setShowHudDefault(e.target.checked)}
                className="h-4 w-4 accent-[#E5A93C]"
              />
              <span>Activer le HUD Bodycam par défaut</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/8 bg-black/30 px-3 py-2.5 text-xs text-slate-200 hover:border-white/20">
              <input
                type="checkbox"
                checked={allowDownload}
                onChange={(e) => setAllowDownload(e.target.checked)}
                className="h-4 w-4 accent-[#E5A93C]"
              />
              <span>Autoriser le téléchargement vidéo</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/8 bg-black/30 px-3 py-2.5 text-xs text-slate-200 hover:border-white/20">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#E5A93C]"
              />
              <span>Épingler en vedette sur l&apos;accueil</span>
            </label>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Upload Progress Bar */}
          {submitting && (
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-[11px] text-[#F5C056]">
                <span>TRANSFERT SÉCURISÉ EN COURS...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#E5A93C] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#E5A93C] py-3 font-mono text-xs font-bold tracking-widest text-black uppercase transition hover:bg-[#F5C056] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <Upload className="h-4 w-4" />
            <span>
              {submitting
                ? `Archivage en cours (${progress}%)...`
                : 'Archiver et publier la vidéo'}
            </span>
          </button>
        </div>
      </form>
    </div>
  )
}
