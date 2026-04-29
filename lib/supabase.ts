/**
 * Central entry for Supabase clients (per project convention).
 * Server routes use `createSupabaseAdmin`; browser code uses `getSupabaseBrowser`.
 */
export { createSupabaseAdmin } from "./supabaseAdmin";
export { getSupabaseBrowser } from "./supabaseClient";
