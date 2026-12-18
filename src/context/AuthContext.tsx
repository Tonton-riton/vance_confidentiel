import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { isCloudConfigured, supabase } from '../lib/supabase'

const DEMO_SESSION_KEY = 'vance_demo_admin_auth_v1'
export const DEMO_ADMIN_PASSWORD = 'vance-admin'

interface AuthContextValue {
  isCloudMode: boolean
  isAdmin: boolean
  isLoading: boolean
  adminEmail: string | null
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminEmail, setAdminEmail] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!isCloudConfigured || !supabase) {
      const saved = sessionStorage.getItem(DEMO_SESSION_KEY) === '1'
      setIsAdmin(saved)
      setAdminEmail(saved ? 'mode-local@vance.rp' : null)
      setIsLoading(false)
      return
    }

    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setIsAdmin(Boolean(data.session))
      setAdminEmail(data.session?.user?.email || null)
      setIsLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return
        setIsAdmin(Boolean(session))
        setAdminEmail(session?.user?.email || null)
      },
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isCloudConfigured || !supabase) {
      if (password.trim() !== DEMO_ADMIN_PASSWORD) {
        return {
          error: `Mot de passe invalide. En mode aperçu local, utilisez : ${DEMO_ADMIN_PASSWORD}`,
        }
      }
      sessionStorage.setItem(DEMO_SESSION_KEY, '1')
      setIsAdmin(true)
      setAdminEmail('mode-local@vance.rp')
      return {}
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      return {
        error:
          error.message === 'Invalid login credentials'
            ? 'Identifiants administrateur incorrects.'
            : error.message,
      }
    }
    return {}
  }, [])

  const signOut = useCallback(async () => {
    if (!isCloudConfigured || !supabase) {
      sessionStorage.removeItem(DEMO_SESSION_KEY)
      setIsAdmin(false)
      setAdminEmail(null)
      return
    }
    await supabase.auth.signOut()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        isCloudMode: isCloudConfigured,
        isAdmin,
        isLoading,
        adminEmail,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return ctx
}
