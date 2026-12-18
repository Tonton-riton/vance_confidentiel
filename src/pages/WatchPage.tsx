import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Share2,
  Calendar,
  MapPin,
  Eye,
  Clock,
  HardDrive,
  Tag,
  Play,
  FileText,
  Edit3,
  AlertTriangle,
} from 'lucide-react'
import { archiveService } from '../lib/archiveService'
import {
  formatDuration,
  formatFileSize,
  formatShortDate,
  getClassificationStyles,
} from '../lib/formatters'
import { copyToClipboard } from '../lib/videoUtils'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { SiteProfile, VideoRecord } from '../types/archive'
import { TacticalVideoPlayer } from '../components/TacticalVideoPlayer'
import { DemoThumbArt } from '../components/DemoThumbArt'

interface WatchPageProps {
  profile: SiteProfile
}

export function WatchPage({ profile }: WatchPageProps) {
  const { id } = useParams<{ id: string }>()
  const { isAdmin } = useAuth()
  const { showToast } = useToast()

  const [video, setVideo] = useState<VideoRecord | null>(null)
  const [relatedVideos, setRelatedVideos] = useState<VideoRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    let active = true
    setLoading(true)

    Promise.all([
      archiveService.fetchVideoByIdOrCode(decodeURIComponent(id), isAdmin),
      archiveService.fetchVideos(false),
    ])
      .then(([found, all]) => {
        if (!active) return
        setVideo(found)
        setRelatedVideos(all.filter((v) => v.id !== found?.id))
        if (found && found.isPublished) {
          archiveService.recordVideoView(found.id).catch(() => {})
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, isAdmin])

  const handleCopyVideoLink = async () => {
    if (!video) return
    const url = `${window.location.origin}/dossier/${encodeURIComponent(video.caseCode)}`
    const ok = await copyToClipboard(url)
    if (ok) {
      showToast(`Lien direct de ${video.caseCode} copié dans le presse-papiers !`)
    } else {
      showToast('Impossible de copier automatiquement.', 'error')
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4 h-5 w-40 animate-pulse rounded bg-white/10" />
        <div className="aspect-video w-full animate-pulse rounded-xl bg-white/[0.05]" />
      </main>
    )
  }

  if (!video) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <AlertTriangle className="mb-4 h-12 w-12 text-[#E5A93C]" />
        <h1 className="font-display text-3xl font-bold tracking-wider text-white uppercase">
          Dossier introuvable ou classifié
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Cet enregistrement n&apos;existe pas, a été supprimé ou n&apos;est pas encore publié.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2.5 font-mono text-xs font-bold text-black uppercase transition hover:bg-[#F5C056]"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux archives
        </Link>
      </main>
    )
  }

  const clsStyle = getClassificationStyles(video.classification)

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Breadcrumb Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-mono text-xs text-slate-400 transition hover:text-[#F5C056]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>RETOUR AUX ARCHIVES</span>
        </Link>

        <div className="flex items-center gap-2">
          {!video.isPublished && (
            <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-300 uppercase">
              BROUILLON (VISIBLE ADMIN UNIQUEMENT)
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase ${clsStyle.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${clsStyle.dot}`} />
            {video.classification}
          </span>
        </div>
      </div>

      {/* Main Cinema Video Player */}
      <TacticalVideoPlayer key={video.id} video={video} profile={profile} />

      {/* Content & Related Sidebar Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Title, Share, Incident Report & Technical Metadata */}
        <div className="space-y-6 lg:col-span-8">
          {/* Title & Share Header */}
          <div className="rounded-xl border border-white/10 bg-[#0E1118]/90 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="font-bold tracking-wider text-[#E5A93C]">
                    {video.caseCode}
                  </span>
                  <span className="text-slate-600">//</span>
                  <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300 uppercase">
                    {video.category}
                  </span>
                </div>
                <h1 className="font-display text-2xl leading-tight font-extrabold tracking-wide text-white uppercase sm:text-3xl">
                  {video.title}
                </h1>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyVideoLink}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2 font-mono text-xs font-bold text-black uppercase transition hover:bg-[#F5C056]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Partager le lien</span>
                </button>
                {isAdmin && (
                  <Link
                    to={`/admin?edit=${video.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 font-mono text-xs text-slate-200 transition hover:border-[#E5A93C]/50 hover:text-[#F5C056]"
                    title="Modifier ce dossier"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Éditer</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Key Quick Telemetry */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/8 pt-4 font-mono text-xs text-slate-300">
              {video.rpDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#E5A93C]" />
                  {video.rpDate}
                </span>
              )}
              {video.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#E5A93C]" />
                  {video.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Eye className="h-3.5 w-3.5" />
                {video.views} consultation{video.views > 1 ? 's' : ''}
              </span>
              {video.durationSeconds > 0 && (
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDuration(video.durationSeconds)}
                </span>
              )}
              {video.fileSizeBytes > 0 && (
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <HardDrive className="h-3.5 w-3.5" />
                  {formatFileSize(video.fileSizeBytes)}
                </span>
              )}
            </div>
          </div>

          {/* Incident Report / Notes */}
          <div className="rounded-xl border border-white/10 bg-[#0E1118]/90 p-5">
            <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold tracking-widest text-[#E5A93C] uppercase">
              <FileText className="h-4 w-4" />
              <span>Rapport d&apos;incident & Notes de dossier</span>
            </div>

            {video.description ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
                {video.description}
              </p>
            ) : (
              <p className="font-mono text-xs text-slate-500 italic">
                Aucune note rédigée pour cet enregistrement.
              </p>
            )}

            {video.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/8 pt-4">
                <Tag className="h-3.5 w-3.5 text-slate-500" />
                {video.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-white/10 bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-slate-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/8 pt-4 font-mono text-[11px] sm:grid-cols-3">
              <div>
                <span className="block text-[10px] text-slate-500 uppercase">
                  Archivé le
                </span>
                <span className="text-slate-200">
                  {formatShortDate(video.createdAt)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 uppercase">
                  Type de source
                </span>
                <span className="text-slate-200 uppercase">
                  {video.sourceType === 'upload'
                    ? 'Fichier hébergé'
                    : video.sourceType === 'external'
                      ? 'Lien externe'
                      : 'Aperçu démo'}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 uppercase">
                  Téléchargement
                </span>
                <span className="text-slate-200">
                  {video.allowDownload ? 'Autorisé' : 'Restreint'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Other Archive Recordings Playlist */}
        <aside className="lg:col-span-4">
          <div className="rounded-xl border border-white/10 bg-[#0E1118]/90 p-4">
            <div className="mb-3 flex items-center justify-between border-b border-white/8 pb-3">
              <h2 className="font-mono text-xs font-semibold tracking-widest text-slate-200 uppercase">
                Autres enregistrements
              </h2>
              <span className="font-mono text-[11px] text-slate-500">
                {relatedVideos.length} fichier{relatedVideos.length > 1 ? 's' : ''}
              </span>
            </div>

            {relatedVideos.length === 0 ? (
              <p className="py-6 text-center font-mono text-xs text-slate-500">
                Aucun autre dossier publié pour le moment.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {relatedVideos.map((item) => (
                  <Link
                    key={item.id}
                    to={`/dossier/${encodeURIComponent(item.caseCode)}`}
                    className="group flex gap-3 rounded-lg border border-white/6 bg-black/25 p-2 transition hover:border-[#E5A93C]/45 hover:bg-white/[0.03]"
                  >
                    <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded border border-white/10 bg-black">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                      ) : (
                        <DemoThumbArt video={item} />
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                        <Play className="h-4 w-4 fill-[#F5C056] text-[#F5C056]" />
                      </div>
                      {item.durationSeconds > 0 && (
                        <span className="absolute right-1 bottom-1 rounded bg-black/85 px-1 py-0.5 font-mono text-[9px] text-white">
                          {formatDuration(item.durationSeconds)}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 py-0.5">
                      <span className="font-mono text-[10px] font-semibold text-[#E5A93C]">
                        {item.caseCode}
                      </span>
                      <h3 className="line-clamp-2 text-xs font-semibold text-white transition group-hover:text-[#F5C056]">
                        {item.title}
                      </h3>
                      <p className="mt-1 truncate font-mono text-[10px] text-slate-400">
                        {item.rpDate || item.category}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  )
}
