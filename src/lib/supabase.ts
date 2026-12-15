import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const configured = Boolean(url && key);
let client: SupabaseClient | null = null;
export function sb(): SupabaseClient {
  if (!client) client = createClient(url || 'http://localhost', key || 'missing', { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}
