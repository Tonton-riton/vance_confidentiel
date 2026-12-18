import { useState } from 'react'
import { Lock, ShieldAlert, KeyRound, Mail, HardDrive, Cloud } from 'lucide-react'
import { DEMO_ADMIN_PASSWORD, useAuth } from '../../context/AuthContext'

export function AdminLogin() {
  const { isCloudMode, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const result = await signIn(email, password)
    setSubmitting(false)
    if (result.error) {
      setError(result.error)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="tactical-corners rounded-xl border border-white/12 bg-[#0E1118]/95 p-6 shadow-2xl sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg border border-[#E5A93C]/45 bg-[#E5A93C]/12 text-[#F5C056]">
            <Lock className="h-5 w-5" />
          </div>
          <p className="font-mono text-[10px] tracking-[0.24em] text-[#E5A93C] uppercase">
            ACCÈS RESTREINT // ADMINISTRATION
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-wider text-white uppercase">
            Terminal d&apos;upload
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            Connectez-vous pour uploader, modifier ou supprimer les vidéos du dossier.
          </p>
        </div>

        {/* Mode info pill */}
        <div
          className={`mb-5 rounded-lg border p-3 text-xs ${
            isCloudMode
              ? 'border-emerald-500/30 bg-emerald-500/8 text-emerald-200'
              : 'border-[#E5A93C]/35 bg-[#E5A93C]/8 text-amber-100'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {isCloudMode ? (
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#F5C056]" />
            )}
            <div className="space-y-1 leading-relaxed">
              {isCloudMode ? (
                <p>
                  <strong>Mode Cloud Supabase actif :</strong> connectez-vous avec l&apos;email et le mot de passe administrateur créés dans votre tableau de bord Supabase.
                </p>
              ) : (
                <>
                  <p>
                    <strong>Mode Aperçu Local :</strong> utilisez le mot de passe de test{' '}
                    <code className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[#F5C056]">
                      {DEMO_ADMIN_PASSWORD}
                    </code>{' '}
                    pour tester l&apos;upload dès maintenant.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPassword(DEMO_ADMIN_PASSWORD)}
                    className="font-mono text-[11px] text-[#F5C056] underline underline-offset-4 hover:text-amber-200"
                  >
                    Remplir automatiquement
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isCloudMode && (
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
              >
                Email administrateur
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@exemple.com"
                  className="w-full rounded-lg border border-white/12 bg-black/50 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block font-mono text-[11px] tracking-wider text-slate-300 uppercase"
            >
              Mot de passe
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-white/12 bg-black/50 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-slate-600 focus:border-[#E5A93C] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#E5A93C] py-2.5 font-mono text-xs font-bold tracking-widest text-black uppercase transition hover:bg-[#F5C056] disabled:opacity-50"
          >
            {submitting ? 'Vérification...' : 'Déverrouiller le terminal'}
          </button>
        </form>
      </div>
    </main>
  )
}
