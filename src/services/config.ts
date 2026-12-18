import { parseDomains } from '../algorithms/emailDomain.ts';

// Only EXPO_PUBLIC_* variables are bundled into the app. NEVER put the
// Supabase service-role key here or in any EXPO_PUBLIC_* variable.
// Use direct `process.env.EXPO_PUBLIC_X` access: Metro only inlines that form.
export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || undefined,
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() || undefined,
  /** Comma separated. Empty = any domain allowed. */
  universityEmailDomains: parseDomains(process.env.EXPO_PUBLIC_UNIVERSITY_EMAIL_DOMAINS),
  /** Force demo mode even when Supabase keys exist. */
  forceDemo: process.env.EXPO_PUBLIC_DEMO_MODE === 'true',
};

export const isSupabaseConfigured = Boolean(config.supabaseUrl && config.supabaseAnonKey);
export const isDemoMode = config.forceDemo || !isSupabaseConfigured;

/** Domains accepted in demo mode (demo accounts use demo.edu). */
export const demoEmailDomains = config.universityEmailDomains.length
  ? [...config.universityEmailDomains, 'demo.edu']
  : [];
