import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  Trash2,
  Edit3,
  Link2,
  Star,
  ExternalLink,
  Search,
  X,
  Save,
  RotateCcw,
} from 'lucide-react'
import { archiveService } from '../../lib/archiveService'
import { localStore } from '../../lib/localStore'
import {
  formatDuration,
  formatFileSize,
  getClassificationStyles,
} from '../../lib/formatters'
import { copyToClipboard } from '../../lib/videoUtils'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import {
  CLASSIFICATION_LEVELS,
  VIDEO_CATEGORIES,
  type ClassificationLevel,
  type VideoCategory,
  type VideoRecord,
} from '../../types/archive'
import { DemoThumbArt } from '../DemoThumbArt'

interface ManageVideosTabProps {
  videos: VideoRecord[]
  initialEditId?: string | null
  onChanged: () => void
}

export function ManageVideosTab({
  videos,
  initialEditId,
  onChanged,
}: ManageVideosTabProps) {
  const { isCloudMode } = useAuth()
  const { showToast } = useToast()

  const [query, setQuery] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Editing modal state
  const [editing, setEditing] = useState<VideoRecord | null>(() => {
    if (!initialEditId) return null
    return videos.find((v) => v.id === initialEditId) || null
  })
  const [editSaving, setEditSaving] = useState(false)
  const [editTagsRaw, setEditTagsRaw] = useState(() =>
    editing ? editing.tags.join(', ') : '',
  )
  const [editThumbFile, setEditThumbFile] = useState<File | null>(null)

  const openEdit = (video: VideoRecord) => {
    setEditing({ ...video })
    setEditTagsRaw(video.tags.join(', '))
    setEditThumbFile(null)
  }

  const handleTogglePublished = async (video: VideoRecord) => {
    setBusyId(video.id)
    try {
      await archiveService.updateVideo(video.id, {
        isPublished: !video.isPublished,
      })
      showToast(
        video.isPublished
          ? `${video.caseCode} passé en brouillon (masqué).`
          : `${video.caseCode} publié aux visiteurs.`,
      )
      onChanged()
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erreur de mise à jour.',
        'error',
      )
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleFeatured = async (video: VideoRecord) => {
    setBusyId(video.id)
    try {
      await archiveService.updateVideo(video.id, {
        isFeatured: !video.isFeatured,
      })
      showToast(
        video.isFeatured
          ? `${video.caseCode} retiré de la une.`
          : `${video.caseCode} épinglé en tête des archives.`,
      )
      onChanged()
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erreur de mise à jour.',
        'error',
      )
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (video: VideoRecord) => {
    setBusyId(video.id)
    try {
      await archiveService.deleteVideo(video)
      showToast(`${video.caseCode} supprimé définitivement.`)
      setConfirmDeleteId(null)
      onChanged()
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erreur lors de la suppression.',
        'error',
      )
    } finally {
      setBusyId(null)
    }
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    setEditSaving(true)
    try {
      const tags = editTagsRaw
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean)

      await archiveService.updateVideo(
        editing.id,
        {
          caseCode: editing.caseCode,
          title: editing.title,
          description: editing.description,
          category: editing.category,
          classification: editing.classification,
          rpDate: editing.rpDate,
          location: editing.location,
          tags,
          allowDownload: editing.allowDownload,
          showHudDefault: editing.showHudDefault,
          isPublished: editing.isPublished,
          isFeatured: editing.isFeatured,
          thumbnailBlob: editThumbFile,
        },
        editing.thumbnailPath,
      )
      showToast(`Dossier ${editing.caseCode} mis à jour.`)
      setEditing(null)
      onChanged()
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.',
        'error',
      )
    } finally {
      setEditSaving(false)
    }
  }

  const handleCopy = async (video: VideoRecord) => {
    const url = `${window.location.origin}/dossier/${encodeURIComponent(video.caseCode)}`
    const ok = await copyToClipboard(url)
    if (ok) showToast(`Lien de ${video.caseCode} copié !`)
  }

  const filtered = videos.filter((v) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      v.title.toLowerCase().includes(q) ||
      v.caseCode.toLowerCase().includes(q) ||
      v.location.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer les vidéos..."
            className="w-full rounded-lg border border-white/10 bg-black/50 py-2 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-[#E5A93C] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 font-mono text-xs text-slate-400">
          <span>
            {videos.length} enregistrement{videos.length > 1 ? 's' : ''} au total
          </span>
          {!isCloudMode && (
            <button
              type="button"
              onClick={async () => {
                await localStore.resetDemoData()
                showToast('Exemples démo restaurés.')
                onChanged()
              }}
              className="inline-flex items-center gap-1 rounded border border-white/12 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300 hover:border-[#E5A93C]/50 hover:text-[#F5C056]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Réinitialiser démo</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-black/25 py-12 text-center font-mono text-xs text-slate-500">
          Aucune vidéo à afficher.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((video) => {
            const cls = getClassificationStyles(video.classification)
            const isBusy = busyId === video.id

            return (
              <div
                key={video.id}
                className="flex flex-col gap-3 rounded-xl border border-white/8 bg-[#0A0C12]/90 p-3 transition hover:border-white/18 sm:flex-row sm:items-center"
              >
                {/* Thumb */}
                <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded border border-white/10 bg-black sm:w-36">
                  {video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <DemoThumbArt video={video} />
                  )}
                  {video.durationSeconds > 0 && (
                    <span className="absolute right-1 bottom-1 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[9px] text-white">
                      {formatDuration(video.durationSeconds)}
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#E5A93C]">
                      {video.caseCode}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${cls.badge}`}
                    >
                      {video.classification}
                    </span>
                    {!video.isPublished && (
                      <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300 uppercase">
                        BROUILLON
                      </span>
                    )}
                    <span className="font-mono text-[10px] text-slate-500">
                      {video.category} · {video.views} vue{video.views > 1 ? 's' : ''}
                      {video.fileSizeBytes > 0
                        ? ` · ${formatFileSize(video.fileSizeBytes)}`
                        : ''}
                    </span>
                  </div>
                  <h3 className="truncate text-sm font-semibold text-white">
                    {video.title}
                  </h3>
                  <p className="truncate font-mono text-[11px] text-slate-400">
                    {video.rpDate || 'Sans date RP'}
                    {video.location ? ` · ${video.location}` : ''}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleFeatured(video)}
                    className={`rounded border p-2 transition ${
                      video.isFeatured
                        ? 'border-[#E5A93C]/50 bg-[#E5A93C]/15 text-[#F5C056]'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                    }`}
                    title={video.isFeatured ? 'Retirer de la une' : 'Épingler en vedette'}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${video.isFeatured ? 'fill-current' : ''}`}
                    />
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleTogglePublished(video)}
                    className={`rounded border p-2 transition ${
                      video.isPublished
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                    }`}
                    title={
                      video.isPublished
                        ? 'Visible aux visiteurs (cliquer pour masquer)'
                        : 'Masqué en brouillon (cliquer pour publier)'
                    }
                  >
                    {video.isPublished ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(video)}
                    className="rounded border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition hover:border-[#E5A93C]/50 hover:text-[#F5C056]"
                    title="Copier le lien de partage"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </button>

                  <Link
                    to={`/dossier/${encodeURIComponent(video.caseCode)}`}
                    className="rounded border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition hover:border-white/30 hover:text-white"
                    title="Regarder"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => openEdit(video)}
                    className="rounded border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition hover:border-[#E5A93C]/50 hover:text-[#F5C056]"
                    title="Modifier les informations"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>

                  {confirmDeleteId === video.id ? (
                    <div className="flex items-center gap-1 rounded border border-red-500/50 bg-red-500/15 px-2 py-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(video)}
                        className="font-mono text-[10px] font-bold text-red-300 hover:text-white"
                      >
                        Confirmer
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="ml-1 text-slate-400 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(video.id)}
                      className="rounded border border-white/10 bg-white/[0.03] p-2 text-slate-400 transition hover:border-red-500/45 hover:bg-red-500/10 hover:text-red-400"
                      title="Supprimer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Edit Video Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-white/15 bg-[#0E1118] p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="font-mono text-[10px] tracking-widest text-[#E5A93C] uppercase">
                  MODIFICATION DU DOSSIER
                </p>
                <h3 className="font-display text-2xl font-bold text-white uppercase">
                  {editing.caseCode}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                    Code dossier
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.caseCode}
                    onChange={(e) =>
                      setEditing({ ...editing, caseCode: e.target.value.toUpperCase() })
                    }
                    className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 font-mono text-xs text-[#F5C056] uppercase focus:border-[#E5A93C] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                    Titre
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({ ...editing, title: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                    Catégorie
                  </label>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        category: e.target.value as VideoCategory,
                      })
                    }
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
                  <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                    Classification
                  </label>
                  <select
                    value={editing.classification}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        classification: e.target.value as ClassificationLevel,
                      })
                    }
                    className="w-full rounded-lg border border-white/12 bg-black/70 px-3 py-2 font-mono text-xs text-white focus:border-[#E5A93C] focus:outline-none"
                  >
                    {CLASSIFICATION_LEVELS.map((l) => (
                      <option key={l} value={l} className="bg-[#0D1017]">
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                    Date RP
                  </label>
                  <input
                    type="text"
                    value={editing.rpDate}
                    onChange={(e) =>
                      setEditing({ ...editing, rpDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 font-mono text-xs text-white focus:border-[#E5A93C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                    Lieu RP
                  </label>
                  <input
                    type="text"
                    value={editing.location}
                    onChange={(e) =>
                      setEditing({ ...editing, location: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white focus:border-[#E5A93C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                  Rapport / Notes
                </label>
                <textarea
                  rows={4}
                  value={editing.description}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                    Tags (séparés par des virgules)
                  </label>
                  <input
                    type="text"
                    value={editTagsRaw}
                    onChange={(e) => setEditTagsRaw(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white focus:border-[#E5A93C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-slate-400 uppercase">
                    Remplacer la miniature (optionnel)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setEditThumbFile(e.target.files?.[0] || null)}
                    className="w-full rounded-lg border border-white/12 bg-black/50 px-2.5 py-1.5 text-xs text-slate-300 file:mr-2 file:rounded file:border-0 file:bg-[#E5A93C]/20 file:px-2 file:py-0.5 file:font-mono file:text-[10px] file:text-[#F5C056]"
                  />
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={editing.isPublished}
                    onChange={(e) =>
                      setEditing({ ...editing, isPublished: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#E5A93C]"
                  />
                  Publié aux visiteurs
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={editing.showHudDefault}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        showHudDefault: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#E5A93C]"
                  />
                  HUD Bodycam activé par défaut
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={editing.allowDownload}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        allowDownload: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#E5A93C]"
                  />
                  Autoriser le téléchargement
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={editing.isFeatured}
                    onChange={(e) =>
                      setEditing({ ...editing, isFeatured: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#E5A93C]"
                  />
                  Épinglé en vedette
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-white/12 px-4 py-2 font-mono text-xs text-slate-300 hover:bg-white/5"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2 font-mono text-xs font-bold text-black uppercase hover:bg-[#F5C056] disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{editSaving ? 'Sauvegarde...' : 'Enregistrer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
