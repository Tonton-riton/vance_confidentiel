import { Link, useLocation } from 'react-router-dom'
import {
  Lock,
  ShieldCheck,
  Share2,
  Cloud,
  HardDrive,
  Film,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { copyToClipboard } from '../lib/videoUtils'
import type { SiteProfile } from '../types/archive'

interface NavbarProps {
  profile: SiteProfile
}

export function Navbar({ profile }: NavbarProps) {
  const { isAdmin, isCloudMode } = useAuth()
  const { showToast } = useToast()
  const location = useLocation()
  const isAdminRoute = location.pathname.startsWith('/admin')

  const handleShareSite = async () => {
    const shareUrl = `${window.location.origin}/`
    const ok = await copyToClipboard(shareUrl)
    if (ok) {
      showToast('Lien des archives copié ! Vous pouvez l’envoyer directement.')
    } else {
      showToast('Impossible de copier automatiquement le lien.', 'error')
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#08090C]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand / Identity */}
        <Link to="/" className="group flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded border border-[#E5A93C]/40 bg-[#12141B] transition group-hover:border-[#E5A93C]">
            <span className="font-display text-lg font-extrabold tracking-wider text-[#F5C056]">
              {(profile.characterName || 'V').charAt(0).toUpperCase()}
            </span>
            <span className="animate-rec-pulse absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-[0.12em] text-white uppercase sm:text-xl">
                {profile.characterName}
              </span>
              <span className="hidden font-mono text-[11px] tracking-widest text-[#E5A93C]/85 sm:inline">
                // ARCHIVES
              </span>
            </div>
            <p className="hidden font-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase sm:block">
              {profile.agencyLabel}
            </p>
          </div>
        </Link>

        {/* Right: Telemetry + Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Cloud / Local indicator */}
          <div
            className={`hidden items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] tracking-wider uppercase md:flex ${
              isCloudMode
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
            title={
              isCloudMode
                ? 'Connecté à Supabase — accessible en ligne 24h/24'
                : 'Mode aperçu local dans votre navigateur — configurez Supabase pour mettre en ligne'
            }
          >
            {isCloudMode ? (
              <>
                <Cloud className="h-3 w-3" />
                <span>CLOUD 24/7</span>
              </>
            ) : (
              <>
                <HardDrive className="h-3 w-3" />
                <span>APERÇU LOCAL</span>
              </>
            )}
          </div>

          {/* Share Archive link */}
          <button
            type="button"
            onClick={handleShareSite}
            className="inline-flex items-center gap-1.5 rounded border border-white/12 bg-white/[0.03] px-3 py-1.5 font-mono text-xs text-slate-200 transition hover:border-[#E5A93C]/50 hover:bg-[#E5A93C]/10 hover:text-[#F5C056]"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Partager</span>
          </button>

          {/* Back to archives if on admin */}
          {isAdminRoute ? (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded border border-[#E5A93C]/45 bg-[#E5A93C]/15 px-3 py-1.5 font-mono text-xs font-medium text-[#F5C056] transition hover:bg-[#E5A93C]/25"
            >
              <Film className="h-3.5 w-3.5" />
              <span>Voir les archives</span>
            </Link>
          ) : (
            <Link
              to="/admin"
              className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs transition ${
                isAdmin
                  ? 'border-[#E5A93C]/45 bg-[#E5A93C]/15 text-[#F5C056] hover:bg-[#E5A93C]/25'
                  : 'border-white/10 bg-[#11141B] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
              title="Espace administrateur (upload et gestion)"
            >
              {isAdmin ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Admin</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Admin</span>
                </>
              )}
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
