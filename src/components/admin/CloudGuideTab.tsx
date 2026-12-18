import { Cloud, CheckCircle2, HardDrive, Copy, Rocket } from 'lucide-react'
import { isCloudinaryConfigured, isCloudConfigured } from '../../lib/supabase'
import { copyToClipboard } from '../../lib/videoUtils'
import { useToast } from '../../context/ToastContext'

const ENV_TEMPLATE = `VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre-cle-anon-publique`

export function CloudGuideTab() {
  const { showToast } = useToast()

  const handleCopyEnv = async () => {
    const ok = await copyToClipboard(ENV_TEMPLATE)
    if (ok) showToast('Modèle .env copié !')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Live Diagnostics */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div
          className={`rounded-xl border p-4 ${
            isCloudConfigured
              ? 'border-emerald-500/35 bg-emerald-500/8'
              : 'border-amber-500/35 bg-amber-500/8'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isCloudConfigured ? (
              <Cloud className="h-5 w-5 text-emerald-400" />
            ) : (
              <HardDrive className="h-5 w-5 text-[#F5C056]" />
            )}
            <h3 className="font-mono text-xs font-bold tracking-wider text-white uppercase">
              Backend Cloud Supabase
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {isCloudConfigured
              ? 'Connecté ! Vos vidéos, miniatures et paramètres sont stockés en ligne 24h/24 et visibles par toute personne disposant du lien.'
              : 'Non encore configuré. Le site tourne actuellement en Mode Aperçu Local (stockage dans votre navigateur uniquement).'}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0A0C12]/80 p-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              className={`h-5 w-5 ${
                isCloudinaryConfigured ? 'text-emerald-400' : 'text-slate-500'
              }`}
            />
            <h3 className="font-mono text-xs font-bold tracking-wider text-white uppercase">
              Stockage vidéo étendu (Cloudinary)
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {isCloudinaryConfigured
              ? 'Actif (upload direct jusqu’à 100 Mo par vidéo).'
              : 'Optionnel. Par défaut, Supabase héberge vos vidéos directement jusqu’à 50 Mo/fichier, et l’onglet "Lien externe" accepte toute taille.'}
          </p>
        </div>
      </div>

      {/* 4-Step Deployment Checklist */}
      <div className="rounded-xl border border-white/10 bg-[#0A0C12]/85 p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <Rocket className="h-5 w-5 text-[#E5A93C]" />
          <h2 className="font-display text-2xl font-bold tracking-wide text-white uppercase">
            Mettre le site en ligne 24h/24 gratuitement (5 minutes)
          </h2>
        </div>

        <ol className="space-y-4 text-sm text-slate-300">
          <li className="rounded-lg border border-white/8 bg-black/35 p-4">
            <p className="font-mono text-xs font-bold text-[#F5C056] uppercase">
              Étape 1 — Créer un projet gratuit sur Supabase
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Créez un compte gratuit sur <strong>supabase.com</strong> puis créez un nouveau projet (choisissez une région européenne comme <em>West EU / Paris / Frankfurt</em> pour un chargement rapide).
            </p>
          </li>

          <li className="rounded-lg border border-white/8 bg-black/35 p-4">
            <p className="font-mono text-xs font-bold text-[#F5C056] uppercase">
              Étape 2 — Exécuter le script SQL fourni
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Dans Supabase, ouvrez <strong>SQL Editor → New query</strong>, copiez tout le contenu du fichier{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[#F5C056]">
                supabase/schema.sql
              </code>{' '}
              et cliquez sur <strong>Run</strong>. Cela crée automatiquement les tables, les espaces de stockage vidéo et toutes les sécurités.
            </p>
          </li>

          <li className="rounded-lg border border-white/8 bg-black/35 p-4">
            <p className="font-mono text-xs font-bold text-[#F5C056] uppercase">
              Étape 3 — Créer votre unique compte Administrateur
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Dans Supabase, allez dans <strong>Authentication → Users → Add user</strong> et créez votre email + mot de passe admin (cochez <em>Auto Confirm User</em>). Ensuite, dans <strong>Authentication → Sign In / Providers</strong>, désactivez <em>Allow new users to sign up</em> pour que personne d&apos;autre ne puisse créer de compte.
            </p>
          </li>

          <li className="rounded-lg border border-white/8 bg-black/35 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs font-bold text-[#F5C056] uppercase">
                Étape 4 — Connecter les clés & déployer sur Vercel ou Netlify
              </p>
              <button
                type="button"
                onClick={handleCopyEnv}
                className="inline-flex items-center gap-1 rounded border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-slate-200 hover:border-[#E5A93C] hover:text-[#F5C056]"
              >
                <Copy className="h-3 w-3" />
                Copier le modèle .env
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Dans Supabase → <strong>Project Settings → API</strong>, copiez votre <strong>Project URL</strong> et votre clé <strong>anon public</strong>. Déployez ce dossier gratuitement sur <strong>Vercel</strong> ou <strong>Netlify</strong> en renseignant ces deux variables d&apos;environnement :
            </p>
            <pre className="mt-3 overflow-x-auto rounded border border-white/10 bg-black/70 p-3 font-mono text-[11px] text-amber-200">
              {ENV_TEMPLATE}
            </pre>
            <p className="mt-2 text-xs text-slate-400">
              Consultez le fichier complet{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-slate-200">
                GUIDE_MISE_EN_LIGNE.md
              </code>{' '}
              à la racine du projet pour le pas-à-pas détaillé.
            </p>
          </li>
        </ol>
      </div>
    </div>
  )
}
