import { useState } from 'react'
import { Save, Upload, User } from 'lucide-react'
import { archiveService } from '../../lib/archiveService'
import { useToast } from '../../context/ToastContext'
import type { SiteProfile } from '../../types/archive'

interface ProfileSettingsTabProps {
  profile: SiteProfile
  onSaved: (next: SiteProfile) => void
}

export function ProfileSettingsTab({
  profile,
  onSaved,
}: ProfileSettingsTabProps) {
  const { showToast } = useToast()

  const [characterName, setCharacterName] = useState(profile.characterName)
  const [agencyLabel, setAgencyLabel] = useState(profile.agencyLabel)
  const [dossierCode, setDossierCode] = useState(profile.dossierCode)
  const [statusLabel, setStatusLabel] = useState(profile.statusLabel)
  const [clearanceLabel, setClearanceLabel] = useState(profile.clearanceLabel)
  const [bio, setBio] = useState(profile.bio)
  const [footerNotice, setFooterNotice] = useState(profile.footerNotice)
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || '')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile.avatarUrl,
  )
  const [saving, setSaving] = useState(false)

  const handleAvatarFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Veuillez choisir une image (.jpg, .png, .webp).', 'error')
      return
    }
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await archiveService.updateProfile(
        {
          characterName: characterName.trim() || 'VANCE',
          agencyLabel: agencyLabel.trim(),
          dossierCode: dossierCode.trim(),
          statusLabel: statusLabel.trim(),
          clearanceLabel: clearanceLabel.trim(),
          bio: bio.trim(),
          footerNotice: footerNotice.trim(),
          avatarUrl: avatarFile ? undefined : avatarUrl.trim() || null,
        },
        avatarFile,
      )
      onSaved(updated)
      setAvatarFile(null)
      setAvatarPreview(updated.avatarUrl)
      setAvatarUrl(updated.avatarUrl || '')
      showToast('Profil RP du dossier enregistré !')
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-3xl space-y-5 rounded-xl border border-white/10 bg-[#0A0C12]/80 p-5 sm:p-6"
    >
      {/* Avatar Section */}
      <div className="flex flex-col gap-4 border-b border-white/8 pb-5 sm:flex-row sm:items-center">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E5A93C]/40 bg-[#141720]">
          {avatarPreview ? (
            <img
              src={avatarPreview}
              alt="Avatar personnage"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-500">
              <User className="h-8 w-8" />
            </div>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <p className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
            Photo / Portrait du personnage RP
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-xs text-slate-200 transition hover:border-[#E5A93C]/50 hover:text-[#F5C056]">
              <Upload className="h-3.5 w-3.5" />
              <span>Importer une photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) handleAvatarFile(f)
                }}
              />
            </label>
            {avatarPreview && (
              <button
                type="button"
                onClick={() => {
                  setAvatarFile(null)
                  setAvatarPreview(null)
                  setAvatarUrl('')
                }}
                className="font-mono text-xs text-slate-400 hover:text-red-400"
              >
                Supprimer la photo
              </button>
            )}
          </div>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => {
              setAvatarFile(null)
              setAvatarUrl(e.target.value)
              setAvatarPreview(e.target.value || null)
            }}
            placeholder="Ou collez l'URL d'une image (https://...)"
            className="w-full rounded-lg border border-white/10 bg-black/45 px-3 py-1.5 text-xs text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
          />
        </div>
      </div>

      {/* Identity Fields */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase">
            Nom du personnage RP
          </label>
          <input
            type="text"
            required
            value={characterName}
            onChange={(e) => setCharacterName(e.target.value)}
            placeholder="VANCE"
            className="w-full rounded-lg border border-white/12 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase">
            Intitulé d&apos;agence / sous-titre
          </label>
          <input
            type="text"
            value={agencyLabel}
            onChange={(e) => setAgencyLabel(e.target.value)}
            placeholder="UNITÉ D'ARCHIVAGE CONFIDENTIEL"
            className="w-full rounded-lg border border-white/12 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase">
            Numéro de dossier
          </label>
          <input
            type="text"
            value={dossierCode}
            onChange={(e) => setDossierCode(e.target.value)}
            placeholder="DOSSIER #VN-09"
            className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 font-mono text-xs text-[#F5C056] focus:border-[#E5A93C] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase">
            Badge d&apos;accréditation
          </label>
          <input
            type="text"
            value={clearanceLabel}
            onChange={(e) => setClearanceLabel(e.target.value)}
            placeholder="ACCÈS AUTORISÉ"
            className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 font-mono text-xs text-emerald-300 focus:border-[#E5A93C] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase">
            Statut RP
          </label>
          <input
            type="text"
            value={statusLabel}
            onChange={(e) => setStatusLabel(e.target.value)}
            placeholder="ACTIF // SUR LE TERRAIN"
            className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 font-mono text-xs text-white focus:border-[#E5A93C] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase">
          Présentation / Biographie du dossier
        </label>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-lg border border-white/12 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase">
          Mention confidentielle en pied de page
        </label>
        <input
          type="text"
          value={footerNotice}
          onChange={(e) => setFooterNotice(e.target.value)}
          className="w-full rounded-lg border border-white/12 bg-black/50 px-3.5 py-2 font-mono text-xs text-slate-300 focus:border-[#E5A93C] focus:outline-none"
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E5A93C] px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-black uppercase transition hover:bg-[#F5C056] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Sauvegarde...' : 'Enregistrer le profil'}</span>
        </button>
      </div>
    </form>
  )
}
