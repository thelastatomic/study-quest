/**
 * Configuração do Supabase (ainda não utilizada).
 *
 * Quando for conectar:
 *   1. npm install @supabase/supabase-js @supabase/ssr
 *   2. Preencha .env.local com base no .env.example
 *   3. Crie src/lib/supabase/client.ts com createBrowserClient(supabaseUrl, supabaseAnonKey)
 *   4. Reescreva os módulos de src/lib/data usando o cliente (mesmas assinaturas)
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
