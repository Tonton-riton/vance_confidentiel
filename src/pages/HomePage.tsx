import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  LayoutGrid,
  List,
  Play,
  ShieldAlert,
  Film,
  Clock,
  SlidersHorizontal,
  ArrowUpRight,
  HardDrive,
} from 'lucide-react'
import { archiveService } from '../lib/archiveService'
import { formatDuration } from '../lib/formatters'
import { useAuth } from '../context/AuthContext'
import {
  VIDEO_CATEGORIES,
  type SiteProfile,
  type VideoCategory,
  type VideoRecord,
} from '../types/archive'
import { VideoCard } from '../components/VideoCard'

interface HomePageProps {
  profile: SiteProfile
}

type SortOption = 'newest' | 'oldest' | 'views' | 'duration'

export function HomePage({ profile }: HomePageProps) {
  const { isCloudMode, isAdmin } = useAuth()
  const [videos, setVideos] = useState<VideoRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | VideoCategory>('ALL')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    let active = true
    setLoading(true)
    archiveService
      .fetchVideos(false)
      .then((list) => {
        if (!active) return
        setVideos(list)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Erreur lors du chargement.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const featuredVideo = useMemo(
    () => videos.find((v) => v.isFeatured) || videos[0] || null,
    [videos],
  )

  const totalRuntime = useMemo(
    () => videos.reduce((acc, v) => acc + (v.durationSeconds || 0), 0),
    [videos],
  )

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = videos.filter((v) => {
      if (selectedCategory !== 'ALL' && v.category !== selectedCategory) {
        return false
      }
      if (!q) return true
      return (
        v.title.toLowerCase().includes(q) ||
        v.caseCode.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.location.toLowerCase().includes(q) ||
        v.rpDate.toLowerCase().includes(q) ||
        v.tags.some((t) => t.toLowerCase().includes(q))
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      }
      if (sortBy === 'views') {
        return b.views - a.views
      }
      if (sortBy === 'duration') {
        return b.durationSeconds - a.durationSeconds
      }
      // newest (keep featured first only when no search/filter)
      if (!q && selectedCategory === 'ALL') {
        if (a.isFeatured && !b.isFeatured) return -1
        if (!a.isFeatured && b.isFeatured) return 1
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [videos, search, selectedCategory, sortBy])

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Local Preview Banner (hidden automatically when Supabase Cloud is configured) */}
      {!isCloudMode && (
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-[#E5A93C]/35 bg-[#E5A93C]/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#F5C056]" />
            <p className="text-xs leading-relaxed text-amber-100/90">
              <strong className="font-semibold text-[#F5C056]">
                Mode Aperçu Local actif :
              </strong>{' '}
              vous pouvez déjà tester l&apos;upload de vidéos dans votre navigateur. Pour que votre contact RP puisse les voir depuis son propre appareil 24h/24, connectez votre projet gratuit Supabase dans l&apos;onglet{' '}
              <span className="font-mono text-[#F5C056]">Mise en ligne</span> de l&apos;espace Admin.
            </p>
          </div>
          <Link
            to="/admin"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded border border-[#E5A93C]/50 bg-[#E5A93C]/15 px-3 py-1.5 font-mono text-xs font-medium text-[#F5C056] transition hover:bg-[#E5A93C]/25"
          >
            <span>Ouvrir Admin</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Character Classified Dossier Header Strip */}
      <section className="tactical-corners relative mb-8 overflow-hidden rounded-xl border border-white/10 bg-[#0E1118]/90 p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#E5A93C]/10 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {/* Avatar / Monogram */}
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E5A93C]/40 bg-[#151924] shadow-inner sm:h-24 sm:w-24">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.characterName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1C1810] to-[#0B0D13]">
                  <span className="font-display text-4xl font-extrabold tracking-wider text-[#F5C056]">
                    {(profile.characterName || 'V').charAt(0).toUpperCase()}
                  </span>
                  <span className="font-mono text-[9px] tracking-[0.22em] text-slate-400">
                    ID-FILE
                  </span>
                </div>
              )}
              <div className="scanlines pointer-events-none absolute inset-0 opacity-30" />
            </div>

            {/* Dossier Identity */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded border border-[#E5A93C]/40 bg-[#E5A93C]/12 px-2 py-0.5 font-semibold tracking-wider text-[#F5C056]">
                  {profile.dossierCode}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {profile.clearanceLabel}
                </span>
                <span className="text-slate-400">{profile.statusLabel}</span>
              </div>

              <h1 className="font-display text-3xl leading-none font-extrabold tracking-[0.06em] text-white uppercase sm:text-5xl">
                {profile.characterName}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                {profile.bio}
              </p>
            </div>
          </div>

          {/* Right: Telemetry Counters & Featured CTA */}
          <div className="flex flex-col gap-3 border-t border-white/8 pt-4 lg:min-w-[260px] lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-white/8 bg-black/35 px-3 py-2.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                  <Film className="h-3 w-3 text-[#E5A93C]" />
                  <span>Fichiers</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold text-white">
                  {String(videos.length).padStart(2, '0')}
                </p>
              </div>
              <div className="rounded-lg border border-white/8 bg-black/35 px-3 py-2.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                  <Clock className="h-3 w-3 text-[#E5A93C]" />
                  <span>Durée tot.</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold text-white">
                  {formatDuration(totalRuntime)}
                </p>
              </div>
            </div>

            {featuredVideo && (
              <Link
                to={`/dossier/${encodeURIComponent(featuredVideo.caseCode)}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2.5 font-mono text-xs font-bold tracking-wider text-black uppercase transition hover:bg-[#F5C056]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Lire {featuredVideo.caseCode}</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un dossier, un lieu, un code (ex: VNC-001)..."
              className="w-full rounded-lg border border-white/10 bg-[#0E1118] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-[#E5A93C]/60 focus:outline-none"
            />
          </div>

          {/* Sort & Layout Controls */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0E1118] px-3 py-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Trier les vidéos"
                className="bg-transparent font-mono text-xs text-slate-200 focus:outline-none"
              >
                <option value="newest" className="bg-[#0E1118]">
                  Plus récentes
                </option>
                <option value="oldest" className="bg-[#0E1118]">
                  Plus anciennes
                </option>
                <option value="views" className="bg-[#0E1118]">
                  Plus visionnées
                </option>
                <option value="duration" className="bg-[#0E1118]">
                  Durée décroissante
                </option>
              </select>
            </div>

            <div className="inline-flex rounded-lg border border-white/10 bg-[#0E1118] p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded p-1.5 transition ${
                  viewMode === 'grid'
                    ? 'bg-[#E5A93C]/20 text-[#F5C056]'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Vue grille"
                aria-label="Vue grille"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded p-1.5 transition ${
                  viewMode === 'list'
                    ? 'bg-[#E5A93C]/20 text-[#F5C056]'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Vue journal d'archives"
                aria-label="Vue liste"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`rounded border px-3 py-1 font-mono text-[11px] tracking-wider uppercase transition ${
              selectedCategory === 'ALL'
                ? 'border-[#E5A93C] bg-[#E5A93C]/18 font-semibold text-[#F5C056]'
                : 'border-white/10 bg-[#0E1118] text-slate-400 hover:border-white/25 hover:text-white'
            }`}
          >
            TOUS ({videos.length})
          </button>
          {VIDEO_CATEGORIES.map((cat) => {
            const count = videos.filter((v) => v.category === cat).length
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded border px-3 py-1 font-mono text-[11px] tracking-wider uppercase transition ${
                  selectedCategory === cat
                    ? 'border-[#E5A93C] bg-[#E5A93C]/18 font-semibold text-[#F5C056]'
                    : 'border-white/10 bg-[#0E1118] text-slate-400 hover:border-white/25 hover:text-white'
                }`}
              >
                {cat}
                {count > 0 && (
                  <span className="ml-1.5 opacity-60">{count}</span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <ShieldAlert className="h-5 w-5 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Video Archive Grid / List */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="overflow-hidden rounded-lg border border-white/8 bg-[#10131A]"
            >
              <div className="aspect-video animate-pulse bg-white/[0.04]" />
              <div className="space-y-2.5 p-4">
                <div className="h-5 w-2/3 animate-pulse rounded bg-white/[0.06]" />
                <div className="h-3 w-full animate-pulse rounded bg-white/[0.04]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#0D1017]/70 px-6 py-16 text-center">
          <Film className="mb-3 h-10 w-10 text-slate-600" />
          <h2 className="font-display text-2xl font-bold tracking-wide text-white uppercase">
            {videos.length === 0
              ? 'Aucun enregistrement archivé'
              : 'Aucun résultat trouvé'}
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-400">
            {videos.length === 0
              ? "L'archive est actuellement vide. Connectez-vous à l'espace Admin pour uploader votre première vidéo RP."
              : 'Essayez de modifier votre recherche ou de réinitialiser le filtre de catégorie.'}
          </p>
          {videos.length === 0 && (
            <Link
              to="/admin"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2 font-mono text-xs font-bold text-black uppercase transition hover:bg-[#F5C056]"
            >
              {isAdmin ? 'Uploader une vidéo' : 'Accéder à l’espace Admin'}
            </Link>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredVideos.map((video) => (
            <VideoCard key={video.id} video={video} viewMode="grid" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredVideos.map((video) => (
            <VideoCard key={video.id} video={video} viewMode="list" />
          ))}
        </div>
      )}
    </main>
  )
}
