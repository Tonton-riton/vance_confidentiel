import { Link } from 'react-router-dom'
import {
  Play,
  MapPin,
  Calendar,
  Eye,
  Link2,
  Clock,
  ExternalLink,
  Star,
} from 'lucide-react'
import {
  formatDuration,
  getClassificationStyles,
} from '../lib/formatters'
import { copyToClipboard } from '../lib/videoUtils'
import { useToast } from '../context/ToastContext'
import type { VideoRecord } from '../types/archive'
import { DemoThumbArt } from './DemoThumbArt'

interface VideoCardProps {
  video: VideoRecord
  viewMode: 'grid' | 'list'
}

export function VideoCard({ video, viewMode }: VideoCardProps) {
  const { showToast } = useToast()
  const clsStyle = getClassificationStyles(video.classification)
  const watchPath = `/dossier/${encodeURIComponent(video.caseCode)}`

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const fullUrl = `${window.location.origin}${watchPath}`
    const ok = await copyToClipboard(fullUrl)
    if (ok) {
      showToast(`Lien du dossier ${video.caseCode} copié !`)
    } else {
      showToast('Impossible de copier le lien.', 'error')
    }
  }

  if (viewMode === 'list') {
    return (
      <Link
        to={watchPath}
        className="group flex flex-col gap-4 rounded-lg border border-white/8 bg-[#10131A]/90 p-3 transition hover:border-[#E5A93C]/45 hover:bg-[#141822] sm:flex-row sm:items-center"
      >
        {/* Compact Thumbnail */}
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded border border-white/10 bg-black sm:w-52">
          {video.thumbnailUrl ? (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <DemoThumbArt video={video} />
          )}
          <div className="scanlines pointer-events-none absolute inset-0 opacity-30" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition group-hover:opacity-100">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5A93C] bg-black/75 text-[#F5C056] shadow-lg">
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </div>
          </div>
          {video.durationSeconds > 0 && (
            <span className="absolute right-2 bottom-2 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white">
              {formatDuration(video.durationSeconds)}
            </span>
          )}
        </div>

        {/* Details */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold tracking-wider text-[#E5A93C]">
              {video.caseCode}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${clsStyle.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${clsStyle.dot}`} />
              {video.classification}
            </span>
            <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-slate-300 uppercase">
              {video.category}
            </span>
            {video.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded border border-[#E5A93C]/30 bg-[#E5A93C]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#F5C056]">
                <Star className="h-2.5 w-2.5 fill-current" />
                ÉPINGLÉ
              </span>
            )}
          </div>

          <h3 className="font-display text-xl font-bold tracking-wide text-white transition group-hover:text-[#F5C056]">
            {video.title}
          </h3>

          {video.description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
              {video.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-400">
            {video.rpDate && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 text-[#E5A93C]/75" />
                {video.rpDate}
              </span>
            )}
            {video.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-[#E5A93C]/75" />
                {video.location}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3 w-3 text-slate-500" />
              {video.views} vue{video.views > 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Share button */}
        <div className="flex shrink-0 items-center gap-2 sm:flex-col">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 transition hover:border-[#E5A93C]/50 hover:bg-[#E5A93C]/10 hover:text-[#F5C056]"
            title="Copier le lien direct de cette vidéo"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Lien</span>
          </button>
        </div>
      </Link>
    )
  }

  // Grid Card
  return (
    <Link
      to={watchPath}
      className="tactical-corners group flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#10131A]/95 transition duration-200 hover:-translate-y-0.5 hover:border-[#E5A93C]/50 hover:bg-[#141822] hover:shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
    >
      {/* 16:9 Thumbnail Frame */}
      <div className="relative aspect-video w-full overflow-hidden border-b border-white/8 bg-black">
        {video.thumbnailUrl ? (
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <DemoThumbArt video={video} />
        )}

        {/* Subtle dark vignette + scanlines */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/45" />
        <div className="scanlines pointer-events-none absolute inset-0 opacity-25 transition group-hover:opacity-40" />

        {/* Top Badges */}
        <div className="absolute top-2.5 right-2.5 left-2.5 flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-white backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            {video.caseCode}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase backdrop-blur-sm ${clsStyle.badge}`}
          >
            {video.classification}
          </span>
        </div>

        {/* Center Play Reticle on hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition duration-200 group-hover:opacity-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E5A93C] bg-black/75 text-[#F5C056] shadow-[0_0_24px_rgba(229,169,60,0.4)] backdrop-blur-sm transition group-hover:scale-105">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </div>
        </div>

        {/* Bottom Metadata Overlay */}
        <div className="absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] tracking-wider text-slate-200 uppercase backdrop-blur-sm">
              {video.category}
            </span>
            {video.sourceType === 'external' && (
              <span
                className="inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-sky-300 backdrop-blur-sm"
                title="Source vidéo externe"
              >
                <ExternalLink className="h-2.5 w-2.5" />
              </span>
            )}
          </div>

          {video.durationSeconds > 0 && (
            <span className="inline-flex items-center gap-1 rounded bg-black/85 px-2 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-sm">
              <Clock className="h-2.5 w-2.5 text-[#E5A93C]" />
              {formatDuration(video.durationSeconds)}
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-start justify-between gap-2">
          <h3 className="font-display line-clamp-1 text-xl leading-snug font-bold tracking-wide text-white transition group-hover:text-[#F5C056]">
            {video.title}
          </h3>
          {video.isFeatured && (
            <Star
              className="mt-1 h-4 w-4 shrink-0 fill-[#E5A93C] text-[#E5A93C]"
              aria-label="Enregistrement épinglé"
            />
          )}
        </div>

        {video.description ? (
          <p className="mb-3 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-400">
            {video.description}
          </p>
        ) : (
          <p className="mb-3 flex-1 font-mono text-[11px] text-slate-500 italic">
            Aucune note complémentaire jointe au dossier.
          </p>
        )}

        {/* Footer metadata & quick share */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/8 pt-3">
          <div className="min-w-0 space-y-0.5 font-mono text-[10px] text-slate-400">
            {video.rpDate && (
              <div className="flex items-center gap-1.5 truncate">
                <Calendar className="h-3 w-3 shrink-0 text-[#E5A93C]/80" />
                <span className="truncate">{video.rpDate}</span>
              </div>
            )}
            {video.location ? (
              <div className="flex items-center gap-1.5 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-slate-500" />
                <span className="truncate">{video.location}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Eye className="h-3 w-3 shrink-0 text-slate-500" />
                <span>
                  {video.views} vue{video.views > 1 ? 's' : ''}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex shrink-0 items-center gap-1 rounded border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[10px] text-slate-300 transition hover:border-[#E5A93C]/55 hover:bg-[#E5A93C]/12 hover:text-[#F5C056]"
            title="Copier le lien direct de cette vidéo"
          >
            <Link2 className="h-3 w-3" />
            <span>Copier</span>
          </button>
        </div>
      </div>
    </Link>
  )
}
