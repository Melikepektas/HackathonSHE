// Entry point for all UI code:  import { api, isDemoMode } from '@/services';
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { config, demoEmailDomains, isDemoMode } from './config.ts';
import type { ReBiteApi } from './contracts.ts';
import { createDemoApi } from './demoApi.ts';
import { createSupabaseApi } from './supabaseApi.ts';

function build(): ReBiteApi {
  if (isDemoMode) {
    return createDemoApi(AsyncStorage, { allowedDomains: demoEmailDomains });
  }
  const sb = createClient(config.supabaseUrl!, config.supabaseAnonKey!, {
    auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  return createSupabaseApi(sb, { allowedDomains: config.universityEmailDomains });
}

export const api: ReBiteApi = build();
export { isDemoMode, config };
export * from './contracts.ts';
