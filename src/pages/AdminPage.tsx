import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Upload,
  FolderKanban,
  UserCog,
  Rocket,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { archiveService } from '../lib/archiveService'
import type { SiteProfile, VideoRecord } from '../types/archive'
import { AdminLogin } from '../components/admin/AdminLogin'
import { UploadVideoForm } from '../components/admin/UploadVideoForm'
import { ManageVideosTab } from '../components/admin/ManageVideosTab'
import { ProfileSettingsTab } from '../components/admin/ProfileSettingsTab'
import { CloudGuideTab } from '../components/admin/CloudGuideTab'

interface AdminPageProps {
  profile: SiteProfile
  onProfileChange: (next: SiteProfile) => void
}

type AdminTab = 'upload' | 'manage' | 'profile' | 'cloud'

export function AdminPage({ profile, onProfileChange }: AdminPageProps) {
  const { isAdmin, isLoading, adminEmail, signOut, isCloudMode } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const editParam = searchParams.get('edit')

  const [activeTab, setActiveTab] = useState<AdminTab>(
    editParam ? 'manage' : 'upload',
  )
  const [videos, setVideos] = useState<VideoRecord[]>([])
  const [loadingVideos, setLoadingVideos] = useState(false)

  const refreshVideos = useCallback(async () => {
    setLoadingVideos(true)
    try {
      const list = await archiveService.fetchVideos(true)
      setVideos(list)
    } finally {
      setLoadingVideos(false)
    }
  }, [])

  useEffect(() => {
    if (isAdmin) {
      refreshVideos()
    }
  }, [isAdmin, refreshVideos])

  useEffect(() => {
    if (editParam) {
      setActiveTab('manage')
    }
  }, [editParam])

  if (isLoading) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-20">
        <span className="font-mono text-xs tracking-widest text-slate-400 uppercase">
          Initialisation du terminal...
        </span>
      </main>
    )
  }

  if (!isAdmin) {
    return <AdminLogin />
  }

  const tabs: { id: AdminTab; label: string; icon: typeof Upload; badge?: string }[] = [
    { id: 'upload', label: 'Ajouter une vidéo', icon: Upload },
    {
      id: 'manage',
      label: 'Gérer les vidéos',
      icon: FolderKanban,
      badge: String(videos.length),
    },
    { id: 'profile', label: 'Profil RP', icon: UserCog },
    {
      id: 'cloud',
      label: 'Mise en ligne 24/7',
      icon: Rocket,
      badge: isCloudMode ? 'ON' : 'OFF',
    },
  ]

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Admin Header */}
      <div className="mb-6 flex flex-col gap-4 rounded-xl border border-white/10 bg-[#0E1118]/95 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#E5A93C] uppercase">
            <ShieldCheck className="h-4 w-4" />
            <span>CONSOLE ADMINISTRATEUR // ACCÈS COMPLET</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-wide text-white uppercase">
            Gestion des archives — {profile.characterName}
          </h1>
          {adminEmail && (
            <p className="mt-0.5 font-mono text-xs text-slate-400">
              Connecté en tant que : <span className="text-slate-200">{adminEmail}</span>
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => signOut()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-4 py-2 font-mono text-xs text-slate-300 transition hover:border-red-500/45 hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Déconnexion</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id)
                if (editParam) setSearchParams({})
              }}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-semibold transition ${
                active
                  ? 'border-[#E5A93C] bg-[#E5A93C]/18 text-[#F5C056]'
                  : 'border-white/10 bg-[#0E1118] text-slate-400 hover:border-white/25 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] ${
                    tab.badge === 'ON'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : tab.badge === 'OFF'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab === 'upload' && (
        <UploadVideoForm
          existingVideos={videos}
          characterName={profile.characterName}
          onCreated={() => {
            refreshVideos()
          }}
        />
      )}

      {activeTab === 'manage' && (
        loadingVideos && videos.length === 0 ? (
          <div className="py-12 text-center font-mono text-xs text-slate-400">
            Chargement des enregistrements...
          </div>
        ) : (
          <ManageVideosTab
            videos={videos}
            initialEditId={editParam}
            onChanged={refreshVideos}
          />
        )
      )}

      {activeTab === 'profile' && (
        <ProfileSettingsTab
          profile={profile}
          onSaved={(updated) => onProfileChange(updated)}
        />
      )}

      {activeTab === 'cloud' && <CloudGuideTab />}
    </main>
  )
}
