import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { archiveService } from './lib/archiveService'
import { DEFAULT_SITE_PROFILE, type SiteProfile } from './types/archive'
import { Navbar } from './components/Navbar'
import { HomePage } from './pages/HomePage'
import { WatchPage } from './pages/WatchPage'
import { AdminPage } from './pages/AdminPage'

function AppShell() {
  const [profile, setProfile] = useState<SiteProfile>(DEFAULT_SITE_PROFILE)

  useEffect(() => {
    let mounted = true
    archiveService
      .fetchProfile()
      .then((p) => {
        if (mounted) setProfile(p)
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    document.title = `${profile.characterName || 'VANCE'} // ARCHIVES CONFIDENTIELLES`
  }, [profile.characterName])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar profile={profile} />

      <Routes>
        <Route path="/" element={<HomePage profile={profile} />} />
        <Route path="/dossier/:id" element={<WatchPage profile={profile} />} />
        <Route
          path="/admin"
          element={
            <AdminPage profile={profile} onProfileChange={setProfile} />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <footer className="mt-12 border-t border-white/8 bg-[#08090C]/85 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-center font-mono text-[10px] tracking-[0.16em] text-slate-500 uppercase sm:flex-row sm:px-6 lg:px-8">
          <span>
            {profile.characterName} // {profile.dossierCode}
          </span>
          <span>{profile.footerNotice}</span>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
