import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || ''
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || ''

const looksPlaceholder =
  !rawUrl ||
  !rawKey ||
  rawUrl.includes('votre-projet') ||
  rawKey.includes('votre-cle')

export const isCloudConfigured = !looksPlaceholder && rawUrl.startsWith('https://')

export const SUPABASE_URL = isCloudConfigured ? rawUrl : ''
export const SUPABASE_ANON_KEY = isCloudConfigured ? rawKey : ''

export const CLOUDINARY_CLOUD_NAME =
  (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || ''
export const CLOUDINARY_UPLOAD_PRESET =
  (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() || ''

export const isCloudinaryConfigured =
  Boolean(CLOUDINARY_CLOUD_NAME) &&
  Boolean(CLOUDINARY_UPLOAD_PRESET) &&
  !CLOUDINARY_CLOUD_NAME.includes('votre-')

export const supabase: SupabaseClient | null = isCloudConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null

/** Max direct upload size in bytes depending on backend */
export const MAX_DIRECT_UPLOAD_BYTES = isCloudinaryConfigured
  ? 100 * 1024 * 1024 // 100 Mo on Cloudinary free tier
  : isCloudConfigured
    ? 50 * 1024 * 1024 // 50 Mo on Supabase free tier
    : 250 * 1024 * 1024 // 250 Mo in local browser preview
